export type Language = 'uz' | 'ru' | 'en';

export type WorkflowStep =
  | 'idle'
  | 'academic_type'
  | 'academic_topic'
  | 'academic_subject'
  | 'academic_pages'
  | 'academic_notes'
  | 'presentation_topic'
  | 'presentation_slides'
  | 'presentation_style'
  | 'tutor_chat'
  | 'notes_input'
  | 'audio_input'
  | 'translator_input'
  | 'research_input'
  | 'exam_subject'
  | 'skills_topic'
  | 'planner_add'
  | 'admin_broadcast';

export interface UserSession {
  step: WorkflowStep;
  data: Record<string, string | number | undefined>;
}

export interface BotUserProfile {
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
