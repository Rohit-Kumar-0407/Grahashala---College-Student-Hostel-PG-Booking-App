import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../lib/logger.js';

export interface DbStatus {
  configured: boolean;
  connected: boolean;
  replicaSet: boolean | null;
  message: string;
}

let lastDbError: string | null = null;

export async function connectDb(): Promise<DbStatus> {
  if (!env.MONGODB_URI) {
    return { configured: false, connected: false, replicaSet: null, message: 'MONGODB_URI not configured' };
  }

  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    lastDbError = null;
    const status = await getDbStatus();
    if (!status.replicaSet) {
      logger.warn('MongoDB connected but replica set not detected; transactions require a replica set');
    }
    return status;
  } catch (err) {
    lastDbError = err instanceof Error ? err.message : String(err);
    logger.error({ err }, 'MongoDB connection failed');
    return getDbStatus();
  }
}

export async function getDbStatus(): Promise<DbStatus> {
  const connected = mongoose.connection.readyState === 1;
  if (!connected) {
    return {
      configured: Boolean(env.MONGODB_URI),
      connected: false,
      replicaSet: null,
      message: lastDbError ?? 'Database not connected',
    };
  }

  try {
    const admin = mongoose.connection.db?.admin();
    const hello = (await admin?.command({ hello: 1 })) as { setName?: string } | undefined;
    const replicaSet = Boolean(hello?.setName);
    return {
      configured: true,
      connected: true,
      replicaSet,
      message: replicaSet ? `Connected (replica set: ${hello?.setName})` : 'Connected (replica set not detected)',
    };
  } catch (err) {
    return {
      configured: true,
      connected: true,
      replicaSet: null,
      message: err instanceof Error ? err.message : 'Connected, replica set check failed',
    };
  }
}

export async function disconnectDb(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
