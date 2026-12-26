
const request = require("supertest");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { MongoMemoryReplSet } = require("mongodb-memory-server");

// Mock SSLCommerz before loading the application.
const mockInit = jest.fn();
const mockValidate = jest.fn();

jest.mock("sslcommerz-lts", () =>
  jest.fn().mockImplementation(() => ({
    init: mockInit,
    validate: mockValidate,
  }))
);

const app = require("../app");
const User = require("../models/User");
const Book = require("../models/Book");
const Order = require("../models/Order");
const Coupon = require("../models/Coupon");
const Vendor = require("../models/Vendor");

jest.setTimeout(30000);

let mongoServer;
let user;
let book;
let token;

const createBook = async (overrides = {}) => {
  return Book.create({
    title: "Animal Farm",
    author: "George Orwell",
    price: 400,
    category: "Fiction",
    stock: 10,
    ...overrides,
  });
};

const createCoupon = async (overrides = {}) => {
  return Coupon.create({
    code: "BOOK10",
    discountType: "percentage",
    discountValue: 10,
    minOrderAmount: 100,
    maxDiscount: null,
    usageLimit: 5,
    usedCount: 0,
    expiryDate: new Date(Date.now() + 86400000),
    isActive: true,
    ...overrides,
  });
};

const initiatePayment = (body) => {
  return request(app)
    .post("/api/payment/initiate")
    .set("Authorization", `Bearer ${token}`)
    .send(body);
};

beforeAll(async () => {
  process.env.JWT_SECRET = "test-secret";

  // Test-only SSLCommerz credentials.
  process.env.SSLCOMMERZ_STORE_ID = "test-store";
  process.env.SSLCOMMERZ_STORE_PASSWORD = "test-password";
  process.env.SSLCOMMERZ_IS_LIVE = "false";

  process.env.BACKEND_URL = "http://localhost:5000";
  process.env.FRONTEND_URL = "http://localhost:5173";

  mongoServer = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
  });

  await mongoose.connect(mongoServer.getUri());

  user = await User.create({
    name: "Test Customer",
    email: "payment@test.com",
    password: "password123",
    role: "customer",
  });

  token = jwt.sign(
    {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    },
    process.env.JWT_SECRET
  );
}, 30000);

beforeEach(async () => {
  await Promise.all([
    Order.deleteMany({}),
    Book.deleteMany({}),
    Coupon.deleteMany({}),
    Vendor.deleteMany({}),
  ]);

  // Default successful SSLCommerz session response.
  mockInit.mockReset();
  mockInit.mockResolvedValue({
    status: "SUCCESS",
    GatewayPageURL: "https://sandbox.sslcommerz.com/gwprocess/test",
  });

  mockValidate.mockReset();
});

