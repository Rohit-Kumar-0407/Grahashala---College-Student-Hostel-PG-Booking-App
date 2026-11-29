import mongoose from 'mongoose';

const propertySchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['pg', 'hostel', 'flat'] },
  category: { type: String, enum: ['boys', 'girls', 'coliving'] },
  name: String, description: String, city: String, locality: String, landmark: String, address: String,
  location: { type: { type: String, enum: ['Point'], default: 'Point' }, coordinates: { type: [Number], default: [0, 0] } },
  availableFrom: Date,
  foodIncluded: { type: Boolean, default: false }, meals: { type: [String], default: [] }, foodType: { type: String, enum: ['veg', 'non_veg', 'both'] },
  gateClosingTime: String, minStayMonths: { type: Number, default: 1 }, houseRules: { type: [String], default: [] },
  services: { type: [String], default: [] }, amenities: { type: [String], default: [] },
  parking: { type: String, enum: ['bike', 'car', 'both', 'none'], default: 'none' }, customFacilities: { type: [String], default: [] },
  photos: { type: [String], default: [] },
  payee: { upiId: String, payeeName: String, qrPublicId: String },
  payeeUpiId: String, payeeName: String,
  bookingAmount: { type: Number, default: 0 },
  status: { type: String, enum: ['draft', 'pending_review', 'published', 'rejected', 'unpublished'], default: 'draft', index: true },
  rejectionReason: String,
  priceRange: { minRent: { type: Number, default: 0 }, maxRent: { type: Number, default: 0 }, minDeposit: { type: Number, default: 0 }, maxDeposit: { type: Number, default: 0 } },
  bedStats: { total: { type: Number, default: 0 }, available: { type: Number, default: 0 } },
  nearbyColleges: [{ collegeId: { type: mongoose.Schema.Types.ObjectId, ref: 'College' }, distanceM: Number }],
}, { timestamps: true });

propertySchema.index({ location: '2dsphere' });
propertySchema.index({ status: 1, category: 1, type: 1, 'priceRange.minRent': 1 });
export const PropertyModel = mongoose.model('Property', propertySchema);

