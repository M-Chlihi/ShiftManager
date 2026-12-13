"use strict";

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../../models/User.Model");
const Shift = require("../../models/Shift.Model");

let counter = 0;

async function createUser(overrides = {}) {
  counter += 1;
  const password = overrides.password || "Password123!";
  const user = await User.create({
    name: `User ${counter}`,
    email: `user${counter}@example.com`,
    team: "sozialarbeiter",
    role: "employee",
    ...overrides,
    password: await bcrypt.hash(password, 4), // low cost = fast tests
  });
  return { user, password };
}

const authHeader = (user) => ({
  Authorization: `Bearer ${jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "1h" })}`,
});

async function createShift(employee, overrides = {}) {
  return Shift.create({
    employee: employee._id,
    start: new Date("2026-03-10T08:00:00.000Z"),
    end: new Date("2026-03-10T16:00:00.000Z"),
    ...overrides,
  });
}

module.exports = { createUser, authHeader, createShift };
