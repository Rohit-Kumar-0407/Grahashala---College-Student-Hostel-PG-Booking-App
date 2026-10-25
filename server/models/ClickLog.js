const mongoose = require('mongoose');

const ClickLogSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    productName: { type: String, default: '' },
    store: { type: String, enum: ['amazon', 'flipkart'], required: true, index: true },
    destinationUrl: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now, index: true },
    ip: { type: String, default: '' },
    userAgent: { type: String, default: '' },
    referrer: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.models.ClickLog || mongoose.model('ClickLog', ClickLogSchema);
