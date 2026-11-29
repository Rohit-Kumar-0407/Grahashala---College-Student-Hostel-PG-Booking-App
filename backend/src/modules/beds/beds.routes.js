import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validateBody } from '../../middlewares/validate.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { BedModel } from './bed.model.js';
import { RoomModel } from '../rooms/room.model.js';
import { PropertyModel } from '../properties/property.model.js';
import { recomputeProperty } from '../properties/properties.service.js';

async function assertOwnerByRoom(roomId, userId) {
  const room = await RoomModel.findById(roomId);
  if (!room) throw new AppError(404, 'NOT_FOUND', 'Room not found');
  const prop = await PropertyModel.findOne({ _id: room.propertyId, ownerId: userId });
  if (!prop) throw new AppError(404, 'NOT_FOUND', 'Property not found');
  return room;
}

export const bedsRouter = Router();
bedsRouter.post('/owner/rooms/:roomId/beds', requireAuth, requireRole('owner'), validateBody(z.object({ label: z.string().trim().min(1) })), async (req, res) => {
  const room = await assertOwnerByRoom(req.params.roomId, req.user.id);
  const bed = await BedModel.create({ propertyId: room.propertyId, roomId: room._id, label: req.body.label, status: 'available' });
  await recomputeProperty(String(room.propertyId));
  res.status(201).json({ data: { id: String(bed._id) } });
});

bedsRouter.patch('/owner/beds/:id', requireAuth, requireRole('owner'), validateBody(z.object({ label: z.string().trim().min(1).optional(), status: z.enum(['available', 'blocked']).optional() })), async (req, res) => {
  const bed = await BedModel.findById(req.params.id);
  if (!bed) throw new AppError(404, 'NOT_FOUND', 'Bed not found');
  await assertOwnerByRoom(String(bed.roomId), req.user.id);
  if (req.body.status && ['held', 'booked'].includes(bed.status)) throw new AppError(409, 'BED_UNAVAILABLE', 'Held or booked bed cannot be changed');
  if (req.body.label) bed.label = req.body.label;
  if (req.body.status) bed.status = req.body.status;
  await bed.save();
  await recomputeProperty(String(bed.propertyId));
  res.json({ data: { id: String(bed._id), status: bed.status } });
});

bedsRouter.delete('/owner/beds/:id', requireAuth, requireRole('owner'), async (req, res) => {
  const bed = await BedModel.findById(req.params.id);
  if (!bed) throw new AppError(404, 'NOT_FOUND', 'Bed not found');
  await assertOwnerByRoom(String(bed.roomId), req.user.id);
  if (['held', 'booked'].includes(bed.status)) throw new AppError(409, 'BED_UNAVAILABLE', 'Held or booked bed cannot be deleted');
  await bed.deleteOne();
  await recomputeProperty(String(bed.propertyId));
  res.json({ data: { ok: true } });
});
