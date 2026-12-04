import mongoose, { Schema, Document } from 'mongoose';

export interface IExamQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topicTag: string;
}

export interface IExamSession extends Document {
  userId: string;
  title: string;
  subject: string;
  examType: 'oraliq' | 'yakuniy' | 'amaliy';
  totalQuestions: number;
  durationMinutes: number;
  questions: IExamQuestion[];
  userAnswers: Record<string, number>;
  score?: number;
  weakTopics: string[];
  studyPlan: string[];
  completed: boolean;
  createdAt: Date;
}

const ExamSessionSchema = new Schema<IExamSession>(
  {
    userId: { type: String, default: 'demo-student', index: true },
    title: { type: String, required: true },
    subject: { type: String, required: true },
    examType: { type: String, enum: ['oraliq', 'yakuniy', 'amaliy'], default: 'oraliq' },
    totalQuestions: { type: Number, default: 20 },
    durationMinutes: { type: Number, default: 30 },
    questions: [
      {
        id: Number,
        question: String,
        options: [String],
        correctIndex: Number,
        explanation: String,
        topicTag: String,
      },
    ],
    userAnswers: { type: Schema.Types.Mixed, default: {} },
    score: { type: Number },
    weakTopics: [{ type: String }],
    studyPlan: [{ type: String }],
    completed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const ExamSessionModel = mongoose.model<IExamSession>('ExamSession', ExamSessionSchema);
