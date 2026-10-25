const { getDBMode } = require('../config/db');
const memoryStore = require('../config/memoryStore');
const Product = require('../models/Product');
const ClickLog = require('../models/ClickLog');

// @desc    Log affiliate click and redirect to marketplace
// @route   GET /api/affiliate/redirect/:productId/:store
// @access  Public
exports.redirectAffiliate = async (req, res, next) => {
  try {
    const { productId, store } = req.params;
    const isMemory = getDBMode() === 'memory';

    if (!['amazon', 'flipkart'].includes(store.toLowerCase())) {
      return res.status(400).json({ success: false, message: 'Invalid store parameter. Must be amazon or flipkart.' });
    }

    const storeKey = store.toLowerCase();

    // 1. Fetch Product
    let product;
    if (isMemory) {
      product = await memoryStore.products.findById(productId);
    } else {
      product = await Product.findById(productId);
    }

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // 2. Resolve destination URL
    const destinationUrl = product.pricing?.[storeKey]?.url || `https://www.${storeKey}.in/search?q=${encodeURIComponent(product.name)}`;

    // 3. Increment Click Counters
    const update = {
      $inc: {
        [`clicks.${storeKey}`]: 1,
        'clicks.total': 1,
      },
    };

    if (isMemory) {
      await memoryStore.products.findByIdAndUpdate(productId, update);
    } else {
      await Product.findByIdAndUpdate(productId, update);
    }

    // 4. Record ClickLog
    const clickData = {
      product: product._id,
      productName: product.name,
      store: storeKey,
      destinationUrl,
      ip: req.ip || req.headers['x-forwarded-for'] || '127.0.0.1',
      userAgent: req.headers['user-agent'] || 'unknown',
      referrer: req.headers['referer'] || req.headers['referrer'] || '',
      timestamp: new Date(),
    };

    if (isMemory) {
      await memoryStore.clickLogs.create(clickData);
    } else {
      await ClickLog.create(clickData);
    }

    // 5. Response / Redirect
    // If client specifically requests JSON (e.g. for client-side modal or fetch)
    if (req.query.format === 'json' || req.headers.accept?.includes('application/json')) {
      return res.json({
        success: true,
        store: storeKey,
        productName: product.name,
        redirectUrl: destinationUrl,
        rel: 'sponsored nofollow noopener',
      });
    }

    // Default: Set compliance headers and 302 redirect
    res.setHeader('Referrer-Policy', 'no-referrer-when-downgrade');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    return res.redirect(302, destinationUrl);
  } catch (err) {
    next(err);
  }
};

// @desc    Get affiliate analytics summary for Admin
// @route   GET /api/affiliate/stats
// @access  Private/Admin
exports.getAffiliateStats = async (req, res, next) => {
  try {
    const isMemory = getDBMode() === 'memory';
    let products;
    let clicks;

    if (isMemory) {
      products = await memoryStore.products.find({});
      clicks = await memoryStore.clickLogs.find({});
    } else {
      products = await Product.find({}).lean();
      clicks = await ClickLog.find({}).sort({ timestamp: -1 }).limit(100).lean();
    }

    let amazonClicks = 0;
    let flipkartClicks = 0;
    let totalClicks = 0;

    products.forEach((p) => {
      amazonClicks += p.clicks?.amazon || 0;
      flipkartClicks += p.clicks?.flipkart || 0;
      totalClicks += p.clicks?.total || 0;
    });

    const topProducts = [...products]
      .sort((a, b) => (b.clicks?.total || 0) - (a.clicks?.total || 0))
      .slice(0, 5)
      .map((p) => ({
        id: p._id,
        name: p.name,
        brand: p.brand,
        categorySlug: p.categorySlug,
        clicks: p.clicks || { amazon: 0, flipkart: 0, total: 0 },
      }));

    res.json({
      success: true,
      stats: {
        totalClicks,
        amazonClicks,
        flipkartClicks,
        topProducts,
        recentClickLogs: clicks.slice(0, 10),
      },
    });
  } catch (err) {
    next(err);
  }
};
