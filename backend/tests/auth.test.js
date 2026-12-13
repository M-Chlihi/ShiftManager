"use strict";

const request = require("supertest");
const app = require("../app");
const db = require("./helpers/db");
const { expectStatus } = require("./helpers/expectStatus");
const User = require("../models/User.Model");
const { createUser, authHeader } = require("./helpers/factories");

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.disconnect);

// Public sign-up is closed: only a logged-in admin can create accounts.
async function registerAsAdmin(body) {
  const { user: admin } = await createUser({ role: "admin" });
  return request(app).post("/api/auth/register").set(authHeader(admin)).send(body);
}

const newUser = {
  name: "Jane Doe",
  email: "jane@example.com",
  password: "Password123!",
  team: "sozialbetreuer",
  workType: "part-time",
};

describe("POST /api/auth/register", () => {
  it("is closed to anonymous visitors", async () => {
    const res = await request(app).post("/api/auth/register").send(newUser);
    expectStatus(res, 401);
  });

  it("creates an employee and returns a token but never the password", async () => {
    const res = await registerAsAdmin(newUser);

    expectStatus(res, 201);
    expect(res.body).toMatchObject({ email: newUser.email, role: "employee" });
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body).not.toHaveProperty("password");
  });

  it("ignores a role sent by the client (no self-promotion to admin)", async () => {
    const res = await registerAsAdmin({ ...newUser, role: "admin" });

    expectStatus(res, 201);
    expect(res.body.role).toBe("employee");
  });

  it("stores the password hashed, never in plain text", async () => {
    await registerAsAdmin(newUser);

    const stored = await User.findOne({ email: newUser.email });
    expect(stored.password).not.toBe(newUser.password);
    expect(stored.password).toMatch(/^\$2[aby]\$/); // bcrypt format
  });

  it("rejects an email that already exists", async () => {
    await registerAsAdmin(newUser);
    const res = await registerAsAdmin(newUser);

    expectStatus(res, 400);
    expect(res.body.message).toMatch(/already exists/i);
  });
});

describe("POST /api/auth/login", () => {
  it("returns a token for valid credentials", async () => {
    const { user, password } = await createUser();
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password });

    expectStatus(res, 200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body).not.toHaveProperty("password");
  });

  it("returns 401 for a wrong password", async () => {
    const { user } = await createUser();
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: "wrong-password" });

    expectStatus(res, 401);
  });

  it("returns 401 for an unknown email", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@example.com", password: "whatever" });

    expectStatus(res, 401);
  });
});

describe("GET /api/auth/profile", () => {
  it("requires a token", async () => {
    const res = await request(app).get("/api/auth/profile");
    expectStatus(res, 401);
  });

  it("returns the logged-in user without the password", async () => {
    const { user } = await createUser();
    const res = await request(app).get("/api/auth/profile").set(authHeader(user));

    expectStatus(res, 200);
    expect(res.body.email).toBe(user.email);
    expect(res.body).not.toHaveProperty("password");
  });
});
