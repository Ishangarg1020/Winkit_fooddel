const express = require("express");
const cors = require("cors");
require("dotenv").config();
const foodItemRoutes = require("./routes/fooditem.routes");
const userRoutes = require("./routes/user.routes");

const app = express();

// Middleware
app.use(express.json());
app.use(cors());

// Serve static files from public folder
app.use(express.static("public"));

// Root API endpoint - Documentation
app.get("/api", (req, res) => {
  res.json({
    message: "🍊 WINKIT - Backend API with CRUD Operations",
    version: "1.0.0",
    endpoints: {
      foodItems: {
        "GET /api/food-items": "Get all food items",
        "GET /api/food-items/:id": "Get food item by ID",
        "GET /api/food-items/category/:category": "Get food items by category",
        "POST /api/food-items": "Create new food item",
        "PUT /api/food-items/:id": "Update food item by ID",
        "DELETE /api/food-items/:id": "Delete food item by ID"
      },
      users: {
        "POST /api/users": "Register new user (multipart with optional profilePic)",
        "POST /api/users/login": "Login user",
        "POST /api/users/google": "Login/signup user via Google credential token",
        "GET /api/users": "Get all users (JWT required)",
        "GET /api/users/:id": "Get user by ID (JWT required)",
        "PUT /api/users/:id": "Update user by ID (JWT required)",
        "DELETE /api/users/:id": "Delete user by ID (JWT required)"
      }
    }
  });
});

app.get("/api/config", (req, res) => {
  res.json({
    googleClientId: process.env.GOOGLE_CLIENT_ID || ""
  });
});

// API Routes
app.use("/api/food-items", foodItemRoutes);
app.use("/api/users", userRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ 
    success: false,
    message: "Route not found" 
  });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    success: false,
    message: "Something went wrong!",
    error: err.message 
  });
});

module.exports = app;
