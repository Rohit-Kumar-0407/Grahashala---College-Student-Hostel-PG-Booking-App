import crypto from 'node:crypto';

export function sha256(value) { return crypto.createHash('sha256').update(value).digest('hex'); }
export function randomToken(bytes = 32) { return crypto.randomBytes(bytes).toString('hex'); }
export function addDays(date, days) { const out = new Date(date); out.setDate(out.getDate() + days); return out; }
