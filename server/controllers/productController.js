const { getDBMode } = require('../config/db');
const memoryStore = require('../config/memoryStore');
const Product = require('../models/Product');
const Category = require('../models/Category');

// Helper to calculate lowest price for sorting
const getLowestPrice = (p) => {
  if (p.lowestPrice !== undefined) return p.lowestPrice;
  const prices = [];
  if (p.pricing?.amazon?.inStock && p.pricing.amazon.price > 0) prices.push(p.pricing.amazon.price);
  if (p.pricing?.flipkart?.inStock && p.pricing.flipkart.price > 0) prices.push(p.pricing.flipkart.price);
  return prices.length > 0 ? Math.min(...prices) : 0;
};

// @desc    Get products with search, dynamic specs filter, sorting, and pagination
// @route   GET /api/products
// @access  Public
exports.getProducts = async (req, res, next) => {
  try {
    const isMemory = getDBMode() === 'memory';
    const {
      q,
      category,
      brand,
      minPrice,
      maxPrice,
      store,
      sort = 'relevance',
      page = 1,
      limit = 12,
    } = req.query;

    let items;
    if (isMemory) {
      items = await memoryStore.products.find({ status: 'published' });
    } else {
      items = await Product.find({ status: 'published' }).lean();
    }

    // 1. Text Search Filter (name, brand, model, tagline)
    if (q && q.trim()) {
      const searchTerms = q.trim().toLowerCase().split(/\s+/);
      items = items.filter((p) => {
        const text = `${p.name} ${p.brand} ${p.model || ''} ${p.tagline || ''}`.toLowerCase();
        return searchTerms.every((term) => text.includes(term));
      });
    }

    // 2. Category Filter
    if (category && category !== 'all') {
      const cats = category.split(',').map((c) => c.trim().toLowerCase());
      items = items.filter((p) => cats.includes(p.categorySlug?.toLowerCase()));
    }

    // 3. Brand Filter
    if (brand && brand !== 'all') {
      const brands = brand.split(',').map((b) => b.trim().toLowerCase());
      items = items.filter((p) => brands.includes(p.brand?.toLowerCase()));
    }

    // 4. Store Availability Filter
    if (store === 'amazon') {
      items = items.filter((p) => p.pricing?.amazon?.inStock && p.pricing.amazon.price > 0);
    } else if (store === 'flipkart') {
      items = items.filter((p) => p.pricing?.flipkart?.inStock && p.pricing.flipkart.price > 0);
    }

    // 5. Price Range Filter
    if (minPrice !== undefined || maxPrice !== undefined) {
      const min = minPrice ? Number(minPrice) : 0;
      const max = maxPrice ? Number(maxPrice) : Infinity;
      items = items.filter((p) => {
        const price = getLowestPrice(p);
        return price >= min && price <= max;
      });
    }

    // 6. Dynamic Spec Filters (e.g. spec_ram=16GB or spec_panel_type=OLED)
    for (const [key, val] of Object.entries(req.query)) {
      if (key.startsWith('spec_') && val) {
        const specKey = key.replace('spec_', '');
        const expectedValues = val.split(',').map((v) => v.trim().toLowerCase());
        items = items.filter((p) => {
          const specVal = p.specs?.[specKey]?.toString()?.toLowerCase();
          return specVal && expectedValues.includes(specVal);
        });
      }
    }

    // 7. Sorting
    if (sort === 'price-asc') {
      items.sort((a, b) => getLowestPrice(a) - getLowestPrice(b));
    } else if (sort === 'price-desc') {
      items.sort((a, b) => getLowestPrice(b) - getLowestPrice(a));
    } else if (sort === 'newest') {
      items.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    } else if (sort === 'popular') {
      items.sort((a, b) => (b.clicks?.total || 0) - (a.clicks?.total || 0));
    }

    // 8. Pagination
    const total = items.length;
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.max(1, parseInt(limit, 10));
    const totalPages = Math.ceil(total / limitNum);
    const startIndex = (pageNum - 1) * limitNum;
    const paginatedItems = items.slice(startIndex, startIndex + limitNum);

    res.json({
      success: true,
      count: paginatedItems.length,
      total,
      page: pageNum,
      totalPages,
      data: paginatedItems,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single product by category and slug with similar products
// @route   GET /api/products/slug/:category/:slug
// @access  Public
exports.getProductBySlug = async (req, res, next) => {
  try {
    const { category, slug } = req.params;
    const isMemory = getDBMode() === 'memory';

    let product;
    if (isMemory) {
      product = await memoryStore.products.findOne({ slug });
    } else {
      product = await Product.findOne({ slug }).populate('category').lean();
    }

    if (!product) {
      return res.status(404).json({ success: false, message: `Product '${slug}' not found` });
    }

    // Get 4 similar products in same category
    let similar = [];
    if (isMemory) {
      const allInCat = await memoryStore.products.find({
        categorySlug: product.categorySlug,
        status: 'published',
      });
      similar = allInCat.filter((p) => p.slug !== product.slug).slice(0, 4);
    } else {
      similar = await Product.find({
        categorySlug: product.categorySlug,
        status: 'published',
        _id: { $ne: product._id },
      })
        .limit(4)
        .lean();
    }

    res.json({
      success: true,
      data: product,
      similar,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get featured products for homepage
// @route   GET /api/products/featured
// @access  Public
exports.getFeaturedProducts = async (req, res, next) => {
  try {
    const isMemory = getDBMode() === 'memory';
    let featured;

    if (isMemory) {
      featured = await memoryStore.products.find({ featured: true, status: 'published' });
    } else {
      featured = await Product.find({ featured: true, status: 'published' }).limit(8).lean();
    }

    res.json({
      success: true,
      count: featured.length,
      data: featured,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Autocomplete search query
// @route   GET /api/products/search/autocomplete
// @access  Public
exports.getAutocomplete = async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q || !q.trim()) {
      return res.json({ success: true, data: [] });
    }

    const term = q.trim().toLowerCase();
    const isMemory = getDBMode() === 'memory';

    let items;
    if (isMemory) {
      items = await memoryStore.products.find({ status: 'published' });
    } else {
      items = await Product.find({ status: 'published' }).lean();
    }

    const matches = items
      .filter((p) => `${p.name} ${p.brand} ${p.model || ''}`.toLowerCase().includes(term))
      .slice(0, 6)
      .map((p) => ({
        id: p._id,
        name: p.name,
        brand: p.brand,
        categorySlug: p.categorySlug,
        slug: p.slug,
        poster: p.media?.poster || p.media?.gallery?.[0] || '',
        price: getLowestPrice(p),
      }));

    res.json({
      success: true,
      count: matches.length,
      data: matches,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create new product (Admin)
// @route   POST /api/products
// @access  Private/Admin
exports.createProduct = async (req, res, next) => {
  try {
    const isMemory = getDBMode() === 'memory';
    let newProduct;

    if (isMemory) {
      newProduct = await memoryStore.products.create(req.body);
    } else {
      newProduct = await Product.create(req.body);
    }

    res.status(201).json({ success: true, data: newProduct });
  } catch (err) {
    next(err);
  }
};

// @desc    Update product (Admin)
// @route   PUT /api/products/:id
// @access  Private/Admin
exports.updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const isMemory = getDBMode() === 'memory';
    let updated;

    if (isMemory) {
      updated = await memoryStore.products.findByIdAndUpdate(id, req.body);
    } else {
      updated = await Product.findByIdAndUpdate(id, req.body, { new: true });
    }

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete product (Admin)
// @route   DELETE /api/products/:id
// @access  Private/Admin
exports.deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const isMemory = getDBMode() === 'memory';

    if (isMemory) {
      await memoryStore.products.deleteMany({ _id: id });
    } else {
      await Product.findByIdAndDelete(id);
    }

    res.json({ success: true, message: 'Product deleted' });
  } catch (err) {
    next(err);
  }
};
