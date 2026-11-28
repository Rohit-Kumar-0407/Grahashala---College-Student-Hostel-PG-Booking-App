import { PropertyModel } from './property.model.js';
import { CollegeModel } from '../colleges/college.model.js';

export async function recomputeNearbyColleges(propertyId: string) {
  const property = await PropertyModel.findById(propertyId);
  if (!property || !property.location?.coordinates?.length) return;
  const [lng, lat] = property.location.coordinates as [number, number];
  if (!Number.isFinite(lng) || !Number.isFinite(lat) || (lng === 0 && lat === 0)) return;
  const colleges = await CollegeModel.aggregate<{ _id: unknown; distanceM: number }>([
    { $geoNear: { near: { type: 'Point', coordinates: [lng, lat] }, distanceField: 'distanceM', spherical: true, maxDistance: 15000, query: { status: 'active' } } },
    { $limit: 20 },
    { $project: { _id: 1, distanceM: 1 } },
  ]);
  property.set(
    'nearbyColleges',
    colleges.map((c) => ({ collegeId: c._id, distanceM: Math.round(c.distanceM) })),
  );
  await property.save();
}

export async function recomputeProperty(propertyId: string) {
  // Phase 4 will compute priceRange/bedStats from rooms/beds. Keep safe no-op for now.
  await PropertyModel.findByIdAndUpdate(propertyId, { $set: { updatedAt: new Date() } });
}