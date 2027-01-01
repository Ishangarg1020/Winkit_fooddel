const mongoose = require('mongoose');
const connectDb = require('../src/config/db');
const FoodItem = require('../src/models/fooditem.model');
const { extractOgImage } = require('../src/utils/og.util');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/foodfood';

(async () => {
  try {
    await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    console.log('Connected to MongoDB');

    const item = await FoodItem.findOne({ name: /aglio/i });
    if (!item) {
      console.log('Aglio item not found');
      process.exit(0);
    }

    console.log('Found item:', item.name, 'current image:', item.image);
    if (item.image && item.image.startsWith('http') && !item.image.match(/\.(jpg|jpeg|png|gif|svg|webp)(\?.*)?$/i)) {
      const og = await extractOgImage(item.image);
      if (og) {
        item.image = og;
        await item.save();
        console.log('Updated image to:', og);
      } else {
        console.log('Could not extract OG image');
      }
    } else {
      console.log('Item image does not need extraction');
    }

    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
})();
