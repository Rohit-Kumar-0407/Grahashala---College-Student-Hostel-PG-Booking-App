import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validateBody } from '../../middlewares/validate.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { env } from '../../config/env.js';
import { PropertyModel } from './property.model.js';
import { recomputeNearbyColleges } from './properties.service.js';

const draftSchema = z.object({
  type: z.enum(['pg','hostel','flat']).optional(), category: z.enum(['boys','girls','coliving']).optional(), name: z.string().optional(), description: z.string().optional(),
  city: z.string().optional(), locality: z.string().optional(), landmark: z.string().optional(), address: z.string().optional(),
  location: z.object({ lat: z.number(), lng: z.number() }).optional(), availableFrom: z.string().optional(), foodIncluded: z.boolean().optional(),
  meals: z.array(z.string()).optional(), foodType: z.enum(['veg','non_veg','both']).optional(), gateClosingTime: z.string().optional(), minStayMonths: z.coerce.number().int().optional(),
  houseRules: z.array(z.string()).optional(), services: z.array(z.string()).optional(), amenities: z.array(z.string()).optional(), parking: z.enum(['bike','car','both','none']).optional(),
  customFacilities: z.array(z.string()).optional(), photos: z.array(z.string()).optional(), payeeUpiId: z.string().optional(), payeeName: z.string().optional(), bookingAmount: z.coerce.number().int().optional(),
}).passthrough();

function toLocation(location) { return location ? { type: 'Point', coordinates: [location.lng, location.lat] } : undefined; }

export const propertiesRouter = Router();
propertiesRouter.post('/owner/properties', requireAuth, requireRole('owner'), validateBody(draftSchema), async (req, res) => {
  const body = req.body;
  const property = await PropertyModel.create({ ownerId: req.user.id, ...body, ...(body.location ? { location: toLocation(body.location) } : {}), ...(body.availableFrom ? { availableFrom: new Date(body.availableFrom) } : {}), status: 'draft' });
  if (body.location) await recomputeNearbyColleges(String(property._id));
  res.status(201).json({ data: { id: String(property._id), status: property.status } });
});
propertiesRouter.patch('/owner/properties/:id', requireAuth, requireRole('owner'), validateBody(draftSchema), async (req, res) => {
  const body = req.body; const property = await PropertyModel.findOne({ _id: req.params.id, ownerId: req.user.id }); if (!property) throw new AppError(404, 'NOT_FOUND', 'Property not found');
  Object.assign(property, { ...body, ...(body.location ? { location: toLocation(body.location) } : {}), ...(body.availableFrom ? { availableFrom: new Date(body.availableFrom) } : {}) });
  await property.save(); if (body.location) await recomputeNearbyColleges(String(property._id));
  res.json({ data: { id: String(property._id), status: property.status } });
});
propertiesRouter.get('/owner/properties', requireAuth, requireRole('owner'), async (req, res) => { const items = await PropertyModel.find({ ownerId: req.user.id }).sort({ updatedAt: -1 }).lean(); res.json({ data: items.map((p) => ({ ...p, id: String(p._id) })) }); });
propertiesRouter.post('/owner/properties/:id/submit', requireAuth, requireRole('owner'), async (req, res) => {
  const property = await PropertyModel.findOne({ _id: req.params.id, ownerId: req.user.id }); if (!property) throw new AppError(404, 'NOT_FOUND', 'Property not found');
  if ([property.type, property.category, property.name, property.city, property.locality, property.address].some((v) => !v)) throw new AppError(400, 'VALIDATION_ERROR', 'Property is incomplete for submission');
  if (!property.photos || property.photos.length < 3) throw new AppError(400, 'VALIDATION_ERROR', 'At least 3 photos required');
  property.status = env.REQUIRE_LISTING_APPROVAL ? 'pending_review' : 'published'; property.rejectionReason = undefined; await property.save();
  res.json({ data: { id: String(property._id), status: property.status } });
});
propertiesRouter.get('/admin/properties/review', requireAuth, requireRole('admin'), async (_req, res) => { const items = await PropertyModel.find({ status: 'pending_review' }).sort({ createdAt: 1 }).lean(); res.json({ data: items.map((p) => ({ ...p, id: String(p._id) })) }); });
propertiesRouter.post('/admin/properties/:id/review', requireAuth, requireRole('admin'), validateBody(z.object({ action: z.enum(['approve','reject']), reason: z.string().optional() })), async (req, res) => {
  const property = await PropertyModel.findById(req.params.id); if (!property) throw new AppError(404, 'NOT_FOUND', 'Property not found');
  if (req.body.action === 'approve') { property.status = 'published'; property.rejectionReason = undefined; } else { property.status = 'rejected'; property.rejectionReason = req.body.reason || 'Rejected'; }
  await property.save(); res.json({ data: { id: String(property._id), status: property.status } });
});
