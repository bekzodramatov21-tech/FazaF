import mongoose, { Schema, Document } from 'mongoose';

export interface ITutorMessage {
  role: 'user' | 'assistant';
  content: string;
  createdAt: Date;
}

export interface ITutorChat extends Document {
  userId: string;
  title: string;
  subject: string;
  language: 'uz' | 'ru' | 'en';
  messages: ITutorMessage[];
  createdAt: Date;
}

const TutorChatSchema = new Schema<ITutorChat>(
  {
    userId: { type: String, default: 'demo-student', index: true },
    title: { type: String, required: true },
    subject: { type: String, default: 'Matematika' },
    language: { type: String, enum: ['uz', 'ru', 'en'], default: 'uz' },
    messages: [
      {
        role: { type: String, enum: ['user', 'assistant'], required: true },
        content: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export const TutorChatModel = mongoose.model<ITutorChat>('TutorChat', TutorChatSchema);
