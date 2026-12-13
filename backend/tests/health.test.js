"use strict";

const request = require("supertest");
const app = require("../app");

describe("GET /health", () => {
  it("returns 200 without needing a database or a token", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
  });
});
