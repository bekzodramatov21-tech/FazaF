import mongoose, { Schema, Document } from 'mongoose';
import type { Language } from '../../types';

export interface IBotUser extends Document {
  telegramId: number;
  username?: string;
  firstName: string;
  language: Language;
  createdAt: Date;
  stats: {
    documentsGenerated: number;
    aiRequests: number;
  };
  settings: {
    notificationsEnabled: boolean;
  };
}

const BotUserSchema = new Schema<IBotUser>({
  telegramId: { type: Number, required: true, unique: true, index: true },
  username: { type: String },
  firstName: { type: String, required: true },
  language: { type: String, enum: ['uz', 'ru', 'en'], default: 'uz' },
  createdAt: { type: Date, default: Date.now },
  stats: {
    documentsGenerated: { type: Number, default: 0 },
    aiRequests: { type: Number, default: 0 },
  },
  settings: {
    notificationsEnabled: { type: Boolean, default: true },
  },
});

export const BotUserModel =
  mongoose.models.BotUser || mongoose.model<IBotUser>('BotUser', BotUserSchema);
