const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/user.model");

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/foodfood";
const FALLBACK_MONGO_URI = "mongodb://127.0.0.1:27017/foodfood";
const foodItemsFilePath = path.join(__dirname, "../../fooditems.json");

const normalizeFoodItems = (payload) => {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (payload && Array.isArray(payload.foodItems)) {
    return payload.foodItems;
  }

  if (payload && Array.isArray(payload.fooditems)) {
    return payload.fooditems;
  }

  if (payload && Array.isArray(payload.items)) {
    return payload.items;
  }

  if (payload && Array.isArray(payload.data)) {
    return payload.data;
  }

  return [];
};

const seedFoodItemsFromJson = async () => {
  if (!fs.existsSync(foodItemsFilePath)) {
    console.warn(`Food items JSON not found at ${foodItemsFilePath}`);
    return;
  }

  let payload;
  try {
    payload = JSON.parse(fs.readFileSync(foodItemsFilePath, "utf8"));
  } catch (error) {
    console.warn(`Unable to parse food items JSON: ${error.message}`);
    return;
  }

  const foodItems = normalizeFoodItems(payload)
    .map((item) => {
      if (!item || typeof item !== "object") {
        return null;
      }

      const { _id, ...rest } = item;
      return rest;
    })
    .filter(Boolean);

  if (foodItems.length === 0) {
    console.log("No food items found in JSON seed file");
    return;
  }

  const collection = mongoose.connection.collection("fooditems");
  const existingCount = await collection.countDocuments();

  if (existingCount === 0) {
    await collection.insertMany(foodItems, { ordered: false });
    console.log(`Seeded ${foodItems.length} food items from JSON`);
    return;
  }

  const operations = foodItems.map((item) => {
    const filter = {};

    if (item.name) filter.name = item.name;
    if (item.category) filter.category = item.category;
    if (item.price !== undefined) filter.price = item.price;

    if (Object.keys(filter).length === 0) {
      return {
        insertOne: {
          document: item
        }
      };
    }

    return {
      updateOne: {
        filter,
        update: { $set: item },
        upsert: true
      }
    };
  });

  await collection.bulkWrite(operations, { ordered: false });
  console.log(`Synchronized ${foodItems.length} food items from JSON`);
};

const connectWithFallback = async () => {
  try {
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 5000
    });

    return { uri: MONGO_URI, usedFallback: false };
  } catch (error) {
    if (MONGO_URI === FALLBACK_MONGO_URI) {
      throw error;
    }

    console.warn(`Primary MongoDB connection failed: ${error.message}`);
    console.warn(`Falling back to local MongoDB at ${FALLBACK_MONGO_URI}`);

    await mongoose.connect(FALLBACK_MONGO_URI, {
      serverSelectionTimeoutMS: 5000
    });

    return { uri: FALLBACK_MONGO_URI, usedFallback: true };
  }
};

const connectDb = async () => {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  const { uri, usedFallback } = await connectWithFallback();

  console.log(`MongoDB connected (${usedFallback ? "fallback local" : "primary"})`);
  console.log(`MongoDB URI: ${uri.replace(/:\/\/.*@/, "://***@")}`);
  await seedFoodItemsFromJson();
  // Local demo accounts require explicitly supplied credentials.
  const ADMIN_EMAIL = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return;

  const seedAdminUser = async () => {
    try {
      const existingByEmail = await User.findOne({ email: ADMIN_EMAIL });
      if (existingByEmail) {
        existingByEmail.role = "admin";
        existingByEmail.authProvider = "local";
        existingByEmail.isActive = true;
        existingByEmail.password = await bcrypt.hash(ADMIN_PASSWORD, 10);
        await existingByEmail.save();
        console.log(`Updated user ${ADMIN_EMAIL} to role=admin`);
        return;
      }

      const hashed = await bcrypt.hash(ADMIN_PASSWORD, 10);
      await User.create({
        name: "Admin",
        email: ADMIN_EMAIL,
        password: hashed,
        role: "admin",
        authProvider: "local",
        isActive: true
      });

      console.log(`Created admin user: ${ADMIN_EMAIL}`);
    } catch (err) {
      console.warn("Could not seed admin user:", err.message);
    }
  };

  await seedAdminUser();
};

module.exports = connectDb;
