import { logger } from './logger.js';

export async function sendEmail({ to, subject, text, html }) {
  const hasSmtp = Boolean(process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_FROM);
  if (!hasSmtp) {
    logger.info({ email: { to, subject, text, html } }, 'SMTP not configured; email printed to console');
    return { delivered: false, mode: 'console' };
  }
  logger.warn({ to, subject }, 'SMTP config present but transport not implemented yet');
  return { delivered: false, mode: 'unimplemented' };
}
