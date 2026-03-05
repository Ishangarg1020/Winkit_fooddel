const { readFoodItems, writeFoodItems } = require("../utils/file.util");
const crypto = require("crypto");

// CREATE - Add new food item
exports.createFoodItem = (req, res) => {
  try {
    const foodItems = readFoodItems();
    const { name, description, price, category, image } = req.body;

    // Validation
    if (!name || !price || !category) {
      return res.status(400).json({ 
        success: false,
        message: "Name, price, and category are required" 
      });
    }

    // Create new food item with UUID
    const newFoodItem = {
      id: crypto.randomUUID(),
      name,
      description: description || "",
      price: Number(price),
      category,
      image: image || "default.png"
    };

    foodItems.push(newFoodItem);
    writeFoodItems(foodItems);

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

// READ - Get all food items
exports.getAllFoodItems = (req, res) => {
  try {
    const foodItems = readFoodItems();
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

// READ - Get food item by ID
exports.getFoodItemById = (req, res) => {
  try {
    const foodItems = readFoodItems();
    const foodItem = foodItems.find(item => item.id === req.params.id);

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

// READ - Get food items by category
exports.getFoodItemsByCategory = (req, res) => {
  try {
    const foodItems = readFoodItems();
    const category = req.params.category;

    const filteredItems = foodItems.filter(
      item => item.category.toLowerCase() === category.toLowerCase()
    );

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

// UPDATE - Update food item by ID
exports.updateFoodItem = (req, res) => {
  try {
    const foodItems = readFoodItems();
    const { name, description, price, category, image } = req.body;

    const index = foodItems.findIndex(item => item.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({ 
        success: false,
        message: "Food item not found" 
      });
    }

    // Update food item (keep existing values if not provided)
    foodItems[index] = {
      id: foodItems[index].id,
      name: name || foodItems[index].name,
      description: description !== undefined ? description : foodItems[index].description,
      price: price !== undefined ? Number(price) : foodItems[index].price,
      category: category || foodItems[index].category,
      image: image || foodItems[index].image
    };

    writeFoodItems(foodItems);

    res.json({
      success: true,
      message: "Food item updated successfully",
      data: foodItems[index]
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message
    });
  }
};

// DELETE - Delete food item by ID
exports.deleteFoodItem = (req, res) => {
  try {
    const foodItems = readFoodItems();
    const index = foodItems.findIndex(item => item.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({ 
        success: false,
        message: "Food item not found" 
      });
    }

    const deletedItem = foodItems.splice(index, 1)[0];
    writeFoodItems(foodItems);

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
