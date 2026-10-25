const assert = require('assert');
const http = require('http');

// Set test environment
process.env.NODE_ENV = 'test';
process.env.PORT = '5001';

const app = require('../server');

function makeRequest(server, path, headers = {}) {
  return new Promise((resolve, reject) => {
    const port = server.address().port;
    const options = {
      hostname: '127.0.0.1',
      port,
      path,
      method: 'GET',
      headers: {
        Accept: 'application/json',
        ...headers,
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        let json;
        try {
          json = JSON.parse(data);
        } catch (e) {
          json = data;
        }
        resolve({ status: res.statusCode, headers: res.headers, body: json });
      });
    });

    req.on('error', reject);
    req.end();
  });
}

async function runApiTests() {
  console.log('🧪 Starting Probuy REST API Integration Test Suite...\n');

  const { connectDB } = require('../config/db');
  await connectDB();

  // Start server on an ephemeral port
  const server = http.createServer(app);
  await new Promise((res) => server.listen(0, '127.0.0.1', res));
  const port = server.address().port;
  console.log(`📡 Test server listening on 127.0.0.1:${port}`);

  try {
    // Test 1: Health check
    console.log('1. Testing GET /api/health...');
    const health = await makeRequest(server, '/api/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.body.status, 'ok');
    console.log('   ✅ Health endpoint working.');

    // Test 2: Categories list
    console.log('2. Testing GET /api/categories...');
    const categoriesRes = await makeRequest(server, '/api/categories');
    assert.strictEqual(categoriesRes.status, 200);
    assert(Array.isArray(categoriesRes.body.data), 'Categories data must be an array');
    assert(categoriesRes.body.data.length >= 4, `Expected at least 4 categories, got ${categoriesRes.body.data.length}`);
    const slugList = categoriesRes.body.data.map((c) => c.slug);
    assert(slugList.includes('smartphones'), 'Must include smartphones');
    assert(slugList.includes('laptops'), 'Must include laptops');
    console.log(`   ✅ Fetched ${categoriesRes.body.data.length} categories.`);

    // Test 3: Category slug lookup & spec schema
    console.log('3. Testing GET /api/categories/smartphones (Dynamic Spec Schema)...');
    const smartphoneCat = await makeRequest(server, '/api/categories/smartphones');
    assert.strictEqual(smartphoneCat.status, 200);
    assert(smartphoneCat.body.data.groups.length > 0, 'Smartphones must have spec groups');
    const groupNames = smartphoneCat.body.data.groups.map((g) => g.name);
    assert(groupNames.includes('Display'), 'Must include Display group');
    assert(groupNames.includes('Performance'), 'Must include Performance group');
    console.log('   ✅ Category spec schema contains groups:', groupNames.join(', '));

    // Test 4: Products list
    console.log('4. Testing GET /api/products...');
    const productsRes = await makeRequest(server, '/api/products');
    assert.strictEqual(productsRes.status, 200);
    assert(productsRes.body.data.length > 0, 'Products list must not be empty');
    const sampleProduct = productsRes.body.data[0];
    console.log(`   ✅ Total products returned: ${productsRes.body.total}`);

    // Test 5: Category filtering
    console.log('5. Testing GET /api/products?category=laptops...');
    const laptopsRes = await makeRequest(server, '/api/products?category=laptops');
    assert.strictEqual(laptopsRes.status, 200);
    assert(laptopsRes.body.data.length > 0, 'Should find laptops');
    for (const p of laptopsRes.body.data) {
      assert.strictEqual(p.categorySlug, 'laptops', 'All products must belong to laptops category');
    }
    console.log(`   ✅ Category filter returned ${laptopsRes.body.data.length} laptops.`);

    // Test 6: Dynamic spec filtering (e.g. 16GB RAM)
    console.log('6. Testing GET /api/products?spec_ram=16GB...');
    const ramRes = await makeRequest(server, '/api/products?spec_ram=16GB');
    assert.strictEqual(ramRes.status, 200);
    assert(ramRes.body.data.length > 0, 'Should find products with 16GB RAM');
    for (const p of ramRes.body.data) {
      assert.strictEqual(p.specs?.ram, '16GB', 'Product must have 16GB RAM spec');
    }
    console.log(`   ✅ Dynamic spec filter matched ${ramRes.body.data.length} products.`);

    // Test 7: Autocomplete search
    console.log('7. Testing GET /api/products/search/autocomplete?q=oneplus...');
    const autoRes = await makeRequest(server, '/api/products/search/autocomplete?q=oneplus');
    assert.strictEqual(autoRes.status, 200);
    assert(autoRes.body.data.length > 0, 'Should return autocomplete suggestions for oneplus');
    assert(autoRes.body.data[0].name.toLowerCase().includes('oneplus'), 'Match should contain OnePlus');
    console.log(`   ✅ Autocomplete returned: "${autoRes.body.data[0].name}"`);

    // Test 8: Product detail by slug
    console.log('8. Testing GET /api/products/slug/smartphones/oneplus-12-5g-emerald...');
    const detailRes = await makeRequest(server, '/api/products/slug/smartphones/oneplus-12-5g-emerald');
    assert.strictEqual(detailRes.status, 200);
    assert.strictEqual(detailRes.body.data.slug, 'oneplus-12-5g-emerald');
    assert(detailRes.body.data.pricing?.amazon?.price > 0, 'Must have Amazon price');
    assert(detailRes.body.data.pricing?.flipkart?.price > 0, 'Must have Flipkart price');
    assert(Array.isArray(detailRes.body.similar), 'Similar products must be returned');
    console.log('   ✅ Product detail loaded with Amazon & Flipkart dual pricing.');

    // Test 9: Affiliate Redirect & Click Logging
    console.log('9. Testing GET /api/affiliate/redirect/:id/amazon?format=json...');
    const prodId = sampleProduct._id;
    const redirectRes = await makeRequest(server, `/api/affiliate/redirect/${prodId}/amazon?format=json`);
    assert.strictEqual(redirectRes.status, 200);
    assert.strictEqual(redirectRes.body.success, true);
    assert.strictEqual(redirectRes.body.store, 'amazon');
    assert(redirectRes.body.redirectUrl.includes('amazon.in'), 'Redirect URL must target amazon.in');
    assert.strictEqual(redirectRes.body.rel, 'sponsored nofollow noopener');
    console.log('   ✅ Affiliate redirect logged and returned destination with compliance rel.');

    // Test 10: Affiliate Stats
    console.log('10. Testing GET /api/affiliate/stats...');
    const statsRes = await makeRequest(server, '/api/affiliate/stats');
    assert.strictEqual(statsRes.status, 200);
    assert(statsRes.body.stats.totalClicks >= 1, 'Total clicks must be at least 1 after redirect test');
    assert(statsRes.body.stats.amazonClicks >= 1, 'Amazon clicks must be at least 1');
    console.log(`   ✅ Affiliate stats verified. Total clicks recorded: ${statsRes.body.stats.totalClicks}`);

    console.log('\n🎉 ALL 10 REST API ENDPOINT TESTS PASSED SUCCESSFULLY!\n');
  } finally {
    server.close();
  }
}

runApiTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ API Integration Tests failed:', err);
    process.exit(1);
  });
