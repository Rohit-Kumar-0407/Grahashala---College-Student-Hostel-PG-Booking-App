import { Router } from 'express';
import { z } from 'zod';
import { propertyDraftSchema } from '@grahashala/shared';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validateBody } from '../../middlewares/validate.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { PropertyModel } from './property.model.js';
import { recomputeNearbyColleges } from './properties.service.js';
import { env } from '../../config/env.js';

export const propertiesRouter = Router();

function toLocation(location?: { lat: number; lng: number }) {
  return location ? { type: 'Point' as const, coordinates: [location.lng, location.lat] } : undefined;
}

propertiesRouter.post('/owner/properties', requireAuth, requireRole('owner'), validateBody(propertyDraftSchema), async (req, res) => {
  const body = req.body as z.infer<typeof propertyDraftSchema>;
  const property = await PropertyModel.create({
    ownerId: req.user!.id,
    ...body,
    ...(body.location ? { location: toLocation(body.location) } : {}),
    ...(body.availableFrom ? { availableFrom: new Date(body.availableFrom) } : {}),
    status: 'draft',
  });
  if (body.location) await recomputeNearbyColleges(String(property._id));
  res.status(201).json({ data: { id: String(property._id), status: property.status } });
});

propertiesRouter.patch('/owner/properties/:id', requireAuth, requireRole('owner'), validateBody(propertyDraftSchema), async (req, res) => {
  const body = req.body as z.infer<typeof propertyDraftSchema>;
  const property = await PropertyModel.findOne({ _id: req.params.id, ownerId: req.user!.id });
  if (!property) throw new AppError(404, 'NOT_FOUND', 'Property not found');
  Object.assign(property, {
    ...body,
    ...(body.location ? { location: toLocation(body.location) } : {}),
    ...(body.availableFrom ? { availableFrom: new Date(body.availableFrom) } : {}),
  });
  await property.save();
  if (body.location) await recomputeNearbyColleges(String(property._id));
  res.json({ data: { id: String(property._id), status: property.status } });
});

propertiesRouter.get('/owner/properties', requireAuth, requireRole('owner'), async (req, res) => {
  const properties = await PropertyModel.find({ ownerId: req.user!.id }).sort({ updatedAt: -1 }).lean();
  res.json({ data: properties.map((p) => ({ ...p, id: String(p._id) })) });
});

propertiesRouter.post('/owner/properties/:id/submit', requireAuth, requireRole('owner'), async (req, res) => {
  const property = await PropertyModel.findOne({ _id: req.params.id, ownerId: req.user!.id });
  if (!property) throw new AppError(404, 'NOT_FOUND', 'Property not found');
  const required = [property.type, property.category, property.name, property.city, property.locality, property.address];
  if (required.some((v) => !v)) throw new AppError(400, 'VALIDATION_ERROR', 'Property is incomplete for submission');
  if (!property.photos || property.photos.length < 3) throw new AppError(400, 'VALIDATION_ERROR', 'At least 3 photos required');
  property.status = env.REQUIRE_LISTING_APPROVAL ? 'pending_review' : 'published';
  property.set('rejectionReason', undefined);
  await property.save();
  res.json({ data: { id: String(property._id), status: property.status } });
});

// Admin review queue
propertiesRouter.get('/admin/properties/review', requireAuth, requireRole('admin'), async (_req, res) => {
  const items = await PropertyModel.find({ status: 'pending_review' }).sort({ createdAt: 1 }).lean();
  res.json({ data: items.map((p) => ({ ...p, id: String(p._id) })) });
});

propertiesRouter.post('/admin/properties/:id/review', requireAuth, requireRole('admin'), validateBody(z.object({ action: z.enum(['approve', 'reject']), reason: z.string().optional() })), async (req, res) => {
  const { action, reason } = req.body as { action: 'approve' | 'reject'; reason?: string };
  const property = await PropertyModel.findById(req.params.id);
  if (!property) throw new AppError(404, 'NOT_FOUND', 'Property not found');
  if (action === 'approve') {
    property.status = 'published';
    property.set('rejectionReason', undefined);
  } else {
    property.status = 'rejected';
    property.rejectionReason = reason || 'Rejected';
  }
  await property.save();
  res.json({ data: { id: String(property._id), status: property.status } });
});