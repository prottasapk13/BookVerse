
const request = require("supertest");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../app");
const User = require("../models/User");
const Book = require("../models/Book");
const Review = require("../models/Review");

let mongoServer;
let user;
let book;
let token;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

beforeEach(async () => {
  user = await User.create({
    name: "Test User",
    email: "review@test.com",
    password: "hashedpassword",
  });

  book = await Book.create({
    title: "Test Book",
    author: "Test Author",
    price: 500,
    category: "Fiction",
    stock: 10,
  });

  token = jwt.sign(
    {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
});

afterEach(async () => {
  await Review.deleteMany({});
  await Book.deleteMany({});
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongoServer.stop();
});

describe("Review API Tests", () => {
  test("Should create a review successfully", async () => {
    const response = await request(app)
      .post(`/api/reviews/${book._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        rating: 5,
        comment: "Excellent book!",
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.review.rating).toBe(5);
    expect(response.body.review.comment).toBe("Excellent book!");
  });

  test("Should reject review without login", async () => {
    const response = await request(app)
      .post(`/api/reviews/${book._id}`)
      .send({
        rating: 5,
        comment: "Excellent book!",
      });

    expect(response.statusCode).toBe(401);
  });

  test("Should reject invalid rating", async () => {
    const response = await request(app)
      .post(`/api/reviews/${book._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        rating: 6,
        comment: "Excellent book!",
      });

    expect(response.statusCode).toBe(400);
  });

  test("Should reject review for a non-existing book", async () => {
    const fakeBookId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .post(`/api/reviews/${fakeBookId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        rating: 4,
        comment: "Good book!",
      });

    expect(response.statusCode).toBe(404);
  });

  test("Should prevent duplicate reviews", async () => {
    await Review.create({
      book: book._id,
      user: user._id,
      rating: 4,
      comment: "Good book!",
    });

    const response = await request(app)
      .post(`/api/reviews/${book._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        rating: 5,
        comment: "Another review!",
      });

    expect(response.statusCode).toBe(400);
  });

  test("Should get reviews for a book", async () => {
    await Review.create({
      book: book._id,
      user: user._id,
      rating: 5,
      comment: "Excellent book!",
    });

    const response = await request(app)
      .get(`/api/reviews/${book._id}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.reviews[0].comment).toBe("Excellent book!");
  });
});
