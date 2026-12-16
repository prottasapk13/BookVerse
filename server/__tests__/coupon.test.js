
const request = require("supertest");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../app");
const User = require("../models/User");
const Coupon = require("../models/Coupon");

let mongoServer;
let admin;
let customer;
let adminToken;
let customerToken;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

beforeEach(async () => {
  admin = await User.create({
    name: "Admin User",
    email: "admin@coupon.test",
    password: "hashedpassword",
    role: "admin",
  });

  customer = await User.create({
    name: "Customer User",
    email: "customer@coupon.test",
    password: "hashedpassword",
    role: "customer",
  });

  adminToken = jwt.sign(
    { id: admin._id, name: admin.name, email: admin.email, role: admin.role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );

  customerToken = jwt.sign(
    {
      id: customer._id,
      name: customer.name,
      email: customer.email,
      role: customer.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
});

afterEach(async () => {
  await Coupon.deleteMany({});
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongoServer.stop();
});

describe("Coupon API Tests", () => {
  test("Admin should create a coupon", async () => {
    const res = await request(app)
      .post("/api/coupons")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        code: "SAVE20",
        discountType: "percentage",
        discountValue: 20,
        minOrderAmount: 500,
        expiryDate: "2099-12-31",
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.coupon.code).toBe("SAVE20");
  });

  test("Customer should not create a coupon", async () => {
    const res = await request(app)
      .post("/api/coupons")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        code: "SAVE20",
        discountValue: 20,
        expiryDate: "2099-12-31",
      });

    expect(res.statusCode).toBe(403);
  });

  test("Should reject duplicate coupon codes", async () => {
    await Coupon.create({
      code: "SAVE20",
      discountValue: 20,
      expiryDate: "2099-12-31",
    });

    const res = await request(app)
      .post("/api/coupons")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        code: "SAVE20",
        discountValue: 10,
        expiryDate: "2099-12-31",
      });

    expect(res.statusCode).toBe(400);
  });

  test("Should validate a percentage coupon", async () => {
    await Coupon.create({
      code: "SAVE20",
      discountType: "percentage",
      discountValue: 20,
      minOrderAmount: 500,
      expiryDate: "2099-12-31",
    });

    const res = await request(app)
      .post("/api/coupons/validate")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        code: "SAVE20",
        orderAmount: 1000,
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.discount).toBe(200);
    expect(res.body.finalAmount).toBe(800);
  });

  test("Should reject an expired coupon", async () => {
    await Coupon.create({
      code: "OLD10",
      discountValue: 10,
      expiryDate: "2020-01-01",
    });

    const res = await request(app)
      .post("/api/coupons/validate")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        code: "OLD10",
        orderAmount: 1000,
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Coupon has expired");
  });

  test("Admin should get all coupons", async () => {
    await Coupon.create({
      code: "SAVE20",
      discountValue: 20,
      expiryDate: "2099-12-31",
    });

    const res = await request(app)
      .get("/api/coupons")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  test("Admin should deactivate a coupon", async () => {
    const coupon = await Coupon.create({
      code: "SAVE20",
      discountValue: 20,
      expiryDate: "2099-12-31",
    });

    const res = await request(app)
      .patch(`/api/coupons/${coupon._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ isActive: false });

    expect(res.statusCode).toBe(200);
    expect(res.body.coupon.isActive).toBe(false);
  });
});
