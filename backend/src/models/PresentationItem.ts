import mongoose, { Schema, Document } from 'mongoose';

export type PresentationTheme =
  | 'indigo'
  | 'emerald'
  | 'slate'
  | 'amber'
  | 'ocean'
  | 'crimson'
  | 'lavender'
  | 'forest';

export interface ISlide {
  slideNumber: number;
  title: string;
  bullets: string[];
  speakerNotes: string;
  visualSuggestion: string;
  imageUrl?: string;
  layout?: 'cover' | 'split-right' | 'split-left' | 'cards' | 'closing';
}

export interface IPresentationItem extends Document {
  userId: string;
  topic: string;
  slideCount: number;
  theme: PresentationTheme;
  slides: ISlide[];
  speechScript: string;
  createdAt: Date;
}

const PresentationItemSchema = new Schema<IPresentationItem>(
  {
    userId: { type: String, default: 'demo-student', index: true },
    topic: { type: String, required: true },
    slideCount: { type: Number, default: 10 },
    theme: {
      type: String,
      enum: ['indigo', 'emerald', 'slate', 'amber', 'ocean', 'crimson', 'lavender', 'forest'],
      default: 'indigo',
    },
    slides: [
      {
        slideNumber: Number,
        title: String,
        bullets: [String],
        speakerNotes: String,
        visualSuggestion: String,
        imageUrl: String,
        layout: String,
      },
    ],
    speechScript: { type: String, default: '' },
  },
  { timestamps: true }
);

export const PresentationItemModel = mongoose.model<IPresentationItem>(
  'PresentationItem',
  PresentationItemSchema
);
