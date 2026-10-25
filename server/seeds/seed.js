const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const { connectDB, getDBMode } = require('../config/db');
const memoryStore = require('../config/memoryStore');
const Category = require('../models/Category');
const Product = require('../models/Product');
const User = require('../models/User');

const categoryData = require('./categoryData');
const productData = require('./productData');

dotenv.config({ path: path.join(__dirname, '../.env') });

async function seed() {
  console.log('🌱 Starting Probuy Database Seeder...');
  await connectDB();
  const mode = getDBMode();
  console.log(`📡 Seeding in mode: [${mode.toUpperCase()}]`);

  // Clear existing collections in memoryStore
  memoryStore.reset();

  const preparedCategories = [];
  const categoryMap = {};

  // 1. Process Categories
  for (let i = 0; i < categoryData.length; i++) {
    const cat = { ...categoryData[i] };
    const fakeId = new mongoose.Types.ObjectId().toString();
    cat._id = fakeId;
    cat.productCount = productData.filter((p) => p.categorySlug === cat.slug).length;
    preparedCategories.push(cat);
    categoryMap[cat.slug] = fakeId;
  }

  // 2. Process Products
  const preparedProducts = productData.map((p) => {
    const prod = { ...p };
    prod._id = new mongoose.Types.ObjectId().toString();
    prod.category = categoryMap[prod.categorySlug];

    // Compute best price
    const amz = prod.pricing?.amazon;
    const flp = prod.pricing?.flipkart;
    const amzValid = amz?.inStock && amz?.price > 0;
    const flpValid = flp?.inStock && flp?.price > 0;

    if (amzValid && flpValid) {
      if (amz.price < flp.price) prod.bestPriceStore = 'amazon';
      else if (flp.price < amz.price) prod.bestPriceStore = 'flipkart';
      else prod.bestPriceStore = 'tied';
    } else if (amzValid) {
      prod.bestPriceStore = 'amazon';
    } else if (flpValid) {
      prod.bestPriceStore = 'flipkart';
    } else {
      prod.bestPriceStore = 'unavailable';
    }

    // Compute lowestPrice virtual
    const prices = [];
    if (amzValid) prices.push(amz.price);
    if (flpValid) prices.push(flp.price);
    prod.lowestPrice = prices.length > 0 ? Math.min(...prices) : 0;

    return prod;
  });

  // 3. Process Users
  const bcrypt = require('bcryptjs');
  const adminSalt = await bcrypt.genSalt(10);
  const adminPasswordHash = await bcrypt.hash('Admin@12345', adminSalt);
  const userPasswordHash = await bcrypt.hash('User@12345', adminSalt);

  const preparedUsers = [
    {
      _id: new mongoose.Types.ObjectId().toString(),
      name: 'Probuy Admin',
      email: 'admin@probuy.in',
      password: adminPasswordHash,
      role: 'admin',
      isVerified: true,
      wishlist: [],
    },
    {
      _id: new mongoose.Types.ObjectId().toString(),
      name: 'Rohan Sharma',
      email: 'user@probuy.in',
      password: userPasswordHash,
      role: 'user',
      isVerified: true,
      wishlist: [preparedProducts[0]._id],
    },
  ];

  // Save to MemoryStore
  await memoryStore.categories.insertMany(preparedCategories);
  await memoryStore.products.insertMany(preparedProducts);
  await memoryStore.users.insertMany(preparedUsers);

  // Write static seedData.json cache for instant server boot hydration
  const seedExport = {
    categories: preparedCategories,
    products: preparedProducts,
    users: preparedUsers,
    seededAt: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(__dirname, 'seedData.json'), JSON.stringify(seedExport, null, 2), 'utf-8');
  console.log(`💾 Saved seed cache to server/seeds/seedData.json`);

  // If real MongoDB is connected, also populate MongoDB collections
  if (mode === 'mongodb') {
    try {
      await Category.deleteMany({});
      await Product.deleteMany({});
      await User.deleteMany({});

      await Category.insertMany(preparedCategories);
      await Product.insertMany(preparedProducts);
      await User.insertMany(preparedUsers);
      console.log(`🎉 Successfully synced seed data to MongoDB collections!`);
    } catch (e) {
      console.warn('⚠️ Could not sync to MongoDB daemon:', e.message);
    }
  }

  console.log(`✅ Seed Completed:`);
  console.log(`   - ${preparedCategories.length} Categories loaded`);
  console.log(`   - ${preparedProducts.length} Curated Products loaded`);
  console.log(`   - ${preparedUsers.length} Initial Accounts created`);
  console.log(`   - Default Admin: admin@probuy.in / Admin@12345`);
  console.log(`   - Default User:  user@probuy.in  / User@12345\n`);
}

if (require.main === module) {
  seed()
    .then(() => {
      console.log('🏁 Seeding finished successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('❌ Seeding failed:', err);
      process.exit(1);
    });
}

module.exports = seed;
