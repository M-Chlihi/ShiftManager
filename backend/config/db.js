const mongoose = require("mongoose");
// const redis = require("redis");

require("dotenv").config();

// const DB_USER = process.env.DB_USER || "root";
// const DB_PASSWORD = process.env.DB_PASSWORD || "examplepassword";
// const DB_HOST = process.env.DB_HOST || "db";
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected");
  } catch (error) {
    console.error("MongoDB connection error:", error);
    process.exit(1);
  }
};

// const REDIS_HOST = process.env.REDIS_HOST || "redis";
// const REDIS_PORT = process.env.REDIS_PORT || "6379";
// const client = redis.createClient({
//   url: `redis://${REDIS_HOST}:${REDIS_PORT}`,
// });

// client.on("error", (err) => console.log("Redis Client Error", err));
// client.on("connect", () => console.log("Redis Client Connected"));

module.exports = { connectDB };
