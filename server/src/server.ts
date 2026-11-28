import { createApp } from './app.js';
import { connectDb } from './config/db.js';
import { env, EnvValidationError, loadDotEnvFile, loadEnv } from './config/env.js';
import { logger } from './lib/logger.js';

async function main() {
  loadDotEnvFile();
  loadEnv(); // fail fast with clear message for required keys

  const app = createApp();
  const dbStatus = await connectDb();
  logger.info({ db: dbStatus }, 'Database status');

  app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'Grahashala API listening');
  });
}

main().catch((err) => {
  if (err instanceof EnvValidationError) {
    console.error(err.message);
    process.exit(1);
  }
  logger.fatal({ err }, 'Failed to start server');
  process.exit(1);
});
