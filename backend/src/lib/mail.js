import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from './logger.js';

let transporter;

function getTransporter() {
  if (transporter !== undefined) return transporter;
  if (!env.SMTP_HOST || !env.SMTP_PORT || !env.SMTP_FROM) {
    transporter = null;
    return transporter;
  }
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
  return transporter;
}

export async function sendMail({ to, subject, text }) {
  const t = getTransporter();
  if (!t) {
    logger.info({ to, subject, text }, 'Email disabled/unconfigured; logged to console');
    return { sent: false, reason: 'SMTP_NOT_CONFIGURED' };
  }
  await t.sendMail({ from: env.SMTP_FROM, to, subject, text });
  return { sent: true };
}
