"use strict";

require("dotenv").config();
const app = require("./app");

// const express = require("express");
// const cors = require("cors");

// const errorHandler = require("./middlewares/errorHandler");
const { connectDB } = require("./config/db");
const { redisClient } = require("./controllers/userController");
// const queryHandler = require("./middlewares/queryHandler");

// const authRoutes = require("./routes/authRoutes");
// const userRoutes = require("./routes/userRoutes");
// const shiftRoutes = require("./routes/shiftRoutes");

// const app = express();

// app.use(
//   cors({
//     origin: process.env.CLIENT_URL,
//     methods: ["GET", "POST", "PUT", "DELETE"],
//     allowedHeaders: ["Content-Type", "Authorization"],
//   }),
// );
async function startdbRedis() {
  await connectDB();
  await redisClient.connect();
}
startdbRedis();
// this comment from locascipher
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
// app.use(express.json());

// app.use("/api/auth", authRoutes);
// app.use("/api/users", userRoutes);
// app.use("/api/shifts", shiftRoutes);

// app.use(errorHandler);

// app.get("/health", (req, res) => {
//   res.status(200).send("OK service is running with no issues");
// });
