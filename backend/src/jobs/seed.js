import { loadDotEnvFile } from '../config/env.js';
import { logger } from '../lib/logger.js';
import { connectDb } from '../config/db.js';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { UserModel } from '../modules/users/user.model.js';
import { CollegeModel } from '../modules/colleges/college.model.js';
import { PropertyModel } from '../modules/properties/property.model.js';
import { RoomModel } from '../modules/rooms/room.model.js';
import { BedModel } from '../modules/beds/bed.model.js';

loadDotEnvFile();

async function ensureUser({ name, email, password, role, extra = {} }) {
  const existing = await UserModel.findOne({ email: email.toLowerCase() });
  if (existing) return existing;
  const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
  return UserModel.create({ name, email: email.toLowerCase(), passwordHash, role, emailVerified: true, status: 'active', ...extra });
}

async function main() {
  if (process.env.NODE_ENV === 'production') { logger.error('Seed script is disabled in production'); process.exit(1); }
  const db = await connectDb();
  if (!db.connected) { logger.error({ db }, 'Database not connected; seed aborted'); process.exit(1); }

  if (env.ADMIN_SEED_EMAIL && env.ADMIN_SEED_PASSWORD) {
    await ensureUser({ name: 'Admin', email: env.ADMIN_SEED_EMAIL, password: env.ADMIN_SEED_PASSWORD, role: 'admin' });
    logger.info({ email: env.ADMIN_SEED_EMAIL }, 'Admin seed ensured');
  } else {
    logger.warn('ADMIN_SEED_EMAIL/ADMIN_SEED_PASSWORD not set; skipping admin seed');
  }

  const colleges = [
    { name: 'Demo Engineering College', city: 'Bengaluru', aliases: ['DEC'], location: { type: 'Point', coordinates: [77.5946, 12.9716] }, status: 'active' },
    { name: 'Demo Science College', city: 'Bengaluru', aliases: ['DSC'], location: { type: 'Point', coordinates: [77.59, 12.98] }, status: 'active' },
  ];
  for (const c of colleges) {
    await CollegeModel.updateOne({ name: c.name }, { $setOnInsert: c }, { upsert: true });
  }

  const owner = await ensureUser({ name: 'Demo Owner', email: 'owner.demo@grahashala.test', password: 'Password123!', role: 'owner', owner: { payeeName: 'Demo Owner', upiVpa: 'demoowner@upi' } });
  const student = await ensureUser({ name: 'Demo Student', email: 'student.demo@grahashala.test', password: 'Password123!', role: 'student', student: { gender: 'male', verificationStatus: env.REQUIRE_STUDENT_VERIFICATION ? 'pending' : 'verified' } });

  const existingDemo = await PropertyModel.findOne({ ownerId: owner._id, name: 'Demo Boys PG' }).lean();
  if (!existingDemo) {
    const prop = await PropertyModel.create({
      ownerId: owner._id, type: 'pg', category: 'boys', name: 'Demo Boys PG', description: 'Seeded demo property', city: 'Bengaluru', locality: 'Demo Locality', address: 'Demo Address',
      location: { type: 'Point', coordinates: [77.592, 12.972] }, photos: ['seed/photo1', 'seed/photo2', 'seed/photo3'], status: 'published', bookingAmount: 1000, payee: { upiId: 'demoowner@upi', payeeName: 'Demo Owner' },
      amenities: ['wifi'], services: ['laundry'], foodIncluded: false, minStayMonths: 1,
    });
    const room = await RoomModel.create({ propertyId: prop._id, name: 'Room 1', sharingType: 'double', rentPerBed: 6000, depositPerBed: 3000, totalBeds: 2 });
    await BedModel.create([{ roomId: room._id, propertyId: prop._id, label: 'A1', status: 'available' }, { roomId: room._id, propertyId: prop._id, label: 'A2', status: 'available' }]);
  }

  logger.info({ owner: owner.email, student: student.email }, 'Seed complete');
  await mongoose.disconnect();
}

main().catch((err) => { logger.error({ err }, 'Seed failed'); process.exit(1); });
