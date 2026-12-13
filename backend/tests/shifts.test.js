"use strict";

const request = require("supertest");
const app = require("../app");
const db = require("./helpers/db");
const { expectStatus } = require("./helpers/expectStatus");
const Shift = require("../models/Shift.Model");
const { createUser, authHeader, createShift } = require("./helpers/factories");

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.disconnect);

describe("POST /api/shifts", () => {
  it("lets an admin create several shifts at once", async () => {
    const { user: admin } = await createUser({ role: "admin" });
    const { user: employee } = await createUser();

    const res = await request(app)
      .post("/api/shifts")
      .set(authHeader(admin))
      .send([
        { employee: employee._id, start: "2026-03-10T08:00:00.000Z", end: "2026-03-10T16:00:00.000Z" },
        { employee: employee._id, start: "2026-03-11T08:00:00.000Z", end: "2026-03-11T16:00:00.000Z" },
      ]);

    expectStatus(res, 201);
    expect(res.body.shifts).toHaveLength(2);
    expect(await Shift.countDocuments()).toBe(2);
  });

  it("rejects dates that are not valid ISO strings", async () => {
    const { user: admin } = await createUser({ role: "admin" });
    const { user: employee } = await createUser();

    const res = await request(app)
      .post("/api/shifts")
      .set(authHeader(admin))
      .send({ employee: employee._id, start: "tomorrow morning", end: "later" });

    expectStatus(res, 400);
    expect(await Shift.countDocuments()).toBe(0);
  });

  it("is forbidden for employees", async () => {
    const { user: employee } = await createUser();

    const res = await request(app)
      .post("/api/shifts")
      .set(authHeader(employee))
      .send({ employee: employee._id, start: "2026-03-10T08:00:00.000Z", end: "2026-03-10T16:00:00.000Z" });

    expectStatus(res, 403);
  });
});

describe("GET /api/shifts", () => {
  it("shows an employee only their own shifts", async () => {
    const { user: alice } = await createUser();
    const { user: bob } = await createUser();
    await createShift(alice);
    await createShift(bob);
    await createShift(bob, { start: new Date("2026-03-12T08:00:00.000Z"), end: new Date("2026-03-12T16:00:00.000Z") });

    const res = await request(app).get("/api/shifts").set(authHeader(alice));

    expectStatus(res, 200);
    expect(res.body.count).toBe(1);
    expect(res.body.shifts[0].employee.email).toBe(alice.email);
  });

  it("lets an admin filter all shifts by month", async () => {
    const { user: admin } = await createUser({ role: "admin" });
    const { user: employee } = await createUser();
    await createShift(employee); // March 2026
    await createShift(employee, {
      start: new Date("2026-04-02T08:00:00.000Z"),
      end: new Date("2026-04-02T16:00:00.000Z"),
    });

    const res = await request(app)
      .get("/api/shifts?start=2026-03-15")
      .set(authHeader(admin));

    expectStatus(res, 200);
    expect(res.body.count).toBe(1);
  });
});

describe("GET /api/shifts/:id", () => {
  it("forbids an employee from reading another employee's shift", async () => {
    const { user: alice } = await createUser();
    const { user: bob } = await createUser();
    const bobsShift = await createShift(bob);

    const res = await request(app).get(`/api/shifts/${bobsShift._id}`).set(authHeader(alice));

    expectStatus(res, 403);
  });
});

describe("DELETE /api/shifts (by month)", () => {
  it("requires the year and month query parameters", async () => {
    const { user: admin } = await createUser({ role: "admin" });

    const res = await request(app).delete("/api/shifts").set(authHeader(admin));

    expectStatus(res, 400);
  });
});
