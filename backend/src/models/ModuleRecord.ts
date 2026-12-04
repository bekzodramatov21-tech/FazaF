import mongoose, { Schema, Document } from 'mongoose';

export interface IModuleRecord extends Document {
  userId: string;
  moduleType: 'audio' | 'translator' | 'research' | 'skills';
  title: string;
  payload: Record<string, unknown>;
  createdAt: Date;
}

const ModuleRecordSchema = new Schema<IModuleRecord>(
  {
    userId: { type: String, default: 'demo-student', index: true },
    moduleType: {
      type: String,
      enum: ['audio', 'translator', 'research', 'skills'],
      required: true,
      index: true,
    },
    title: { type: String, required: true },
    payload: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

export const ModuleRecordModel = mongoose.model<IModuleRecord>('ModuleRecord', ModuleRecordSchema);
