import mongoose, { type InferSchemaType } from 'mongoose';

const collegeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    shortName: { type: String, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    state: { type: String, trim: true },
    aliases: { type: [String], default: [] },
    location: {
      type: { type: String, enum: ['Point'], required: true, default: 'Point' },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  { timestamps: true },
);

collegeSchema.index({ location: '2dsphere' });
collegeSchema.index({ name: 'text', aliases: 'text', city: 'text' });

export type College = InferSchemaType<typeof collegeSchema>;
export const CollegeModel = mongoose.model('College', collegeSchema);