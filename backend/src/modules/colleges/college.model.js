import mongoose from 'mongoose';

const collegeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  shortName: String,
  city: { type: String, required: true, trim: true, index: true },
  state: String,
  aliases: { type: [String], default: [] },
  location: { type: { type: String, enum: ['Point'], default: 'Point' }, coordinates: { type: [Number], required: true } },
  status: { type: String, enum: ['active', 'inactive'], default: 'active' },
}, { timestamps: true });

collegeSchema.index({ location: '2dsphere' });
collegeSchema.index({ name: 'text', aliases: 'text', city: 'text' });
export const CollegeModel = mongoose.model('College', collegeSchema);
