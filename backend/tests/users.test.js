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

describe("GET /api/users", () => {
  it("rejects requests without a token", async () => {
    const res = await request(app).get("/api/users");
    expectStatus(res, 401);
  });

  it("is forbidden for employees", async () => {
    const { user } = await createUser();
    const res = await request(app).get("/api/users").set(authHeader(user));
    expectStatus(res, 403);
  });

  it("lets an admin list employees only, without passwords", async () => {
    const { user: admin } = await createUser({ role: "admin" });
    await createUser({ team: "sozialarbeiter" });
    await createUser({ team: "sozialbetreuer" });

    const res = await request(app).get("/api/users").set(authHeader(admin));

    expectStatus(res, 200);
    expect(res.body.count.total).toBe(2); // the admin is not counted
    expect(res.body.count.sozialarbeiter).toBe(1);
    expect(res.body.count.sozialbetreuer).toBe(1);
    expect(res.body.users).toHaveLength(2);
    res.body.users.forEach((u) => expect(u).not.toHaveProperty("password"));
  });
});

describe("GET /api/users/:id", () => {
  it("lets an employee read their own profile but not someone else's", async () => {
    const { user: me } = await createUser();
    const { user: other } = await createUser();

    const own = await request(app).get(`/api/users/${me._id}`).set(authHeader(me));
    const forbidden = await request(app).get(`/api/users/${other._id}`).set(authHeader(me));

    expectStatus(own, 200);
    expect(own.body.user.email).toBe(me.email);
    expect(own.body.user).not.toHaveProperty("password");
    expectStatus(forbidden, 403);
  });
});

describe("PUT /api/users (change own password)", () => {
  it("changes the password when the current one is correct", async () => {
    const { user, password } = await createUser();

    const res = await request(app)
      .put("/api/users")
      .set(authHeader(user))
      .send({ password, newPassword: "NewPassword456!" });
    expectStatus(res, 200);

    const oldLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password });
    const newLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: user.email, password: "NewPassword456!" });

    expectStatus(oldLogin, 401);
    expectStatus(newLogin, 200);
  });

  it("returns 401 when the current password is wrong", async () => {
    const { user } = await createUser();

    const res = await request(app)
      .put("/api/users")
      .set(authHeader(user))
      .send({ password: "not-my-password", newPassword: "NewPassword456!" });

    expectStatus(res, 401);
  });
});

describe("DELETE /api/users/:id", () => {
  it("is forbidden for employees", async () => {
    const { user } = await createUser();
    const { user: victim } = await createUser();

    const res = await request(app).delete(`/api/users/${victim._id}`).set(authHeader(user));

    expectStatus(res, 403);
    expect(await User.countDocuments({ _id: victim._id })).toBe(1);
  });

  it("lets an admin delete a user", async () => {
    const { user: admin } = await createUser({ role: "admin" });
    const { user: victim } = await createUser();

    const res = await request(app).delete(`/api/users/${victim._id}`).set(authHeader(admin));

    expectStatus(res, 200);
    expect(await User.countDocuments({ _id: victim._id })).toBe(0);
  });
});
