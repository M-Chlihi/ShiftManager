"use strict";

const mongoose = require("mongoose");
const User = require("../../models/User.Model");
const Shift = require("../../models/Shift.Model");

async function connect() {
  try {
    // serverSelectionTimeoutMS: fail fast (5 s) when the database is unreachable.
    // runtimeAdapters: the MongoDB driver loads the "os" module with a dynamic import(),
    // which Jest does not support, so the driver would send an empty handshake and
    // MongoDB 7 rejects it ("Missing required sub-document 'driver'"). Passing os fixes it.
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
      runtimeAdapters: { os: require("os") },
    });
  } catch (err) {
    throw new Error(
      `Cannot reach the test database at ${process.env.MONGO_URI}. ` +
        `Is it running? Try: npm run test:db:up\n${err.message}`,
      { cause: err },
    );
  }

  // Safety net: tests delete data, so refuse to run on a non-test database.
  const name = mongoose.connection.name;
  if (!name.endsWith("-test")) {
    await mongoose.disconnect();
    throw new Error(`Refusing to run tests on database "${name}" (name must end with -test)`);
  }

  await Promise.all([User.init(), Shift.init()]); // make sure indexes exist
}

const isConnected = () => mongoose.connection.readyState === 1;

async function clear() {
  if (!isConnected()) return; // connect() already failed with a clear message
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

async function disconnect() {
  if (!isConnected()) return;
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}

module.exports = { connect, clear, disconnect };
