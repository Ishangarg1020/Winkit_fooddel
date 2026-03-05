const fs = require("fs");
const path = require("path");

const foodItemsPath = path.join(__dirname, "../../fooditems.json");
const usersPath = path.join(__dirname, "../../users.json");

// Read food items
const readFoodItems = () => {
  try {
    const data = fs.readFileSync(foodItemsPath, "utf-8");
    return JSON.parse(data);
  } catch (error) {
    console.error("Error reading food items:", error);
    return [];
  }
};

// Write food items
const writeFoodItems = (data) => {
  try {
    fs.writeFileSync(foodItemsPath, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error("Error writing food items:", error);
  }
};

// Read users
const readUsers = () => {
  try {
    const data = fs.readFileSync(usersPath, "utf-8");
    return JSON.parse(data);
  } catch (error) {
    console.error("Error reading users:", error);
    return [];
  }
};

// Write users
const writeUsers = (data) => {
  try {
    fs.writeFileSync(usersPath, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error("Error writing users:", error);
  }
};

module.exports = {
  readFoodItems,
  writeFoodItems,
  readUsers,
  writeUsers
};
