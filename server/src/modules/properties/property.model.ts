import mongoose, { type InferSchemaType } from 'mongoose';

const propertySchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['pg', 'hostel', 'flat'] },
    category: { type: String, enum: ['boys', 'girls', 'coliving'] },
    name: { type: String, trim: true },
    description: { type: String, trim: true },
    city: { type: String, trim: true },
    locality: { type: String, trim: true },
    landmark: { type: String, trim: true },
    address: { type: String, trim: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [0, 0] }, // [lng, lat]
    },
    availableFrom: { type: Date },
    foodIncluded: { type: Boolean, default: false },
    meals: { type: [String], default: [] },
    foodType: { type: String, enum: ['veg', 'non_veg', 'both'] },
    gateClosingTime: { type: String },
    minStayMonths: { type: Number, default: 1 },
    houseRules: { type: [String], default: [] },
    services: { type: [String], default: [] },
    amenities: { type: [String], default: [] },
    parking: { type: String, enum: ['bike', 'car', 'both', 'none'], default: 'none' },
    customFacilities: { type: [String], default: [] },
    photos: { type: [String], default: [] },
    payee: {
      upiId: { type: String },
      payeeName: { type: String },
      qrPublicId: { type: String },
    },
    bookingAmount: { type: Number, default: 0 },
    status: { type: String, enum: ['draft', 'pending_review', 'published', 'rejected', 'unpublished'], default: 'draft', index: true },
    rejectionReason: { type: String },
    priceRange: {
      minRent: { type: Number, default: 0 },
      maxRent: { type: Number, default: 0 },
      minDeposit: { type: Number, default: 0 },
      maxDeposit: { type: Number, default: 0 },
    },
    bedStats: { total: { type: Number, default: 0 }, available: { type: Number, default: 0 } },
    nearbyColleges: [{ collegeId: { type: mongoose.Schema.Types.ObjectId, ref: 'College' }, distanceM: Number }],
  },
  { timestamps: true },
);

propertySchema.index({ location: '2dsphere' });
propertySchema.index({ status: 1, category: 1, type: 1, 'priceRange.minRent': 1 });
propertySchema.index({ name: 'text', locality: 'text', landmark: 'text' });

export type Property = InferSchemaType<typeof propertySchema>;
export const PropertyModel = mongoose.model('Property', propertySchema);