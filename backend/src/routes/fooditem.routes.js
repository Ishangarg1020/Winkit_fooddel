const express = require("express");
const router = express.Router();
const foodItemController = require("../controllers/fooditem.controller");
const authMiddleware = require("../middleware/auth.middleware");
const { adminOnly } = require("../middleware/role.middleware");

// Public routes
router.get("/", foodItemController.getAllFoodItems);
router.get("/category/:category", foodItemController.getFoodItemsByCategory);
router.get("/:id", foodItemController.getFoodItemById);

// Admin only routes
router.post("/", authMiddleware, adminOnly, foodItemController.createFoodItem);
router.put("/:id", authMiddleware, adminOnly, foodItemController.updateFoodItem);
router.delete("/:id", authMiddleware, adminOnly, foodItemController.deleteFoodItem);

module.exports = router;
