const { getDBMode } = require('../config/db');
const memoryStore = require('../config/memoryStore');
const Category = require('../models/Category');

// @desc    Get all categories with product counts
// @route   GET /api/categories
// @access  Public
exports.getCategories = async (req, res, next) => {
  try {
    const isMemory = getDBMode() === 'memory';
    let categories;

    if (isMemory) {
      categories = await memoryStore.categories.find({});
    } else {
      categories = await Category.find({}).lean();
    }

    res.json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single category with full spec schema by slug
// @route   GET /api/categories/:slug
// @access  Public
exports.getCategoryBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const isMemory = getDBMode() === 'memory';
    let category;

    if (isMemory) {
      category = await memoryStore.categories.findOne({ slug });
    } else {
      category = await Category.findOne({ slug }).lean();
    }

    if (!category) {
      return res.status(404).json({ success: false, message: `Category '${slug}' not found` });
    }

    res.json({
      success: true,
      data: category,
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create new category with spec schema (Admin)
// @route   POST /api/categories
// @access  Private/Admin
exports.createCategory = async (req, res, next) => {
  try {
    const isMemory = getDBMode() === 'memory';
    let newCategory;

    if (isMemory) {
      newCategory = await memoryStore.categories.create(req.body);
    } else {
      newCategory = await Category.create(req.body);
    }

    res.status(201).json({ success: true, data: newCategory });
  } catch (err) {
    next(err);
  }
};

// @desc    Update category or spec schema (Admin)
// @route   PUT /api/categories/:id
// @access  Private/Admin
exports.updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const isMemory = getDBMode() === 'memory';
    let updated;

    if (isMemory) {
      updated = await memoryStore.categories.findByIdAndUpdate(id, req.body);
    } else {
      updated = await Category.findByIdAndUpdate(id, req.body, { new: true });
    }

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
};
