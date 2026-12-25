
const request = require("supertest");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../app");
const User = require("../models/User");
const Vendor = require("../models/Vendor");
const Book = require("../models/Book");
const Order = require("../models/Order");

let mongoServer;
let customer;
let admin;
let customerToken;
let adminToken;

const createToken = (user) =>
  jwt.sign(
    {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );

// Create an approved vendor for tests
const createApprovedVendor = async (user) => {
  const vendor = await Vendor.create({
    user: user._id,
    shopName: "Approved Book Shop",
    phone: "01712345678",
    address: "Sylhet, Bangladesh",
    status: "approved",
  });

  user.role = "vendor";
  await user.save();

  return {
    vendor,
    token: createToken(user),
  };
};

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

beforeEach(async () => {
  customer = await User.create({
    name: "Test Customer",
    email: "customer@vendor.test",
    password: "hashedpassword",
    role: "customer",
  });

  admin = await User.create({
    name: "Test Admin",
    email: "admin@vendor.test",
    password: "hashedpassword",
    role: "admin",
  });

  customerToken = createToken(customer);
  adminToken = createToken(admin);
});

afterEach(async () => {
  await Order.deleteMany({});
  await Book.deleteMany({});
  await Vendor.deleteMany({});
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongoServer.stop();
});

describe("Vendor API Tests", () => {
  // =========================================
  // VENDOR APPLICATION TESTS
  // =========================================

  test("Customer should submit a vendor application", async () => {
    const res = await request(app)
      .post("/api/vendors/apply")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        shopName: "Book Paradise",
        description: "A bookstore",
        phone: "01712345678",
        address: "Sylhet, Bangladesh",
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.application.shopName).toBe("Book Paradise");
    expect(res.body.application.status).toBe("pending");
  });

  test("Should reject application without login", async () => {
    const res = await request(app)
      .post("/api/vendors/apply")
      .send({
        shopName: "Book Paradise",
        phone: "01712345678",
        address: "Sylhet",
      });

    expect(res.statusCode).toBe(401);
  });

  test("Should reject invalid application data", async () => {
    const res = await request(app)
      .post("/api/vendors/apply")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        shopName: 123,
        phone: "01712345678",
        address: "Sylhet",
      });

    expect(res.statusCode).toBe(400);
  });

  test("Should prevent duplicate applications", async () => {
    await Vendor.create({
      user: customer._id,
      shopName: "Existing Shop",
      phone: "01712345678",
      address: "Sylhet",
    });

    const res = await request(app)
      .post("/api/vendors/apply")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        shopName: "Another Shop",
        phone: "01712345678",
        address: "Sylhet",
      });

    expect(res.statusCode).toBe(409);
  });

  test("Rejected customer should be able to resubmit application", async () => {
    const vendor = await Vendor.create({
      user: customer._id,
      shopName: "Old Shop",
      phone: "01712345678",
      address: "Sylhet",
      status: "rejected",
      rejectionReason: "Incomplete information",
      reviewedBy: admin._id,
      reviewedAt: new Date(),
    });

    const res = await request(app)
      .post("/api/vendors/apply")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        shopName: "New Shop",
        description: "Updated bookstore",
        phone: "01812345678",
        address: "Dhaka, Bangladesh",
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.application.shopName).toBe("New Shop");
    expect(res.body.application.status).toBe("pending");
    expect(res.body.application.rejectionReason).toBe("");

    const applications = await Vendor.find({
      user: customer._id,
    });

    expect(applications).toHaveLength(1);
    expect(applications[0]._id.toString()).toBe(
      vendor._id.toString()
    );
  });

  test("Admin should approve a vendor application", async () => {
    const vendor = await Vendor.create({
      user: customer._id,
      shopName: "Book Paradise",
      phone: "01712345678",
      address: "Sylhet",
    });

    const res = await request(app)
      .put(`/api/vendors/${vendor._id}/approve`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.application.status).toBe("approved");

    const updatedUser = await User.findById(customer._id);
    expect(updatedUser.role).toBe("vendor");
  });

  test("Customer should not approve a vendor application", async () => {
    const vendor = await Vendor.create({
      user: customer._id,
      shopName: "Book Paradise",
      phone: "01712345678",
      address: "Sylhet",
    });

    const res = await request(app)
      .put(`/api/vendors/${vendor._id}/approve`)
      .set("Authorization", `Bearer ${customerToken}`);

    expect(res.statusCode).toBe(403);
  });

  test("Admin should reject an application with a reason", async () => {
    const vendor = await Vendor.create({
      user: customer._id,
      shopName: "Book Paradise",
      phone: "01712345678",
      address: "Sylhet",
    });

    const res = await request(app)
      .put(`/api/vendors/${vendor._id}/reject`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        rejectionReason: "Incomplete business information",
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.application.status).toBe("rejected");
    expect(res.body.application.rejectionReason).toBe(
      "Incomplete business information"
    );

    const updatedUser = await User.findById(customer._id);
    expect(updatedUser.role).toBe("customer");
  });

  test("Should reject an application without a valid rejection reason", async () => {
    const vendor = await Vendor.create({
      user: customer._id,
      shopName: "Book Paradise",
      phone: "01712345678",
      address: "Sylhet",
    });

    const res = await request(app)
      .put(`/api/vendors/${vendor._id}/reject`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ rejectionReason: 123 });

    expect(res.statusCode).toBe(400);
  });

  test("Should return the customer's vendor application status", async () => {
    const vendor = await Vendor.create({
      user: customer._id,
      shopName: "Book Paradise",
      phone: "01712345678",
      address: "Sylhet",
    });

    const res = await request(app)
      .get("/api/vendors/status")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body._id).toBe(vendor._id.toString());
    expect(res.body.status).toBe("pending");
  });

  test("Should reject vendor access for an unapproved customer", async () => {
    const res = await request(app)
      .get("/api/orders/vendor/summary")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(res.statusCode).toBe(403);
  });

  // =========================================
  // VENDOR ORDER AND EARNINGS TESTS
  // =========================================

  test("Vendor should see only their own paid order items", async () => {
    const { vendor, token } = await createApprovedVendor(customer);

    const otherUser = await User.create({
      name: "Other Vendor",
      email: "other@vendor.test",
      password: "hashedpassword",
      role: "vendor",
    });

    const otherVendor = await Vendor.create({
      user: otherUser._id,
      shopName: "Other Shop",
      phone: "01812345678",
      address: "Dhaka",
      status: "approved",
    });

    const book1 = await Book.create({
      title: "My Book",
      author: "Author One",
      price: 300,
      category: "Fiction",
      vendorId: vendor._id,
    });

    const book2 = await Book.create({
      title: "Other Book",
      author: "Author Two",
      price: 500,
      category: "Science",
      vendorId: otherVendor._id,
    });

    await Order.create({
      user: customer._id,
      items: [
        {
          book: book1._id,
          vendorId: vendor._id,
          title: book1.title,
          price: 300,
          quantity: 2,
          status: "Processing",
        },
        {
          book: book2._id,
          vendorId: otherVendor._id,
          title: book2.title,
          price: 500,
          quantity: 1,
          status: "Processing",
        },
      ],
      totalAmount: 1100,
      paymentStatus: "Paid",
    });

    const res = await request(app)
      .get("/api/orders/vendor/my-orders")
      .set("Authorization", `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].items).toHaveLength(1);
    expect(res.body[0].items[0].title).toBe("My Book");
  });

  test("Vendor should not see unpaid orders", async () => {
    const { vendor, token } = await createApprovedVendor(customer);

    const book = await Book.create({
      title: "Unpaid Book",
      author: "Test Author",
      price: 300,
      category: "Fiction",
      vendorId: vendor._id,
    });

    await Order.create({
      user: customer._id,
      items: [
        {
          book: book._id,
          vendorId: vendor._id,
          title: book.title,
          price: 300,
          quantity: 1,
        },
      ],
      totalAmount: 300,
      paymentStatus: "Unpaid",
    });

    const res = await request(app)
      .get("/api/orders/vendor/my-orders")
      .set("Authorization", `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveLength(0);
  });

  test("Vendor should update their own item status sequentially", async () => {
    const { vendor, token } = await createApprovedVendor(customer);

    const book = await Book.create({
      title: "Status Test Book",
      author: "Test Author",
      price: 300,
      category: "Fiction",
      vendorId: vendor._id,
    });

    const order = await Order.create({
      user: customer._id,
      items: [
        {
          book: book._id,
          vendorId: vendor._id,
          title: book.title,
          price: 300,
          quantity: 1,
          status: "Processing",
        },
      ],
      totalAmount: 300,
      paymentStatus: "Paid",
    });

    const itemId = order.items[0]._id;

    const res = await request(app)
      .put(`/api/orders/vendor/${order._id}/items/${itemId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "Shipped" });

    expect(res.statusCode).toBe(200);
    expect(res.body.item.status).toBe("Shipped");
  });

  test("Vendor should not skip item status transitions", async () => {
    const { vendor, token } = await createApprovedVendor(customer);

    const book = await Book.create({
      title: "Transition Test Book",
      author: "Test Author",
      price: 300,
      category: "Fiction",
      vendorId: vendor._id,
    });

    const order = await Order.create({
      user: customer._id,
      items: [
        {
          book: book._id,
          vendorId: vendor._id,
          title: book.title,
          price: 300,
          quantity: 1,
          status: "Processing",
        },
      ],
      totalAmount: 300,
      paymentStatus: "Paid",
    });

    const itemId = order.items[0]._id;

    const res = await request(app)
      .put(`/api/orders/vendor/${order._id}/items/${itemId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "Delivered" });

    expect(res.statusCode).toBe(400);
  });

  test("Vendor should not update another vendor's item status", async () => {
    const { token } = await createApprovedVendor(customer);

    const otherUser = await User.create({
      name: "Other Vendor",
      email: "other@vendor.test",
      password: "hashedpassword",
      role: "vendor",
    });

    const otherVendor = await Vendor.create({
      user: otherUser._id,
      shopName: "Other Shop",
      phone: "01812345678",
      address: "Dhaka",
      status: "approved",
    });

    const book = await Book.create({
      title: "Protected Order Book",
      author: "Test Author",
      price: 300,
      category: "Fiction",
      vendorId: otherVendor._id,
    });

    const order = await Order.create({
      user: customer._id,
      items: [
        {
          book: book._id,
          vendorId: otherVendor._id,
          title: book.title,
          price: 300,
          quantity: 1,
          status: "Processing",
        },
      ],
      totalAmount: 300,
      paymentStatus: "Paid",
    });

    const itemId = order.items[0]._id;

    const res = await request(app)
      .put(`/api/orders/vendor/${order._id}/items/${itemId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "Shipped" });

    expect(res.statusCode).toBe(404);
  });

  test("Vendor earnings should calculate 10 percent commission correctly", async () => {
    const { vendor, token } = await createApprovedVendor(customer);

    const book = await Book.create({
      title: "Earnings Test Book",
      author: "Test Author",
      price: 500,
      category: "Fiction",
      vendorId: vendor._id,
    });

    await Order.create({
      user: customer._id,
      items: [
        {
          book: book._id,
          vendorId: vendor._id,
          title: book.title,
          price: 500,
          quantity: 2,
          status: "Processing",
        },
      ],
      totalAmount: 1000,
      paymentStatus: "Paid",
    });

    const res = await request(app)
      .get("/api/orders/vendor/summary")
      .set("Authorization", `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.totalBooksSold).toBe(2);
    expect(res.body.grossSales).toBe(1000);
    expect(res.body.commissionRate).toBe(10);
    expect(res.body.platformCommission).toBe(100);
    expect(res.body.vendorEarnings).toBe(900);
    expect(res.body.currency).toBe("BDT");
  });

  test("Cancelled vendor items should not count toward earnings", async () => {
    const { vendor, token } = await createApprovedVendor(customer);

    const book = await Book.create({
      title: "Cancelled Book",
      author: "Test Author",
      price: 500,
      category: "Fiction",
      vendorId: vendor._id,
    });

    await Order.create({
      user: customer._id,
      items: [
        {
          book: book._id,
          vendorId: vendor._id,
          title: book.title,
          price: 500,
          quantity: 2,
          status: "Cancelled",
        },
      ],
      totalAmount: 1000,
      paymentStatus: "Paid",
    });

    const res = await request(app)
      .get("/api/orders/vendor/summary")
      .set("Authorization", `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.totalBooksSold).toBe(0);
    expect(res.body.grossSales).toBe(0);
    expect(res.body.platformCommission).toBe(0);
    expect(res.body.vendorEarnings).toBe(0);
  });

  // =========================================
  // VENDOR BOOK MANAGEMENT TESTS
  // =========================================

  test("Approved vendor should add a book", async () => {
    const { vendor, token } = await createApprovedVendor(customer);

    const res = await request(app)
      .post("/api/books")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Vendor Book",
        author: "Test Author",
        price: 350,
        category: "Fiction",
        description: "A vendor book",
        stock: 10,
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.book.title).toBe("Vendor Book");
    expect(res.body.book.vendorId.toString()).toBe(
      vendor._id.toString()
    );
  });

  test("Approved vendor should update their own book", async () => {
    const { vendor, token } = await createApprovedVendor(customer);

    const book = await Book.create({
      title: "Old Title",
      author: "Test Author",
      price: 200,
      category: "Fiction",
      vendorId: vendor._id,
    });

    const res = await request(app)
      .put(`/api/books/${book._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Updated Title",
        author: "Test Author",
        price: 300,
        category: "Fiction",
        stock: 5,
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.book.title).toBe("Updated Title");
  });

  test("Approved vendor should delete their own book", async () => {
    const { vendor, token } = await createApprovedVendor(customer);

    const book = await Book.create({
      title: "Book to Delete",
      author: "Test Author",
      price: 200,
      category: "Fiction",
      vendorId: vendor._id,
    });

    const res = await request(app)
      .delete(`/api/books/${book._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(await Book.findById(book._id)).toBeNull();
  });

  test("Vendor should not update another vendor's book", async () => {
    const { token } = await createApprovedVendor(customer);

    const otherUser = await User.create({
      name: "Other Vendor",
      email: "other@vendor.test",
      password: "hashedpassword",
      role: "vendor",
    });

    const otherVendor = await Vendor.create({
      user: otherUser._id,
      shopName: "Other Shop",
      phone: "01812345678",
      address: "Dhaka",
      status: "approved",
    });

    const book = await Book.create({
      title: "Other Vendor Book",
      author: "Test Author",
      price: 200,
      category: "Fiction",
      vendorId: otherVendor._id,
    });

    const res = await request(app)
      .put(`/api/books/${book._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Stolen Update",
        author: "Test Author",
        price: 300,
        category: "Fiction",
      });

    expect(res.statusCode).toBe(403);
  });

  test("Vendor should not delete another vendor's book", async () => {
    const { token } = await createApprovedVendor(customer);

    const otherUser = await User.create({
      name: "Other Vendor",
      email: "other@vendor.test",
      password: "hashedpassword",
      role: "vendor",
    });

    const otherVendor = await Vendor.create({
      user: otherUser._id,
      shopName: "Other Shop",
      phone: "01812345678",
      address: "Dhaka",
      status: "approved",
    });

    const book = await Book.create({
      title: "Protected Book",
      author: "Test Author",
      price: 200,
      category: "Fiction",
      vendorId: otherVendor._id,
    });

    const res = await request(app)
      .delete(`/api/books/${book._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.statusCode).toBe(403);
    expect(await Book.findById(book._id)).not.toBeNull();
  });

  test("Customer should not add a book", async () => {
    const res = await request(app)
      .post("/api/books")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        title: "Unauthorized Book",
        author: "Test Author",
        price: 200,
        category: "Fiction",
      });

    expect(res.statusCode).toBe(403);
  });

  test("Admin should still add a book", async () => {
    const res = await request(app)
      .post("/api/books")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        title: "Admin Book",
        author: "Admin Author",
        price: 400,
        category: "Science",
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.book.vendorId).toBeNull();
  });
});
