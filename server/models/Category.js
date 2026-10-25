const mongoose = require('mongoose');

const FieldSchema = new mongoose.Schema({
  key: { type: String, required: true },
  label: { type: String, required: true },
  type: {
    type: String,
    enum: ['text', 'number', 'select', 'boolean', 'multiselect'],
    default: 'text',
  },
  unit: { type: String, default: '' },
  options: [{ type: String }],
  required: { type: Boolean, default: false },
  filterable: { type: Boolean, default: false },
  comparable: { type: Boolean, default: false },
  showOnCard: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
});

const SpecGroupSchema = new mongoose.Schema({
  name: { type: String, required: true },
  order: { type: Number, default: 0 },
  fields: [FieldSchema],
});

const CategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: '' },
    icon: { type: String, default: 'Cpu' },
    groups: [SpecGroupSchema],
    productCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Category || mongoose.model('Category', CategorySchema);
