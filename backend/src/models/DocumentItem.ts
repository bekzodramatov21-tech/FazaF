import mongoose, { Schema, Document } from 'mongoose';

export interface IDocumentSection {
  heading: string;
  content: string;
  imagePrompt?: string;
  imageUrl?: string;
}

export interface IDocumentItem extends Document {
  userId: string;
  title: string;
  docType: 'referat' | 'kurs_ishi' | 'mustaqil_ish' | 'esse' | 'laboratoriya' | 'maqola' | 'konspekt' | 'hisobot';
  topic: string;
  language: 'uz' | 'ru' | 'en';
  coverImageUrl?: string;
  outline: string[];
  introduction: string;
  sections: IDocumentSection[];
  conclusion: string;
  bibliography: string[];
  createdAt: Date;
}

const DocumentItemSchema = new Schema<IDocumentItem>(
  {
    userId: { type: String, default: 'demo-student', index: true },
    title: { type: String, required: true },
    docType: {
      type: String,
      enum: ['referat', 'kurs_ishi', 'mustaqil_ish', 'esse', 'laboratoriya', 'maqola', 'konspekt', 'hisobot'],
      default: 'referat',
    },
    topic: { type: String, required: true },
    language: { type: String, enum: ['uz', 'ru', 'en'], default: 'uz' },
    coverImageUrl: { type: String, default: '' },
    outline: [{ type: String }],
    introduction: { type: String, default: '' },
    sections: [
      {
        heading: { type: String, required: true },
        content: { type: String, required: true },
        imagePrompt: { type: String, default: '' },
        imageUrl: { type: String, default: '' },
      },
    ],
    conclusion: { type: String, default: '' },
    bibliography: [{ type: String }],
  },
  { timestamps: true }
);

export const DocumentItemModel = mongoose.model<IDocumentItem>('DocumentItem', DocumentItemSchema);
