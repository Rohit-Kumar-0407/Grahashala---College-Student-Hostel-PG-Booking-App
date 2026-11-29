import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validateBody } from '../../middlewares/validate.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { PropertyModel } from '../properties/property.model.js';
import { recomputeProperty } from '../properties/properties.service.js';
import { RoomModel } from './room.model.js';
import { BedModel } from '../beds/bed.model.js';

const roomSchema = z.object({ name: z.string().trim().min(1), sharingType: z.enum(['single','double','triple','quad','dorm']), rentPerBed: z.coerce.number().int().min(0), depositPerBed: z.coerce.number().int().min(0), attachedBathroom: z.boolean().optional(), balcony: z.boolean().optional() });
const bulkSchema = z.object({ prefix: z.string().trim().min(1).default('R'), count: z.coerce.number().int().min(1).max(100), sharingType: z.enum(['single','double','triple','quad','dorm']), rentPerBed: z.coerce.number().int().min(0), depositPerBed: z.coerce.number().int().min(0), bedsPerRoom: z.coerce.number().int().min(1).max(12).optional() });
const sharingBedCount = { single: 1, double: 2, triple: 3, quad: 4, dorm: 6 };

async function assertOwnerProperty(propertyId, userId) {
  const property = await PropertyModel.findOne({ _id: propertyId, ownerId: userId });
  if (!property) throw new AppError(404, 'NOT_FOUND', 'Property not found');
  return property;
}

export const roomsRouter = Router();
roomsRouter.get('/owner/properties/:propertyId/rooms', requireAuth, requireRole('owner'), async (req, res) => {
  await assertOwnerProperty(req.params.propertyId, req.user.id);
  const rooms = await RoomModel.find({ propertyId: req.params.propertyId }).sort({ createdAt: 1 }).lean();
  const beds = await BedModel.find({ propertyId: req.params.propertyId }).sort({ label: 1 }).lean();
  const byRoom = new Map();
  for (const b of beds) { const k = String(b.roomId); byRoom.set(k, [...(byRoom.get(k) || []), { ...b, id: String(b._id) }]); }
  res.json({ data: rooms.map((r) => ({ ...r, id: String(r._id), beds: byRoom.get(String(r._id)) || [] })) });
});

roomsRouter.post('/owner/properties/:propertyId/rooms', requireAuth, requireRole('owner'), validateBody(roomSchema), async (req, res) => {
  await assertOwnerProperty(req.params.propertyId, req.user.id);
  const room = await RoomModel.create({ propertyId: req.params.propertyId, ...req.body });
  const bedCount = sharingBedCount[room.sharingType];
  const beds = Array.from({ length: bedCount }, (_, i) => ({ propertyId: room.propertyId, roomId: room._id, label: `${room.name}-${i + 1}`, status: 'available' }));
  if (beds.length) await BedModel.insertMany(beds);
  await recomputeProperty(String(room.propertyId));
  res.status(201).json({ data: { id: String(room._id) } });
});

roomsRouter.post('/owner/properties/:propertyId/rooms/bulk', requireAuth, requireRole('owner'), validateBody(bulkSchema), async (req, res) => {
  await assertOwnerProperty(req.params.propertyId, req.user.id);
  const { prefix, count, sharingType, rentPerBed, depositPerBed, bedsPerRoom } = req.body;
  const bedCount = bedsPerRoom ?? sharingBedCount[sharingType];
  const rooms = [];
  for (let i = 1; i <= count; i++) rooms.push({ propertyId: req.params.propertyId, name: `${prefix}-${i}`, sharingType, rentPerBed, depositPerBed });
  const createdRooms = await RoomModel.insertMany(rooms);
  const beds = createdRooms.flatMap((room) => Array.from({ length: bedCount }, (_, i) => ({ propertyId: room.propertyId, roomId: room._id, label: `${room.name}-${i + 1}`, status: 'available' })));
  if (beds.length) await BedModel.insertMany(beds);
  await recomputeProperty(req.params.propertyId);
  res.status(201).json({ data: { createdRooms: createdRooms.length, createdBeds: beds.length } });
});

roomsRouter.patch('/owner/rooms/:id', requireAuth, requireRole('owner'), validateBody(roomSchema.partial()), async (req, res) => {
  const room = await RoomModel.findById(req.params.id);
  if (!room) throw new AppError(404, 'NOT_FOUND', 'Room not found');
  await assertOwnerProperty(String(room.propertyId), req.user.id);
  Object.assign(room, req.body);
  await room.save();
  await recomputeProperty(String(room.propertyId));
  res.json({ data: { id: String(room._id) } });
});

roomsRouter.post('/owner/properties/:propertyId/rooms/apply-type', requireAuth, requireRole('owner'), validateBody(z.object({ sharingType: z.enum(['single','double','triple','quad','dorm']), rentPerBed: z.coerce.number().int().min(0), depositPerBed: z.coerce.number().int().min(0) })), async (req, res) => {
  await assertOwnerProperty(req.params.propertyId, req.user.id);
  await RoomModel.updateMany({ propertyId: req.params.propertyId, sharingType: req.body.sharingType }, { $set: { rentPerBed: req.body.rentPerBed, depositPerBed: req.body.depositPerBed } });
  await recomputeProperty(req.params.propertyId);
  res.json({ data: { ok: true } });
});

roomsRouter.delete('/owner/rooms/:id', requireAuth, requireRole('owner'), async (req, res) => {
  const room = await RoomModel.findById(req.params.id);
  if (!room) throw new AppError(404, 'NOT_FOUND', 'Room not found');
  await assertOwnerProperty(String(room.propertyId), req.user.id);
  const blocked = await BedModel.exists({ roomId: room._id, status: { $in: ['held', 'booked'] } });
  if (blocked) throw new AppError(409, 'VALIDATION_ERROR', 'Cannot delete room with held or booked beds');
  await BedModel.deleteMany({ roomId: room._id });
  await room.deleteOne();
  await recomputeProperty(String(room.propertyId));
  res.json({ data: { ok: true } });
});
