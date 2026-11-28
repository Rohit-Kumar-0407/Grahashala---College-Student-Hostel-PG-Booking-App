import { Router } from 'express';
import { z } from 'zod';
import { CollegeModel } from './college.model.js';
import { validateBody } from '../../middlewares/validate.js';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';

const collegeSchema = z.object({ name: z.string().trim().min(2), shortName: z.string().trim().optional(), city: z.string().trim().min(2), state: z.string().trim().optional(), aliases: z.array(z.string()).default([]), location: z.object({ lat: z.number(), lng: z.number() }) });
export const collegesRouter = Router();

collegesRouter.get('/colleges', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : undefined;
  const city = typeof req.query.city === 'string' ? req.query.city : undefined;
  const limit = Math.min(50, Math.max(1, Number(req.query.limit || 10)));
  const filter = { status: 'active' };
  if (city) filter.city = new RegExp(city, 'i');
  if (q) filter.$text = { $search: q };
  const colleges = await CollegeModel.find(filter).limit(limit).lean();
  res.json({ data: colleges.map((c) => ({ ...c, id: String(c._id), location: { lat: c.location?.coordinates?.[1] ?? 0, lng: c.location?.coordinates?.[0] ?? 0 } })) });
});

collegesRouter.post('/admin/colleges', requireAuth, requireRole('admin'), validateBody(collegeSchema), async (req, res) => {
  const body = req.body;
  const college = await CollegeModel.create({ ...body, location: { type: 'Point', coordinates: [body.location.lng, body.location.lat] } });
  res.status(201).json({ data: { id: String(college._id) } });
});
collegesRouter.get('/admin/colleges', requireAuth, requireRole('admin'), async (_req, res) => { const items = await CollegeModel.find().sort({ createdAt: -1 }).limit(200).lean(); res.json({ data: items.map((c) => ({ ...c, id: String(c._id) })) }); });
collegesRouter.patch('/admin/colleges/:id', requireAuth, requireRole('admin'), validateBody(collegeSchema.partial()), async (req, res) => {
  const body = req.body; const update = { ...body }; if (body.location) update.location = { type: 'Point', coordinates: [body.location.lng, body.location.lat] };
  const college = await CollegeModel.findByIdAndUpdate(req.params.id, update, { new: true }); if (!college) throw new AppError(404, 'NOT_FOUND', 'College not found'); res.json({ data: { id: String(college._id) } });
});
collegesRouter.post('/admin/colleges/import-csv', requireAuth, requireRole('admin'), async (req, res) => {
  const csv = String(req.body?.csv ?? ''); if (!csv.trim()) throw new AppError(400, 'VALIDATION_ERROR', 'csv is required');
  const lines = csv.split(/\r?\n/).map((l) => l.trim()).filter(Boolean); const [header, ...rows] = lines; if (!header) throw new AppError(400, 'VALIDATION_ERROR', 'CSV header missing');
  const cols = header.split(',').map((c) => c.trim()); let created = 0;
  for (const row of rows) { const values = row.split(',').map((v) => v.trim()); const rec = {}; cols.forEach((c, i) => { rec[c] = values[i] ?? ''; });
    if (!rec.name || !rec.city || !rec.lat || !rec.lng) continue;
    await CollegeModel.create({ name: rec.name, city: rec.city, shortName: rec.shortName || undefined, state: rec.state || undefined, aliases: rec.aliases ? rec.aliases.split('|').filter(Boolean) : [], location: { type: 'Point', coordinates: [Number(rec.lng), Number(rec.lat)] } }); created++; }
  res.json({ data: { created } });
});
