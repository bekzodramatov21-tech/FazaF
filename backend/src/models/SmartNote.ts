import mongoose, { Schema, Document } from 'mongoose';

export interface IFlashcard {
  front: string;
  back: string;
}

export interface ISmartNote extends Document {
  userId: string;
  title: string;
  sourceName: string;
  shortSummary: string;
  detailedNotes: string;
  keyRules: string[];
  formulasAndTerms: { term: string; explanation: string }[];
  flashcards: IFlashcard[];
  reviewQuestions: string[];
  createdAt: Date;
}

const SmartNoteSchema = new Schema<ISmartNote>(
  {
    userId: { type: String, default: 'demo-student', index: true },
    title: { type: String, required: true },
    sourceName: { type: String, default: 'Matn' },
    shortSummary: { type: String, required: true },
    detailedNotes: { type: String, required: true },
    keyRules: [{ type: String }],
    formulasAndTerms: [{ term: String, explanation: String }],
    flashcards: [{ front: String, back: String }],
    reviewQuestions: [{ type: String }],
  },
  { timestamps: true }
);

export const SmartNoteModel = mongoose.model<ISmartNote>('SmartNote', SmartNoteSchema);
