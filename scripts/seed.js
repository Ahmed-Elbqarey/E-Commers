/**
 * Seeds the store catalogue and the admin account.
 *
 * Usage:
 *   MONGO_URI="mongodb+srv://..." ADMIN_PHONE=01xxxxxxxxx ADMIN_PASSWORD=... node scripts/seed.js
 *
 * Safe to re-run: products are upserted by name, the admin is only created when missing.
 */
const dotenv = require('dotenv');
dotenv.config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Product = require('../models/Product');
const User = require('../models/User');

const products = [
  {
    name: 'Wireless Headphones',
    description: 'Over-ear Bluetooth headphones with active noise cancelling and 30 hours of playback.',
    price: 89,
    image: '/demo/headphones.svg',
    category: 'Electronics',
    stock: 12
  },
  {
    name: 'Smart Watch',
    description: 'Fitness tracking, heart-rate monitoring and notifications on a 1.8-inch AMOLED display.',
    price: 129,
    image: '/demo/smartwatch.svg',
    category: 'Electronics',
    stock: 7
  },
  {
    name: 'Leather Backpack',
    description: 'Full-grain leather daypack with a padded 15-inch laptop sleeve.',
    price: 75,
    image: '/demo/backpack.svg',
    category: 'Fashion',
    stock: 18
  },
  {
    name: 'Running Sneakers',
    description: 'Lightweight mesh running shoes with a cushioned sole for daily training.',
    price: 65,
    image: '/demo/sneakers.svg',
    category: 'Fashion',
    stock: 25
  },
  {
    name: 'Coffee Maker',
    description: '12-cup drip coffee maker with a timer and a reusable filter.',
    price: 49,
    image: '/demo/coffee.svg',
    category: 'Home',
    stock: 9
  },
  {
    name: 'Desk Lamp',
    description: 'Adjustable LED desk lamp with three colour temperatures and a USB charging port.',
    price: 35,
    image: '/demo/lamp.svg',
    category: 'Home',
    stock: 30
  },
  {
    name: 'Bluetooth Speaker',
    description: 'Portable waterproof speaker with 12 hours of battery and a built-in microphone.',
    price: 55,
    image: '/demo/speaker.svg',
    category: 'Electronics',
    stock: 14
  },
  {
    name: 'Sunglasses',
    description: 'Polarised UV400 sunglasses with a lightweight acetate frame.',
    price: 40,
    image: '/demo/sunglasses.svg',
    category: 'Fashion',
    stock: 21
  }
];

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI is required');

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });

  for (const product of products) {
    await Product.updateOne({ name: product.name }, { $set: product }, { upsert: true });
  }
  const productCount = await Product.countDocuments();

  const phone = process.env.ADMIN_PHONE || '01000000000';
  const password = process.env.ADMIN_PASSWORD;
  let admin = await User.findOne({ phone });

  if (!admin) {
    if (!password) throw new Error('ADMIN_PASSWORD is required to create the admin account');
    admin = new User({
      name: 'Store Admin',
      phone,
      password: await bcrypt.hash(password, 10),
      role: 'admin',
      isApproved: true
    });
    await admin.save();
    console.log(`Admin created: ${phone}`);
  } else {
    console.log(`Admin already exists: ${phone}`);
  }

  console.log(`Products in catalogue: ${productCount}`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Seed failed:', err.message);
  try { await mongoose.disconnect(); } catch (e) { /* ignore */ }
  process.exit(1);
});
