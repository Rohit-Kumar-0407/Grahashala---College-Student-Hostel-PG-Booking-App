import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

const shouldRun = Boolean(process.env.MONGODB_URI_TEST || process.env.ALLOW_MONGO_MEMORY_SERVER === 'true');

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-access';
process.env.JWT_REFRESH_SECRET = 'test-refresh';
process.env.COOKIE_SECURE = 'false';
process.env.REQUIRE_STUDENT_VERIFICATION = 'false';
process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/grahashala-test';

let mongo;
let createApp;

beforeAll(async () => {
  if (process.env.MONGODB_URI_TEST) {
    process.env.MONGODB_URI = process.env.MONGODB_URI_TEST;
  } else {
    mongo = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongo.getUri();
  }
  const { resetEnvCache } = await import('../../config/env.js');
  resetEnvCache();
  ({ createApp } = await import('../../app.js'));
  await mongoose.connect(process.env.MONGODB_URI);
}, 120000);

afterEach(async () => {
  if (mongoose.connection.readyState !== 1) return;
  for (const col of Object.values(mongoose.connection.collections)) {
    if (col) await col.deleteMany({});
  }
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

async function register(app, payload) {
  const res = await request(app).post('/api/v1/auth/register').send(payload).expect(201);
  return { token: res.body.data.accessToken, user: res.body.data.user };
}

describe.runIf(shouldRun)('bookings', () => {
  it('creates booking, submits UTR, owner confirms; duplicate UTR rejected', async () => {
    const app = createApp();
    const owner = await register(app, { name: 'Owner', email: 'o@example.com', password: 'password123', role: 'owner' });
    const student = await register(app, { name: 'Student', email: 's@example.com', password: 'password123', role: 'student' });
    const student2 = await register(app, { name: 'Student2', email: 's2@example.com', password: 'password123', role: 'student' });

    const prop = await request(app).post('/api/v1/owner/properties').set('Authorization', `Bearer ${owner.token}`)
      .send({ type: 'pg', category: 'boys', name: 'P1', city: 'C', locality: 'L', address: 'A', photos: ['1','2','3'], payeeUpiId: 'owner@upi', bookingAmount: 1000, minStayMonths: 1 }).expect(201);
    const propertyId = prop.body.data.id;
    await request(app).patch(`/api/v1/owner/properties/${propertyId}`).set('Authorization', `Bearer ${owner.token}`).send({ status: 'published' }).expect(200);
    // publish directly in DB for test speed
    await mongoose.connection.collection('properties').updateOne({ _id: new mongoose.Types.ObjectId(propertyId) }, { $set: { status: 'published' } });
    const room = await request(app).post(`/api/v1/owner/properties/${propertyId}/rooms`).set('Authorization', `Bearer ${owner.token}`)
      .send({ name: 'R1', sharingType: 'single', rentPerBed: 5000, depositPerBed: 2000, totalBeds: 2 }).expect(201);
    const roomId = room.body.data.id;
    const beds = await mongoose.connection.collection('beds').find({ roomId: new mongoose.Types.ObjectId(roomId) }).toArray();
    expect(beds.length).toBe(2);

    const moveInDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const bookingRes = await request(app).post('/api/v1/bookings').set('Authorization', `Bearer ${student.token}`)
      .send({ bedId: String(beds[0]._id), moveInDate, durationMonths: 1 }).expect(201);
    const bookingId = bookingRes.body.data.id;

    await request(app).post(`/api/v1/bookings/${bookingId}/payment`).set('Authorization', `Bearer ${student.token}`)
      .send({ utr: '123456789012' }).expect(200);

    // duplicate UTR by another student booking should fail
    const bookingRes2 = await request(app).post('/api/v1/bookings').set('Authorization', `Bearer ${student2.token}`)
      .send({ bedId: String(beds[1]._id), moveInDate, durationMonths: 1 }).expect(201);
    await request(app).post(`/api/v1/bookings/${bookingRes2.body.data.id}/payment`).set('Authorization', `Bearer ${student2.token}`)
      .send({ utr: '123456789012' }).expect(409);

    await request(app).post(`/api/v1/owner/bookings/${bookingId}/payment/confirm`).set('Authorization', `Bearer ${owner.token}`).expect(200);
    const final = await request(app).get(`/api/v1/bookings/${bookingId}`).set('Authorization', `Bearer ${student.token}`).expect(200);
    expect(final.body.data.status).toBe('confirmed');
  });
});
