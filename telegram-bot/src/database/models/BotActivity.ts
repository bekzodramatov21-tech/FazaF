import mongoose, { Schema, Document } from 'mongoose';

export interface IBotActivity extends Document {
  telegramId: number;
  action: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const BotActivitySchema = new Schema<IBotActivity>({
  telegramId: { type: Number, required: true, index: true },
  action: { type: String, required: true },
  metadata: { type: Schema.Types.Mixed },
  createdAt: { type: Date, default: Date.now, index: true },
});

export const BotActivityModel =
  mongoose.models.BotActivity ||
  mongoose.model<IBotActivity>('BotActivity', BotActivitySchema);
