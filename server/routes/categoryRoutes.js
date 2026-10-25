const express = require('express');
const router = express.Router();
const {
  getCategories,
  getCategoryBySlug,
  createCategory,
  updateCategory,
} = require('../controllers/categoryController');

router.get('/', getCategories);
router.get('/:slug', getCategoryBySlug);
router.post('/', createCategory);
router.put('/:id', updateCategory);

module.exports = router;
