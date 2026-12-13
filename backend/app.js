"use strict";

const express = require("express");
const cors = require("cors");

const errorHandler = require("./middlewares/errorHandler");
const queryHandler = require("./middlewares/queryHandler");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const shiftRoutes = require("./routes/shiftRoutes");

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json());
app.use(queryHandler);

app.get("/health", (req, res) => {
  res.status(200).send("OK service is running with no issues");
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/shifts", shiftRoutes);

app.use(errorHandler);

module.exports = app;
