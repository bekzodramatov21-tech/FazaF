export type AppLang = 'uz' | 'en' | 'ru';

export const UI_TEXTS: Record<
  AppLang,
  {
    platformSubtitle: string;
    nav: {
      home: string;
      assistant: string;
      documents: string;
      presentations: string;
      exams: string;
      audio: string;
      notes: string;
      tutor: string;
      planner: string;
      translator: string;
      research: string;
      skills: string;
      settings: string;
    };
    settingsTitle: string;
    settingsSubtitle: string;
    save: string;
    reset: string;
    savedMsg: string;
  }
> = {
  uz: {
    platformSubtitle: 'Talabalar Platformasi',
    nav: {
      home: 'Bosh sahifa',
      assistant: 'AI Yordamchi (ChatGPT)',
      documents: '1. AI Document Creator',
      presentations: '2. AI Presentation Maker',
      exams: '3. AI Exam Preparation',
      audio: '4. AI Audio Teacher',
      notes: '5. AI Smart Notes',
      tutor: '6. AI Personal Tutor',
      planner: '7. AI Student Planner',
      translator: '8. AI Translator',
      research: '9. AI Research Assistant',
      skills: '10. AI Language & Skills',
      settings: 'Profil va Sozlamalar',
    },
    settingsTitle: 'Profil va Sozlamalar',
    settingsSubtitle: 'Shaxsiy profilingiz, UI ranglari, AI sozlamalari va FazaF PRO obunasi',
    save: 'Saqlash',
    reset: 'Tiklash',
    savedMsg: 'Sozlamalar muvaffaqiyatli saqlandi!',
  },
  en: {
    platformSubtitle: 'Student AI Platform',
    nav: {
      home: 'Home',
      assistant: 'AI Assistant (ChatGPT)',
      documents: '1. AI Document Creator',
      presentations: '2. AI Presentation Maker',
      exams: '3. AI Exam Preparation',
      audio: '4. AI Audio Teacher',
      notes: '5. AI Smart Notes',
      tutor: '6. AI Personal Tutor',
      planner: '7. AI Student Planner',
      translator: '8. AI Translator',
      research: '9. AI Research Assistant',
      skills: '10. AI Language & Skills',
      settings: 'Profile & Settings',
    },
    settingsTitle: 'Profile & Settings',
    settingsSubtitle: 'Your personal profile, UI themes, AI preferences and FazaF PRO subscription',
    save: 'Save',
    reset: 'Reset',
    savedMsg: 'Settings saved successfully!',
  },
  ru: {
    platformSubtitle: 'Платформа для студентов',
    nav: {
      home: 'Главная',
      assistant: 'AI Помощник (ChatGPT)',
      documents: '1. AI Создание документов',
      presentations: '2. AI Презентации',
      exams: '3. AI Подготовка к экзаменам',
      audio: '4. AI Аудио учитель',
      notes: '5. AI Умные заметки',
      tutor: '6. AI Личный репетитор',
      planner: '7. AI Планировщик',
      translator: '8. AI Переводчик',
      research: '9. AI Исследователь',
      skills: '10. AI Языки и навыки',
      settings: 'Профиль и Настройки',
    },
    settingsTitle: 'Профиль и Настройки',
    settingsSubtitle: 'Ваш профиль, цвета интерфейса, настройки AI и подписка FazaF PRO',
    save: 'Сохранить',
    reset: 'Сбросить',
    savedMsg: 'Настройки успешно сохранены!',
  },
};
