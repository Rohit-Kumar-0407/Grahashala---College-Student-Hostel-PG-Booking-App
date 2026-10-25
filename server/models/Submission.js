const mongoose = require('mongoose');

const SubmissionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    productName: { type: String, required: true, trim: true },
    brand: { type: String, required: true, trim: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    categoryName: { type: String, default: '' },
    shortDescription: { type: String, required: true },
    expectedPrice: { type: Number, required: true },
    soldAtUrl: { type: String, required: true },
    specs: { type: mongoose.Schema.Types.Mixed, default: {} },
    images: [{ type: String }],
    videoUrl: { type: String, default: '' },
    contactEmail: { type: String, required: true },
    contactPhone: { type: String, default: '' },
    submitterType: {
      type: String,
      enum: ['brand', 'seller', 'individual'],
      default: 'individual',
    },
    status: {
      type: String,
      enum: ['submitted', 'under_review', 'needs_changes', 'approved', 'rejected'],
      default: 'submitted',
      index: true,
    },
    adminNotes: { type: String, default: '' },
    convertedProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Submission || mongoose.model('Submission', SubmissionSchema);
