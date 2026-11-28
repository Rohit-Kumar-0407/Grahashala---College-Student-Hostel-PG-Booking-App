import { logger } from './logger.js';

export async function sendEmail(input: { to: string; subject: string; text: string; html?: string }) {
  const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_FROM);
  if (!hasSmtp) {
    logger.info({ email: input }, 'SMTP not configured; email printed to console');
    return { delivered: false, mode: 'console' as const };
  }
  // SMTP transport can be added in a later hardening pass; default remains safe/no-secret.
  logger.warn({ to: input.to, subject: input.subject }, 'SMTP config present but transport not implemented in Phase 2');
  return { delivered: false, mode: 'unimplemented' as const };
}