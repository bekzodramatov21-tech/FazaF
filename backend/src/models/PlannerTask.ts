import mongoose, { Schema, Document } from 'mongoose';

export interface IPlannerTask extends Document {
  userId: string;
  title: string;
  subject: string;
  category: 'assignment' | 'exam' | 'schedule' | 'personal';
  priority: 'urgent_important' | 'not_urgent_important' | 'urgent_not_important' | 'neither';
  dueDate: string;
  dayOfWeek?: string;
  timeSlot?: string;
  room?: string;
  completed: boolean;
  createdAt: Date;
}

const PlannerTaskSchema = new Schema<IPlannerTask>(
  {
    userId: { type: String, default: 'demo-student', index: true },
    title: { type: String, required: true },
    subject: { type: String, default: 'Umumiy' },
    category: {
      type: String,
      enum: ['assignment', 'exam', 'schedule', 'personal'],
      default: 'assignment',
    },
    priority: {
      type: String,
      enum: ['urgent_important', 'not_urgent_important', 'urgent_not_important', 'neither'],
      default: 'urgent_important',
    },
    dueDate: { type: String, default: '' },
    dayOfWeek: { type: String },
    timeSlot: { type: String },
    room: { type: String },
    completed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const PlannerTaskModel = mongoose.model<IPlannerTask>('PlannerTask', PlannerTaskSchema);
