import { RoomModel } from '../rooms/room.model.js';
import { BedModel } from '../beds/bed.model.js';
import { PropertyModel } from '../properties/property.model.js';
import { CollegeModel } from '../colleges/college.model.js';

export async function recomputeNearbyColleges(propertyId) {
  const property = await PropertyModel.findById(propertyId);
  if (!property?.location?.coordinates?.length) return;
  const [lng, lat] = property.location.coordinates;
  if (!Number.isFinite(lng) || !Number.isFinite(lat) || (lng === 0 && lat === 0)) return;
  const colleges = await CollegeModel.aggregate([
    { $geoNear: { near: { type: 'Point', coordinates: [lng, lat] }, distanceField: 'distanceM', spherical: true, maxDistance: 15000, query: { status: 'active' } } },
    { $limit: 20 }, { $project: { _id: 1, distanceM: 1 } },
  ]);
  property.nearbyColleges = colleges.map((c) => ({ collegeId: c._id, distanceM: Math.round(c.distanceM) }));
  await property.save();
}

export async function recomputeProperty(propertyId) {
  const rooms = await RoomModel.find({ propertyId }).lean();
  const beds = await BedModel.find({ propertyId }).lean();
  const rents = rooms.map((r) => Number(r.rentPerBed)).filter((n) => Number.isFinite(n));
  const deposits = rooms.map((r) => Number(r.depositPerBed)).filter((n) => Number.isFinite(n));
  const total = beds.length;
  const available = beds.filter((b) => b.status === 'available').length;
  await PropertyModel.findByIdAndUpdate(propertyId, {
    $set: {
      priceRange: {
        minRent: rents.length ? Math.min(...rents) : 0,
        maxRent: rents.length ? Math.max(...rents) : 0,
        minDeposit: deposits.length ? Math.min(...deposits) : 0,
        maxDeposit: deposits.length ? Math.max(...deposits) : 0,
      },
      bedStats: { total, available },
    },
  });
}
