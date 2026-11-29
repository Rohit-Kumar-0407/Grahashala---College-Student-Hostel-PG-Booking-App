import http from 'node:http';
import { createApp } from './app.js';
import { connectDb } from './config/db.js';
import { env, EnvValidationError, loadDotEnvFile, loadEnv } from './config/env.js';
import { logger } from './lib/logger.js';
import { initRealtime } from './lib/realtime.js';
import { expireStaleBookings } from './modules/bookings/booking.service.js';
import { runBookingReminderJobs } from './jobs/bookingReminders.js';

async function main() {
  loadDotEnvFile();
  loadEnv();
  const app = createApp();
  const server = http.createServer(app);
  initRealtime(server);
  const dbStatus = await connectDb();
  logger.info({ db: dbStatus }, 'Database status');
  if (dbStatus.connected) {
    setInterval(() => { expireStaleBookings().catch((err) => logger.warn({ err }, 'Booking expiry job failed')); }, 60_000);
    setInterval(() => { runBookingReminderJobs().catch((err) => logger.warn({ err }, 'Booking reminder job failed')); }, 15 * 60_000);
  }
  server.listen(env.PORT, () => logger.info({ port: env.PORT, env: env.NODE_ENV }, 'Grahashala API listening'));
}

main().catch((err) => {
  if (err instanceof EnvValidationError) { console.error(err.message); process.exit(1); }
  logger.fatal({ err }, 'Failed to start server');
  process.exit(1);
});
