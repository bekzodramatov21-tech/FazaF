import mongoose from 'mongoose';
import { logger } from '../utils/logger';

let connected = false;

export async function connectDatabase(uri?: string): Promise<boolean> {
  if (!uri) {
    logger.warn('MONGODB_URI berilmagan — lokal xotira fallback ishlatiladi');
    return false;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    connected = true;
    logger.info('MongoDB ulanishi muvaffaqiyatli');
    return true;
  } catch (err) {
    logger.warn({ err }, 'MongoDB ulanmadi — lokal xotira fallback ishlatiladi');
    return false;
  }
}

export function isDbConnected(): boolean {
  return connected && mongoose.connection.readyState === 1;
}
