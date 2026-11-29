import { Router } from 'express';
import mongoose from 'mongoose';
import { PropertyModel } from './property.model.js';
import { RoomModel } from '../rooms/room.model.js';
import { BedModel } from '../beds/bed.model.js';
import { CollegeModel } from '../colleges/college.model.js';
import { recomputeProperty } from './properties.service.js';

function parseMulti(val) { if (!val) return []; if (Array.isArray(val)) return val.flatMap(v => String(v).split(',')).map(s=>s.trim()).filter(Boolean); return String(val).split(',').map(s=>s.trim()).filter(Boolean); }
function allowedCategories(gender) { if (gender === 'male') return ['boys', 'coliving']; if (gender === 'female') return ['girls', 'coliving']; if (gender === 'other') return ['coliving']; return ['boys','girls','coliving']; }

export const publicPropertiesRouter = Router();

publicPropertiesRouter.get('/properties', async (req, res) => {
  const { collegeId, type, category, gender, budgetMin, budgetMax, sharingType, amenities, services, foodIncluded, parking, availableBy, gateBefore, verifiedOnly, sort = 'nearest', page = '1', limit = '20', lat, lng } = req.query;
  const pageNum = Math.max(1, Number(page) || 1);
  const lim = Math.min(50, Math.max(1, Number(limit) || 20));

  let near = null;
  if (collegeId && mongoose.isValidObjectId(String(collegeId))) {
    const college = await CollegeModel.findById(collegeId).lean();
    if (college?.location?.coordinates) near = { type: 'Point', coordinates: college.location.coordinates };
  }
  if (!near && lat != null && lng != null) near = { type: 'Point', coordinates: [Number(lng), Number(lat)] };

  const cats = category ? [String(category)] : allowedCategories(gender ? String(gender) : undefined);
  const query = { status: 'published', category: { $in: cats } };
  if (type) query.type = String(type);
  if (parking) query.parking = String(parking);
  if (foodIncluded === 'true') query.foodIncluded = true;
  if (verifiedOnly === 'true') query['bedStats.available'] = { $gt: 0 }; // placeholder trust filter
  const am = parseMulti(amenities); if (am.length) query.amenities = { $all: am };
  const sv = parseMulti(services); if (sv.length) query.services = { $all: sv };
  const bMin = budgetMin != null ? Number(budgetMin) : undefined;
  const bMax = budgetMax != null ? Number(budgetMax) : undefined;
  if (bMin != null || bMax != null) {
    query.$and = [ ...(query.$and || []), { 'priceRange.minRent': { $lte: bMax ?? 10_000_000 } }, { 'priceRange.maxRent': { $gte: bMin ?? 0 } } ];
  }

  const pipeline = [];
  if (near) {
    pipeline.push({ $geoNear: { near, distanceField: 'distanceM', spherical: true, query, ...(req.query.maxDistanceM ? { maxDistance: Number(req.query.maxDistanceM) } : {}) } });
  } else {
    pipeline.push({ $match: query });
  }
  if (availableBy) pipeline.push({ $match: { $or: [{ availableFrom: { $exists: false } }, { availableFrom: { $lte: new Date(String(availableBy)) } }] } });
  if (gateBefore) pipeline.push({ $match: { $or: [{ gateClosingTime: '24x7' }, { gateClosingTime: { $gte: String(gateBefore) } }] } });
  if (sharingType) {
    pipeline.push({ $lookup: { from: 'rooms', localField: '_id', foreignField: 'propertyId', as: 'rooms' } });
    pipeline.push({ $match: { 'rooms.sharingType': String(sharingType) } });
  }

  const sortStage = (() => {
    if (sort === 'price_asc') return { 'priceRange.minRent': 1, ...(near ? { distanceM: 1 } : {}) };
    if (sort === 'price_desc') return { 'priceRange.minRent': -1, ...(near ? { distanceM: 1 } : {}) };
    if (sort === 'newest') return { createdAt: -1 };
    if (sort === 'beds') return { 'bedStats.available': -1, ...(near ? { distanceM: 1 } : {}) };
    return near ? { distanceM: 1 } : { createdAt: -1 };
  })();
  pipeline.push({ $sort: sortStage });
  pipeline.push({ $facet: { items: [{ $skip: (pageNum - 1) * lim }, { $limit: lim }], meta: [{ $count: 'total' }] } });

  const [out] = await PropertyModel.aggregate(pipeline);
  const items = (out?.items || []).map((p) => ({ ...p, id: String(p._id), distanceM: p.distanceM != null ? Math.round(p.distanceM) : undefined }));
  const total = out?.meta?.[0]?.total || 0;
  res.json({ data: items, meta: { page: pageNum, limit: lim, total } });
});

publicPropertiesRouter.get('/properties/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Property not found' } });
  const property = await PropertyModel.findOne({ _id: req.params.id, status: 'published' }).lean();
  if (!property) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Property not found' } });
  await recomputeProperty(req.params.id);
  const fresh = await PropertyModel.findById(req.params.id).lean();
  const rooms = await RoomModel.find({ propertyId: req.params.id }).lean();
  const beds = await BedModel.find({ propertyId: req.params.id }).lean();
  res.json({ data: { ...fresh, id: String(fresh._id), rooms: rooms.map(r => ({ ...r, id: String(r._id), beds: beds.filter(b => String(b.roomId)===String(r._id)).map(b=>({ ...b, id:String(b._id)})) })) } });
});
