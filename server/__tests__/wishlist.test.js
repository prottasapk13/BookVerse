
const request = require("supertest");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../app");
const User = require("../models/User");
const Book = require("../models/Book");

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
    email: "wishlist@test.com",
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
  await User.deleteMany({});
  await Book.deleteMany({});
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongoServer.stop();
});

describe("Wishlist API Tests", () => {
  test("Should add a book to wishlist", async () => {
    const res = await request(app)
      .post(`/api/wishlist/${book._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("Book added to wishlist");
  });

  test("Should reject wishlist access without login", async () => {
    const res = await request(app).get("/api/wishlist");

    expect(res.statusCode).toBe(401);
  });

  test("Should get user's wishlist", async () => {
    user.wishlist.push(book._id);
    await user.save();

    const res = await request(app)
      .get("/api/wishlist")
      .set("Authorization", `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.wishlist).toHaveLength(1);
    expect(res.body.wishlist[0].title).toBe("Test Book");
  });

  test("Should remove a book from wishlist", async () => {
    user.wishlist.push(book._id);
    await user.save();

    const res = await request(app)
      .delete(`/api/wishlist/${book._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("Book removed from wishlist");
  });

  test("Should reject adding a non-existing book", async () => {
    const fakeBookId = new mongoose.Types.ObjectId();

    const res = await request(app)
      .post(`/api/wishlist/${fakeBookId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.statusCode).toBe(404);
    expect(res.body.message).toBe("Book not found");
  });

  test("Should prevent adding the same book twice", async () => {
    user.wishlist.push(book._id);
    await user.save();

    const res = await request(app)
      .post(`/api/wishlist/${book._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe(
      "Book already exists in wishlist"
    );
  });
});

