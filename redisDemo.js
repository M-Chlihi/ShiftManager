const express = require("express");
const mongoose = require("mongoose");
const { createClient } = require("redis");
const Product = require("./models/Product");
const app = express();
app.use(express.json());
const redisClient = createClient({
  url: process.env.REDIS_URL,
});
redisClient.on("error", (err) => {
  console.error("Redis Error:", err.message);
});
async function startServer() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("MongoDB connected");
  await redisClient.connect();
  console.log("Redis connected");
  app.listen(process.env.PORT || 3000, () => {
    console.log("Server running on port 3000");
  });
} // Create a product
app.post("/products", async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json({
      message: "Product created successfully",
      product,
    });
  } catch (err) {
    res.status(400).json({
      error: err.message,
    });
  }
}); // Get a product with Redis caching
app.get("/products/:id", async (req, res) => {
  try {
    const cacheKey = `product:${req.params.id}`; // Check Redis cache
    const cachedProduct = await redisClient.get(cacheKey);
    if (cachedProduct) {
      return res.json({
        source: "Redis Cache",
        product: JSON.parse(cachedProduct),
      });
    } // Fetch from MongoDB if cache misses
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    } // Store the result in Redis for 60 seconds
    await redisClient.setEx(cacheKey, 60, JSON.stringify(product));
    res.json({
      source: "MongoDB",
      product,
    });
  } catch (err) {
    res.status(500).json({
      error: err.message,
    });
  }
}); // Update a product and invalidate its cache
app.put("/products/:id", async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }
    await redisClient.del(`product:${req.params.id}`);
    res.json({
      message: "Product updated successfully",
      product,
    });
  } catch (err) {
    res.status(400).json({
      error: err.message,
    });
  }
});
startServer().catch((err) => {
  console.error("Server startup failed:", err.message);
  process.exit(1);
});
