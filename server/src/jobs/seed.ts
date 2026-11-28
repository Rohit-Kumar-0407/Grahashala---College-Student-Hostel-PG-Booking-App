import { loadDotEnvFile } from '../config/env.js';
import { logger } from '../lib/logger.js';

loadDotEnvFile();

async function main() {
  if (process.env.NODE_ENV === 'production') {
    logger.error('Seed script is disabled in production');
    process.exit(1);
  }

  // Phase 1 skeleton: seed data will be implemented in later phases.
  logger.info('Seed skeleton executed. No data seeded in Phase 1.');
}

main().catch((err) => {
  logger.error({ err }, 'Seed failed');
  process.exit(1);
});
