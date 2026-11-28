import { describe, expect, it } from 'vitest';
import { EnvValidationError, loadEnv } from './env.js';

const baseRequired = {
  MONGODB_URI: 'mongodb://localhost:27017/grahashala',
  JWT_ACCESS_SECRET: 'access-secret',
  JWT_REFRESH_SECRET: 'refresh-secret',
};

describe('loadEnv', () => {
  it('fails fast when required keys are missing', () => {
    expect(() => loadEnv({})).toThrow(EnvValidationError);
    expect(() => loadEnv({})).toThrow(/MONGODB_URI/);
    expect(() => loadEnv({ MONGODB_URI: 'x' })).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('treats empty strings as unset for optional values and applies defaults', () => {
    const env = loadEnv({
      ...baseRequired,
      PORT: '',
      NODE_ENV: '',
      BED_HOLD_MINUTES: '',
      REQUIRE_STUDENT_VERIFICATION: '',
      SMTP_HOST: '',
    });

    expect(env.PORT).toBe(5000);
    expect(env.NODE_ENV).toBe('development');
    expect(env.BED_HOLD_MINUTES).toBe(15);
    expect(env.REQUIRE_STUDENT_VERIFICATION).toBe(true);
    expect(env.SMTP_HOST).toBeUndefined();
  });

  it('requires CLIENT_URL in production', () => {
    expect(() =>
      loadEnv({
        ...baseRequired,
        NODE_ENV: 'production',
        CLIENT_URL: '',
      }),
    ).toThrow(/CLIENT_URL/);
  });

  it('accepts valid production config', () => {
    const env = loadEnv({
      ...baseRequired,
      NODE_ENV: 'production',
      CLIENT_URL: 'https://grahashala.example.com',
    });
    expect(env.NODE_ENV).toBe('production');
    expect(env.CLIENT_URL).toBe('https://grahashala.example.com');
  });
});
