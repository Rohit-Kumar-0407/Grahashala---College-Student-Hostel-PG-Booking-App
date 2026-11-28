import { Router } from 'express';
import { getDbStatus } from '../config/db.js';

export const healthRouter = Router();

healthRouter.get('/health', async (_req, res) => {
  const db = await getDbStatus();
  const ok = db.connected;
  res.status(ok ? 200 : 503).json({
    data: {
      status: ok ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      db,
    },
  });
});
