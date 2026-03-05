const express = require("express");
const router = express.Router();
const foodItemController = require("../controllers/fooditem.controller");

router.post("/", foodItemController.createFoodItem);
router.get("/", foodItemController.getAllFoodItems);
router.get("/:id", foodItemController.getFoodItemById);
router.get("/category/:category", foodItemController.getFoodItemsByCategory);
router.put("/:id", foodItemController.updateFoodItem);
router.delete("/:id", foodItemController.deleteFoodItem);

module.exports = router;
