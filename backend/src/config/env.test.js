import { describe, expect, it } from 'vitest';
import { EnvValidationError, loadEnv } from './env.js';

describe('loadEnv', () => {
  it('fails fast when required keys are missing', () => {
    expect(() => loadEnv({})).toThrow(EnvValidationError);
  });
  it('treats empty strings as unset', () => {
    expect(() => loadEnv({ MONGODB_URI: '', JWT_ACCESS_SECRET: '', JWT_REFRESH_SECRET: '' })).toThrow(/MONGODB_URI/);
  });
  it('loads with required keys present', () => {
    const env = loadEnv({ MONGODB_URI: 'mongodb://localhost:27017/g', JWT_ACCESS_SECRET: 'a', JWT_REFRESH_SECRET: 'b' });
    expect(env.PORT).toBe(5000);
    expect(env.NODE_ENV).toBe('development');
  });
  it('requires CLIENT_URL in production', () => {
    expect(() => loadEnv({ NODE_ENV: 'production', MONGODB_URI: 'mongodb://x', JWT_ACCESS_SECRET: 'a', JWT_REFRESH_SECRET: 'b' })).toThrow(/CLIENT_URL/);
  });
});