afterAll(async () => {
  await mongoose.disconnect();

  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe("Payment API", () => {
  test("should reject an empty cart", async () => {
    const response = await initiatePayment({
      items: [],
      phone: "01712345678",
      address: "Sylhet",
      city: "Sylhet",
      postcode: "3100",
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Your cart is empty.");
  });

  test("should reject an invalid phone number", async () => {
    const response = await initiatePayment({
      items: [{ book: new mongoose.Types.ObjectId(), quantity: 1 }],
      phone: "12345",
      address: "Sylhet",
      city: "Sylhet",
      postcode: "3100",
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toContain("11-digit");
  });

  test("should reject insufficient book stock", async () => {
    book = await createBook({ stock: 2 });

    const response = await initiatePayment({
      items: [{ book: book._id, quantity: 3 }],
      phone: "01712345678",
      address: "Sylhet",
      city: "Sylhet",
      postcode: "3100",
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toContain("not have enough stock");
  });

  test("should create a payment session with the correct amount", async () => {
    book = await createBook();

    const response = await initiatePayment({
      items: [{ book: book._id, quantity: 2 }],
      phone: "01712345678",
      address: "Zindabazar",
      city: "Sylhet",
      postcode: "3100",
    });

    expect(response.status).toBe(200);
    expect(response.body.subtotal).toBe(800);
    expect(response.body.discountAmount).toBe(0);
    expect(response.body.totalAmount).toBe(800);
    expect(response.body.paymentUrl).toContain("sslcommerz.com");

    const order = await Order.findById(response.body.orderId);

    expect(order).not.toBeNull();
    expect(order.paymentStatus).toBe("Unpaid");
    expect(order.totalAmount).toBe(800);
    expect(order.transactionId).toBe(`BV${order._id}`);

    expect(mockInit).toHaveBeenCalledTimes(1);

    const paymentData = mockInit.mock.calls[0][0];

    expect(paymentData.total_amount).toBe(800);
    expect(paymentData.currency).toBe("BDT");
    expect(paymentData.tran_id).toBe(order.transactionId);
  });

  test("should calculate coupon discount using database prices", async () => {
    book = await createBook({ price: 500 });
    await createCoupon();

    const response = await initiatePayment({
      items: [{ book: book._id, quantity: 2 }],
      phone: "01712345678",
      address: "Zindabazar",
      city: "Sylhet",
      postcode: "3100",
      couponCode: "book10",
    });

    expect(response.status).toBe(200);
    expect(response.body.subtotal).toBe(1000);
    expect(response.body.discountAmount).toBe(100);
    expect(response.body.totalAmount).toBe(900);
    expect(response.body.couponCode).toBe("BOOK10");
  });

  test("should reject an expired coupon", async () => {
    book = await createBook();

    await createCoupon({
      expiryDate: new Date(Date.now() - 86400000),
    });

    const response = await initiatePayment({
      items: [{ book: book._id, quantity: 1 }],
      phone: "01712345678",
      address: "Zindabazar",
      city: "Sylhet",
      postcode: "3100",
      couponCode: "BOOK10",
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Coupon has expired.");
  });

  test("should mark an order failed when SSLCommerz session creation fails", async () => {
    book = await createBook();

    mockInit.mockResolvedValueOnce({
      status: "FAILED",
      failedreason: "Test payment session failure",
    });

    const response = await initiatePayment({
      items: [{ book: book._id, quantity: 1 }],
      phone: "01712345678",
      address: "Zindabazar",
      city: "Sylhet",
      postcode: "3100",
    });

    expect(response.status).toBe(502);

    const order = await Order.findOne({ user: user._id });

    expect(order).not.toBeNull();
    expect(order.paymentStatus).toBe("Failed");
  });

  test("should mark an order as paid and reduce stock only once", async () => {
    book = await createBook({ stock: 10 });
    await createCoupon();

    const initiation = await initiatePayment({
      items: [{ book: book._id, quantity: 1 }],
      phone: "01712345678",
      address: "Zindabazar",
      city: "Sylhet",
      postcode: "3100",
      couponCode: "BOOK10",
    });

    expect(initiation.status).toBe(200);
    expect(initiation.body.totalAmount).toBe(360);

    const order = await Order.findById(initiation.body.orderId);

    // Mock successful SSLCommerz transaction validation.
    mockValidate.mockResolvedValue({
      status: "VALID",
      val_id: "TEST-VALIDATION-ID",
      tran_id: order.transactionId,
      amount: "360.00",
      currency: "BDT",
      risk_level: "0",
    });

    const callback = () =>
      request(app)
        .post("/api/payment/ipn")
        .send({
          tran_id: order.transactionId,
          val_id: "TEST-VALIDATION-ID",
        });

    const firstCallback = await callback();

    expect(firstCallback.status).toBe(200);

    const secondCallback = await callback();

    expect(secondCallback.status).toBe(200);

    const updatedOrder = await Order.findById(order._id);
    const updatedBook = await Book.findById(book._id);
    const updatedCoupon = await Coupon.findOne({ code: "BOOK10" });

    expect(updatedOrder.paymentStatus).toBe("Paid");
    expect(updatedOrder.status).toBe("Processing");
    expect(updatedBook.stock).toBe(9);
    expect(updatedCoupon.usedCount).toBe(1);

    expect(mockValidate).toHaveBeenCalledTimes(2);
  });

  test("should preserve separate vendor ownership in a mixed-vendor order", async () => {
    const vendorUserA = await User.create({
      name: "Vendor A",
      email: "vendor-a@test.com",
      password: "password123",
      role: "customer",
    });

    const vendorUserB = await User.create({
      name: "Vendor B",
      email: "vendor-b@test.com",
      password: "password123",
      role: "customer",
    });

    const vendorA = await Vendor.create({
      user: vendorUserA._id,
      shopName: "Shop A",
      phone: "01712345678",
      address: "Sylhet",
      status: "approved",
    });

    const vendorB = await Vendor.create({
      user: vendorUserB._id,
      shopName: "Shop B",
      phone: "01812345678",
      address: "Dhaka",
      status: "approved",
    });

    const bookA = await createBook({
      title: "Book from Shop A",
      price: 300,
      vendorId: vendorA._id,
    });

    const bookB = await createBook({
      title: "Book from Shop B",
      price: 500,
      vendorId: vendorB._id,
    });

    const response = await initiatePayment({
      items: [
        { book: bookA._id, quantity: 1 },
        { book: bookB._id, quantity: 1 },
      ],
      phone: "01712345678",
      address: "Zindabazar",
      city: "Sylhet",
      postcode: "3100",
    });

    expect(response.status).toBe(200);
    expect(response.body.subtotal).toBe(800);

    const order = await Order.findById(response.body.orderId);

    expect(order).not.toBeNull();
    expect(order.items).toHaveLength(2);

    expect(order.items[0].vendorId.toString()).toBe(
      vendorA._id.toString()
    );

    expect(order.items[1].vendorId.toString()).toBe(
      vendorB._id.toString()
    );
  });
});
