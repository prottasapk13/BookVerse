
const request = require("supertest");
const app = require("../app");

describe("BookVerse API Tests", () => {
  test("GET / should return API running message", async () => {
    const response = await request(app).get("/");

    expect(response.statusCode).toBe(200);
    expect(response.text).toBe("BookVerse API is running!");
  });

  test("GET unknown route should return 404", async () => {
    const response = await request(app).get("/unknown");

    expect(response.statusCode).toBe(404);
    expect(response.body.message).toBe("Route not found");
  });
});
