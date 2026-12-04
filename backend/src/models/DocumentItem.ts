import mongoose, { Schema, Document } from 'mongoose';

export interface IDocumentSection {
  heading: string;
  content: string;
}

export interface IDocumentItem extends Document {
  userId: string;
  title: string;
  docType: 'referat' | 'kurs_ishi' | 'mustaqil_ish' | 'esse' | 'laboratoriya';
  topic: string;
  language: 'uz' | 'ru' | 'en';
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
      enum: ['referat', 'kurs_ishi', 'mustaqil_ish', 'esse', 'laboratoriya'],
      default: 'referat',
    },
    topic: { type: String, required: true },
    language: { type: String, enum: ['uz', 'ru', 'en'], default: 'uz' },
    outline: [{ type: String }],
    introduction: { type: String, default: '' },
    sections: [
      {
        heading: { type: String, required: true },
        content: { type: String, required: true },
      },
    ],
    conclusion: { type: String, default: '' },
    bibliography: [{ type: String }],
  },
  { timestamps: true }
);

export const DocumentItemModel = mongoose.model<IDocumentItem>('DocumentItem', DocumentItemSchema);
