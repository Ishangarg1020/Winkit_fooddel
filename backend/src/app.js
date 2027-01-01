const express = require("express");
const cors = require("cors");
require("dotenv").config();
const foodItemRoutes = require("./routes/fooditem.routes");
const userRoutes = require("./routes/user.routes");
const orderRoutes = require("./routes/order.routes");
const reviewRoutes = require("./routes/review.routes");

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// CORS configuration - restrict to specific origins in production
const corsOptions = {
  origin: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3001', 'http://localhost:3000'],
  credentials: true
};
app.use(cors(corsOptions));

// Serve static files from public folder
app.use(express.static("public"));

// Configuration endpoint - expose public configuration
app.get("/api/config", (req, res) => {
  res.json({
    googleClientId: process.env.GOOGLE_CLIENT_ID || ""
  });
});

// Root API endpoint - Documentation
app.get("/api", (req, res) => {
  res.json({
    message: "🍽️ FOODFOOD - Professional Food Delivery API",
    version: "2.0.0",
    features: ["Real-time Orders", "Admin Dashboard", "Customer Ordering", "Google Login", "JWT Auth"],
    endpoints: {
      foodItems: {
        "GET /api/food-items": "Get all food items",
        "GET /api/food-items/:id": "Get food item by ID",
        "GET /api/food-items/category/:category": "Get food items by category",
        "POST /api/food-items": "Create new food item (Admin only)",
        "PUT /api/food-items/:id": "Update food item (Admin only)",
        "DELETE /api/food-items/:id": "Delete food item (Admin only)"
      },
      users: {
        "POST /api/users": "Register new user",
        "POST /api/users/login": "Login user",
        "POST /api/users/google": "Login/signup via Google",
        "GET /api/users": "Get all users (Admin only)",
        "GET /api/users/:id": "Get user by ID",
        "PUT /api/users/:id": "Update user profile",
        "DELETE /api/users/:id": "Delete user (Admin only)"
      },
      orders: {
        "POST /api/orders": "Create new order (Customer)",
        "GET /api/orders/my-orders": "Get customer's orders",
        "GET /api/orders/:orderId": "Get order details",
        "PATCH /api/orders/:orderId/cancel": "Cancel order",
        "GET /api/orders/admin/all-orders": "Get all orders (Admin)",
        "PATCH /api/orders/:orderId/status": "Update order status (Admin)",
        "PATCH /api/orders/:orderId/assign": "Assign order to admin",
        "GET /api/orders/admin/analytics": "Get order analytics (Admin)",
        "DELETE /api/orders/:orderId": "Delete order (Admin)"
      }
    }
  });
});

// API Routes
app.use("/api/food-items", foodItemRoutes);
app.use("/api/users", userRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/reviews", reviewRoutes);

// 404 Handler - Route not found
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
    path: req.path,
    method: req.method
  });
});

// Global Error Handler - Must be last
app.use((err, req, res, next) => {
  console.error("❌ Error:", err.message);
  
  // Don't leak sensitive error details in production
  const isDevelopment = process.env.NODE_ENV !== 'production';
  
  res.status(err.status || 500).json({
    success: false,
    message: isDevelopment ? err.message : "Internal Server Error",
    ...(isDevelopment && { error: err.stack })
  });
});

module.exports = app;
