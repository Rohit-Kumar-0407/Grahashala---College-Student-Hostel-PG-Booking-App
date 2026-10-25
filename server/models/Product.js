const mongoose = require('mongoose');

const StorePricingSchema = new mongoose.Schema(
  {
    price: { type: Number, default: 0 },
    mrp: { type: Number, default: 0 },
    url: { type: String, default: '' },
    inStock: { type: Boolean, default: true },
    lastUpdated: { type: Date, default: Date.now },
    mode: { type: String, enum: ['manual', 'auto', 'hidden'], default: 'manual' },
  },
  { _id: false }
);

const ProductSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    brand: { type: String, required: true, trim: true },
    model: { type: String, default: '', trim: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    categorySlug: { type: String, required: true, lowercase: true, index: true },
    tagline: { type: String, default: '' },
    description: { type: String, default: '' },
    highlights: [{ type: String }],
    pros: [{ type: String }],
    cons: [{ type: String }],
    specs: { type: mongoose.Schema.Types.Mixed, default: {} },
    pricing: {
      amazon: { type: StorePricingSchema, default: () => ({}) },
      flipkart: { type: StorePricingSchema, default: () => ({}) },
    },
    media: {
      heroVideo: { type: String, default: '' },
      poster: { type: String, default: '' },
      gallery: [{ type: String }],
      model3d: { type: String, default: '' },
      focalPoint: {
        x: { type: Number, default: 50 },
        y: { type: Number, default: 50 },
      },
    },
    clicks: {
      amazon: { type: Number, default: 0 },
      flipkart: { type: Number, default: 0 },
      total: { type: Number, default: 0 },
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'published',
      index: true,
    },
    featured: { type: Boolean, default: false, index: true },
    bestPriceStore: {
      type: String,
      enum: ['amazon', 'flipkart', 'tied', 'unavailable'],
      default: 'unavailable',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Pre-save hook to compute bestPriceStore
ProductSchema.pre('save', function (next) {
  const amz = this.pricing?.amazon;
  const flp = this.pricing?.flipkart;

  const amzValid = amz?.inStock && amz?.price > 0;
  const flpValid = flp?.inStock && flp?.price > 0;

  if (amzValid && flpValid) {
    if (amz.price < flp.price) this.bestPriceStore = 'amazon';
    else if (flp.price < amz.price) this.bestPriceStore = 'flipkart';
    else this.bestPriceStore = 'tied';
  } else if (amzValid) {
    this.bestPriceStore = 'amazon';
  } else if (flpValid) {
    this.bestPriceStore = 'flipkart';
  } else {
    this.bestPriceStore = 'unavailable';
  }
  next();
});

// Virtual for lowestPrice
ProductSchema.virtual('lowestPrice').get(function () {
  const prices = [];
  if (this.pricing?.amazon?.inStock && this.pricing.amazon.price > 0) {
    prices.push(this.pricing.amazon.price);
  }
  if (this.pricing?.flipkart?.inStock && this.pricing.flipkart.price > 0) {
    prices.push(this.pricing.flipkart.price);
  }
  return prices.length > 0 ? Math.min(...prices) : 0;
});

module.exports = mongoose.models.Product || mongoose.model('Product', ProductSchema);
