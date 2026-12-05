
const request = require("supertest");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../app");
const User = require("../models/User");

// Mock Resend: No real emails will be sent during tests
jest.mock("resend", () => ({
  Resend: jest.fn().mockImplementation(() => ({
    emails: {
      send: jest.fn().mockResolvedValue({
        data: { id: "test-email-id" },
        error: null,
      }),
    },
  })),
}));

let mongoServer;

beforeAll(async () => {
  // Test-only Resend API key
  process.env.RESEND_API_KEY = "test-resend-api-key";

  mongoServer = await MongoMemoryServer.create();

  await mongoose.connect(mongoServer.getUri());
});

afterEach(async () => {
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongoServer.stop();
});

// ==========================================
// REGISTER TESTS
// ==========================================

describe("Register API Tests", () => {
  test("Should register a new user successfully", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "test@example.com",
        password: "123456",
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.message).toBe("Registration successful");
    expect(response.body.user.email).toBe("test@example.com");

    const user = await User.findOne({
      email: "test@example.com",
    });

    expect(user).not.toBeNull();
    expect(user.password).not.toBe("123456");
  });

  test("Should reject duplicate email registration", async () => {
    await User.create({
      name: "Existing User",
      email: "test@example.com",
      password: "hashedpassword",
    });

    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Another User",
        email: "test@example.com",
        password: "123456",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "User already exists with this email"
    );
  });

  test("Should reject registration with missing fields", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        email: "test@example.com",
        password: "123456",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Please provide name, email and password"
    );
  });
});

// ==========================================
// LOGIN TESTS
// ==========================================

describe("Login API Tests", () => {
  beforeEach(async () => {
    const hashedPassword = await bcrypt.hash("123456", 10);

    await User.create({
      name: "Login Test User",
      email: "login@example.com",
      password: hashedPassword,
    });
  });

  test("Should login with correct email and password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "login@example.com",
        password: "123456",
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.message).toBe("Login successful");
    expect(response.body.token).toBeDefined();
    expect(response.body.user.email).toBe("login@example.com");
  });

  test("Should reject incorrect password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "login@example.com",
        password: "wrongpassword",
      });

    expect(response.statusCode).toBe(401);
    expect(response.body.message).toBe(
      "Invalid email or password"
    );
  });

  test("Should reject login with missing fields", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "login@example.com",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Please provide email and password"
    );
  });
});

// ==========================================
// FORGOT PASSWORD TESTS
// ==========================================

describe("Forgot Password API Tests", () => {
  beforeEach(async () => {
    await User.create({
      name: "Reset Test User",
      email: "reset@example.com",
      password: await bcrypt.hash("123456", 10),
    });
  });

  test("Should send reset email for existing user", async () => {
    const response = await request(app)
      .post("/api/auth/forgot-password")
      .send({
        email: "reset@example.com",
      });

    expect(response.statusCode).toBe(200);

    expect(response.body.message).toContain(
      "password reset link has been sent"
    );

    const user = await User.findOne({
      email: "reset@example.com",
    });

    expect(user.passwordResetTokenHash).toBeTruthy();
    expect(user.passwordResetExpires).toBeInstanceOf(Date);
  });

  test("Should return generic message for unknown email", async () => {
    const response = await request(app)
      .post("/api/auth/forgot-password")
      .send({
        email: "unknown@example.com",
      });

    expect(response.statusCode).toBe(200);

    expect(response.body.message).toContain(
      "password reset link has been sent"
    );
  });

  test("Should reject request without email", async () => {
    const response = await request(app)
      .post("/api/auth/forgot-password")
      .send({});

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Please provide your email"
    );
  });
});

// ==========================================
// RESET PASSWORD TESTS
// ==========================================

describe("Reset Password API Tests", () => {
  let resetUser;
  let resetToken;

  beforeEach(async () => {
    resetUser = await User.create({
      name: "Reset Test User",
      email: "reset@example.com",
      password: await bcrypt.hash("oldpass123", 10),
    });

    resetToken = jwt.sign(
      {
        id: resetUser._id,
        purpose: "password-reset",
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "15m",
      }
    );

    const crypto = require("crypto");

    resetUser.passwordResetTokenHash = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    resetUser.passwordResetExpires = new Date(
      Date.now() + 15 * 60 * 1000
    );

    await resetUser.save();
  });

  test("Should reset password with valid token", async () => {
    const response = await request(app)
      .post("/api/auth/reset-password")
      .send({
        token: resetToken,
        password: "newpass123",
      });

    expect(response.statusCode).toBe(200);

    expect(response.body.message).toContain(
      "Password reset successful"
    );

    const updatedUser = await User.findById(resetUser._id);

    const passwordMatches = await bcrypt.compare(
      "newpass123",
      updatedUser.password
    );

    expect(passwordMatches).toBe(true);
    expect(updatedUser.passwordResetTokenHash).toBeNull();
    expect(updatedUser.passwordResetExpires).toBeNull();
  });

  test("Should reject invalid reset token", async () => {
    const response = await request(app)
      .post("/api/auth/reset-password")
      .send({
        token: "invalid-token",
        password: "newpass123",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Invalid or expired reset link"
    );
  });

  test("Should reject reset request without token", async () => {
    const response = await request(app)
      .post("/api/auth/reset-password")
      .send({
        password: "newpass123",
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
      "Token and new password are required"
    );
  });
});
