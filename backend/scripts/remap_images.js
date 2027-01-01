const mongoose = require('mongoose');
const FoodItem = require('../src/models/fooditem.model');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/foodfood';

function pickImageForName(name) {
  const n = name.toLowerCase();
  if (n.includes('salad')) return '/images/food_2.png';
  if (n.includes('veg') || n.includes('vegetable')) return '/images/food_2.png';
  if (n.includes('caesar')) return '/images/food_3.png';
  if (n.includes('chicken') && n.includes('salad')) return '/images/food_4.png';
  if (n.includes('butter chicken')) return '/images/food_5.png';
  if (n.includes('biryani')) return '/images/food_16.png';
  if (n.includes('tikka')) return '/images/food_7.png';
  if (n.includes('tandoori')) return '/images/food_8.png';
  if (n.includes('margherita') || n.includes('pizza')) return '/images/food_9.png';
  if (n.includes('pepperoni')) return '/images/food_9.png';
  if (n.includes('brownie')) return '/images/food_11.png';
  if (n.includes('cheesecake')) return '/images/food_12.png';
  if (n.includes('ice cream')) return '/images/food_13.png';
  if (n.includes('coca') || n.includes('cola')) return '/images/food_14.png';
  if (n.includes('orange') || n.includes('juice')) return '/images/food_15.png';
  if (n.includes('aglio') || n.includes('olio') || n.includes('pasta')) return '/images/food_5.png';
  // default placeholder
  return '/images/placeholder.jpg';
}

(async () => {
  try {
    await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    console.log('Connected to MongoDB');

    const items = await FoodItem.find();
    let updated = 0;
    for (const item of items) {
      const desired = pickImageForName(item.name || '');
      if (!item.image || item.image !== desired) {
        item.image = desired;
        await item.save();
        updated++;
        console.log('Updated', item.name, '->', desired);
      }
    }

    console.log('Done. Updated', updated, 'items.');
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
})();
