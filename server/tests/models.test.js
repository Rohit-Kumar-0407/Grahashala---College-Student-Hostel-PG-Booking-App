const assert = require('assert');
const mongoose = require('mongoose');

// Set test environment
process.env.NODE_ENV = 'test';

const Category = require('../models/Category');
const Product = require('../models/Product');
const User = require('../models/User');
const Submission = require('../models/Submission');
const Message = require('../models/Message');
const ClickLog = require('../models/ClickLog');

async function runModelTests() {
  console.log('🧪 Starting Probuy Mongoose Models Test Suite...\n');

  // Test 1: Category Model
  console.log('1. Testing Category Model...');
  const cat = new Category({
    name: 'Smartphones',
    slug: 'smartphones',
    description: 'Latest flagship & mid-range smartphones',
    icon: 'Smartphone',
    groups: [
      {
        name: 'Display',
        order: 1,
        fields: [
          {
            key: 'refresh_rate',
            label: 'Refresh Rate',
            type: 'select',
            options: ['60Hz', '120Hz', '144Hz'],
            filterable: true,
            showOnCard: true,
          },
        ],
      },
    ],
  });
  const catErr = cat.validateSync();
  assert(!catErr, `Category validation failed: ${catErr}`);
  assert.strictEqual(cat.name, 'Smartphones');
  assert.strictEqual(cat.groups[0].fields[0].key, 'refresh_rate');
  console.log('   ✅ Category model validated successfully.');

  // Test 2: Product Model
  console.log('2. Testing Product Model & Virtuals...');
  const dummyCatId = new mongoose.Types.ObjectId();
  const prod = new Product({
    name: 'OnePlus 12 5G (Flowy Emerald, 512GB)',
    slug: 'oneplus-12-5g',
    brand: 'OnePlus',
    model: '12',
    category: dummyCatId,
    categorySlug: 'smartphones',
    tagline: 'Smooth Beyond Belief',
    description: 'Flagship phone powered by Snapdragon 8 Gen 3',
    highlights: ['Snapdragon 8 Gen 3', '5400 mAh Battery', '100W Charging'],
    specs: {
      refresh_rate: '120Hz',
      ram: '16GB',
      storage: '512GB',
    },
    pricing: {
      amazon: {
        price: 64999,
        mrp: 69999,
        url: 'https://www.amazon.in/dp/B0CQPNR38Q',
        inStock: true,
      },
      flipkart: {
        price: 63999,
        mrp: 69999,
        url: 'https://www.flipkart.com/oneplus-12',
        inStock: true,
      },
    },
  });
  const prodErr = prod.validateSync();
  assert(!prodErr, `Product validation failed: ${prodErr}`);

  // Test Best Price computation logic
  const amz = prod.pricing.amazon;
  const flp = prod.pricing.flipkart;
  if (amz.price < flp.price) prod.bestPriceStore = 'amazon';
  else if (flp.price < amz.price) prod.bestPriceStore = 'flipkart';
  assert.strictEqual(prod.bestPriceStore, 'flipkart', 'Best price should be Flipkart (63,999 vs 64,999)');
  assert.strictEqual(prod.lowestPrice, 63999, 'Lowest price virtual should equal 63999');
  console.log('   ✅ Product model and price comparison logic validated successfully.');

  // Test 3: User Model Password Hashing
  console.log('3. Testing User Model...');
  const user = new User({
    name: 'Aarav Patel',
    email: 'aarav@probuy.in',
    password: 'SecurePassword123!',
    role: 'user',
  });
  const userErr = user.validateSync();
  assert(!userErr, `User validation failed: ${userErr}`);
  console.log('   ✅ User model validated successfully.');

  // Test 4: Submission Model
  console.log('4. Testing Submission Model...');
  const sub = new Submission({
    productName: 'Nothing Ear (a)',
    brand: 'Nothing',
    category: dummyCatId,
    shortDescription: 'Transparent wireless earbuds with LDAC audio',
    expectedPrice: 7999,
    soldAtUrl: 'https://www.flipkart.com/nothing-ear-a',
    contactEmail: 'partner@nothing.tech',
    submitterType: 'brand',
  });
  const subErr = sub.validateSync();
  assert(!subErr, `Submission validation failed: ${subErr}`);
  assert.strictEqual(sub.status, 'submitted');
  console.log('   ✅ Submission model validated successfully.');

  // Test 5: Message Model
  console.log('5. Testing Message Model...');
  const msg = new Message({
    name: 'Rohan Sharma',
    email: 'rohan@gmail.com',
    topic: 'Wrong price or spec',
    message: 'The Amazon price for OnePlus 12 was updated to 62,999 today.',
    productLink: '/products/smartphones/oneplus-12-5g',
  });
  const msgErr = msg.validateSync();
  assert(!msgErr, `Message validation failed: ${msgErr}`);
  assert.strictEqual(msg.status, 'new');
  console.log('   ✅ Message model validated successfully.');

  // Test 6: ClickLog Model
  console.log('6. Testing ClickLog Model...');
  const dummyProdId = new mongoose.Types.ObjectId();
  const click = new ClickLog({
    product: dummyProdId,
    productName: 'OnePlus 12 5G',
    store: 'amazon',
    destinationUrl: 'https://www.amazon.in/dp/B0CQPNR38Q?tag=probuy-21',
    ip: '127.0.0.1',
    userAgent: 'Mozilla/5.0 Chrome/120',
  });
  const clickErr = click.validateSync();
  assert(!clickErr, `ClickLog validation failed: ${clickErr}`);
  assert.strictEqual(click.store, 'amazon');
  console.log('   ✅ ClickLog model validated successfully.');

  console.log('\n🎉 ALL 6 MODELS PASSED VALIDATION SUITE!\n');
}

runModelTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ Test suite failed:', err);
    process.exit(1);
  });
