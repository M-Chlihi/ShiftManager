"use strict";

require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User.Model");

const {
  MONGO_URI,
  ADMIN_NAME = "Admin",
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
} = process.env;

async function main() {
  if (!MONGO_URI) throw new Error("MONGO_URI is not set");
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD");
  }
  if (ADMIN_PASSWORD.length < 12) {
    throw new Error("ADMIN_PASSWORD must be at least 12 characters");
  }

  await mongoose.connect(MONGO_URI);

  const existing = await User.findOne({ email: ADMIN_EMAIL });
  if (existing) {
    console.log(
      `User ${ADMIN_EMAIL} already exists (role: ${existing.role}). Nothing to do.`,
    );
    return;
  }

  const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 10);
  await User.create({
    name: ADMIN_NAME,
    email: ADMIN_EMAIL,
    password: hashedPassword,
    role: "admin",
    isActive: true,
  });
  console.log(`Admin ${ADMIN_EMAIL} created.`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
