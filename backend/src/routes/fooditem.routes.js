const express = require("express");
const router = express.Router();
const foodItemController = require("../controllers/fooditem.controller");
const authMiddleware = require("../middleware/auth.middleware");

router.post("/", authMiddleware, foodItemController.createFoodItem);
router.get("/", foodItemController.getAllFoodItems);
router.get("/category/:category", foodItemController.getFoodItemsByCategory);
router.get("/:id", foodItemController.getFoodItemById);
router.put("/:id", authMiddleware, foodItemController.updateFoodItem);
router.delete("/:id", authMiddleware, foodItemController.deleteFoodItem);

module.exports = router;
