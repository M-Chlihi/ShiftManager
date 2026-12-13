"use strict";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-not-for-production-0123456789";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.MONGO_URI_TEST =
  process.env.MONGO_URI_TEST || "mongodb://127.0.0.1:27018/shift-manager-test";
