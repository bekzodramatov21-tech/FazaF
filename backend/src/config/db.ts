import mongoose from 'mongoose';

let mongoConnected = false;

export async function connectDatabase(): Promise<boolean> {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/fazaf';
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
    });
    mongoConnected = true;
    console.log(`[DB] MongoDB muvaffaqiyatli ulandi: ${uri.replace(/\/\/.*@/, '//***@')}`);
    return true;
  } catch (err) {
    mongoConnected = false;
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[DB] MongoDB ulanmadi (${message}). Lokal fallback rejimida ishlayapti.`);
    return false;
  }
}

export function isMongoConnected(): boolean {
  return mongoConnected && mongoose.connection.readyState === 1;
}
