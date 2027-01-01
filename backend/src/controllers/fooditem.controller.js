const FoodItem = require("../models/fooditem.model");
const { extractOgImage } = require('../utils/og.util');

exports.createFoodItem = async (req, res) => {
  try {
    const { name, description, price, category, image } = req.body;

    if (!name || !price || !category) {
      return res.status(400).json({ 
        success: false,
        message: "Name, price, and category are required" 
      });
    }

    // Determine final image: if a webpage URL was provided, try to extract og:image
    let finalImage = image || "default.png";
    if (image && typeof image === 'string' && image.startsWith('http') && !image.match(/\.(jpg|jpeg|png|gif|svg|webp)(\?.*)?$/i)) {
      const og = await extractOgImage(image);
      if (og) finalImage = og;
    }

    const newFoodItem = await FoodItem.create({
      name,
      description: description || "",
      price: Number(price),
      category,
      image: finalImage
    });

    res.status(201).json({
      success: true,
      message: "Food item added successfully",
      data: newFoodItem
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

exports.getAllFoodItems = async (req, res) => {
  try {
    const foodItems = await FoodItem.find().sort({ createdAt: -1 });
    res.json({
      success: true,
      count: foodItems.length,
      data: foodItems
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

exports.getFoodItemById = async (req, res) => {
  try {
    const foodItem = await FoodItem.findById(req.params.id);

    if (!foodItem) {
      return res.status(404).json({ 
        success: false,
        message: "Food item not found" 
      });
    }

    res.json({
      success: true,
      data: foodItem
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

exports.getFoodItemsByCategory = async (req, res) => {
  try {
    const category = req.params.category;
    const filteredItems = await FoodItem.find({
      category: { $regex: new RegExp(`^${category}$`, "i") }
    });

    res.json({
      success: true,
      count: filteredItems.length,
      data: filteredItems
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

exports.updateFoodItem = async (req, res) => {
  try {
    const { name, description, price, category, image } = req.body;
    const foodItem = await FoodItem.findById(req.params.id);

    if (!foodItem) {
      return res.status(404).json({ 
        success: false,
        message: "Food item not found" 
      });
    }

    foodItem.name = name || foodItem.name;
    foodItem.description = description !== undefined ? description : foodItem.description;
    foodItem.price = price !== undefined ? Number(price) : foodItem.price;
    foodItem.category = category || foodItem.category;
    // If image looks like a webpage, try extracting og:image
    if (image && typeof image === 'string' && image.startsWith('http') && !image.match(/\.(jpg|jpeg|png|gif|svg|webp)(\?.*)?$/i)) {
      const og = await extractOgImage(image);
      foodItem.image = og || image || foodItem.image;
    } else {
      foodItem.image = image || foodItem.image;
    }
    await foodItem.save();

    res.json({
      success: true,
      message: "Food item updated successfully",
      data: foodItem
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

exports.deleteFoodItem = async (req, res) => {
  try {
    const deletedItem = await FoodItem.findByIdAndDelete(req.params.id);

    if (!deletedItem) {
      return res.status(404).json({ 
        success: false,
        message: "Food item not found" 
      });
    }

    res.json({
      success: true,
      message: "Food item deleted successfully",
      data: deletedItem
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};
