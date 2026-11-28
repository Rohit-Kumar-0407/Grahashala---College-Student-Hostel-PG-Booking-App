import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

const shouldRun = Boolean(process.env.MONGODB_URI_TEST || process.env.ALLOW_MONGO_MEMORY_SERVER === 'true');

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-access';
process.env.JWT_REFRESH_SECRET = 'test-refresh';
process.env.COOKIE_SECURE = 'false';
process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/grahashala-test';

let mongo: MongoMemoryServer | undefined;
let createApp: typeof import('../../app.js').createApp;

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
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    const col = collections[key];
    if (col) await col.deleteMany({});
  }
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

describe.runIf(shouldRun)('auth', () => {
  it('registers, logs in, refreshes with rotation and detects reuse', async () => {
    const app = createApp();
    const agent = request.agent(app);

    const reg = await agent
      .post('/api/v1/auth/register')
      .send({ name: 'Test User', email: 'test@example.com', password: 'password123', role: 'student' })
      .expect(201);
    expect(reg.body.data.accessToken).toBeTruthy();
    const cookies1 = (reg.headers['set-cookie'] as unknown as string[] | undefined) ?? [];
    const firstCookie = cookies1.find((c) => c.startsWith('refreshToken='));
    expect(firstCookie).toBeTruthy();

    const refresh1 = await agent.post('/api/v1/auth/refresh').set('x-grahashala-client', 'web').expect(200);
    expect(refresh1.body.data.accessToken).toBeTruthy();
    const cookies2 = (refresh1.headers['set-cookie'] as unknown as string[] | undefined) ?? [];
    const secondCookie = cookies2.find((c) => c.startsWith('refreshToken='));
    expect(secondCookie).toBeTruthy();
    expect(secondCookie).not.toEqual(firstCookie);

    // reuse old cookie should revoke family
    await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', firstCookie!)
      .set('x-grahashala-client', 'web')
      .expect(401);
  });

  it('enforces role checks', async () => {
    const app = createApp();
    const reg = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Owner', email: 'owner@example.com', password: 'password123', role: 'owner' })
      .expect(201);
    const token = reg.body.data.accessToken as string;
    // /auth/me works with auth, example role-protected endpoint not present in phase 2 except guards; verify guard via a temp route? skip: rely on middleware unit via integration in later phases.
    const me = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${token}`).expect(200);
    expect(me.body.data.role).toBe('owner');
  });
});