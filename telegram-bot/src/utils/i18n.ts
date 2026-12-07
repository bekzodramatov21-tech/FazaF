import type { Language } from '../types';

const MESSAGES: Record<Language, Record<string, string>> = {
  uz: {
    welcome:
      "Assalomu alaykum! 👋\n\nEduMind AI platformasiga xush kelibsiz!\n\nMen sizning shaxsiy AI ta'lim yordamchingizman.\n\nMen orqali akademik ishlar tayyorlash, prezentatsiya yaratish, fanlarni o'rganish, tarjima qilish va boshqa ko'plab imkoniyatlardan foydalanishingiz mumkin.",
    main_menu: '🏠 Asosiy menyu — kerakli bo‘limni tanlang:',
    cancelled: '❌ Amal bekor qilindi. Asosiy menyuga qaytdingiz.',
    processing: '⏳ AI ishlamoqda, biroz kuting...',
    error_generic: '⚠️ Xatolik yuz berdi. Iltimos, birozdan so‘ng qayta urinib ko‘ring.',
    maintenance: '🛠 Botda texnik ishlar olib borilmoqda. Tez orada qaytamiz!',
    unauthorized: '⛔ Sizda bu buyruqdan foydalanish huquqi yo‘q.',
    lang_updated: '✅ Til muvaffaqiyatli o‘zgartirildi: O‘zbekcha',
  },
  ru: {
    welcome:
      'Здравствуйте! 👋\n\nДобро пожаловать на платформу EduMind AI!\n\nЯ ваш персональный AI-помощник в обучении.\n\nВы можете создавать академические работы, презентации, изучать предметы, переводить тексты и многое другое.',
    main_menu: '🏠 Главное меню — выберите нужный раздел:',
    cancelled: '❌ Действие отменено. Вы вернулись в главное меню.',
    processing: '⏳ AI обрабатывает запрос, подождите...',
    error_generic: '⚠️ Произошла ошибка. Пожалуйста, попробуйте позже.',
    maintenance: '🛠 Ведутся технические работы. Скоро вернемся!',
    unauthorized: '⛔ У вас нет прав для этой команды.',
    lang_updated: '✅ Язык успешно изменен: Русский',
  },
  en: {
    welcome:
      'Hello! 👋\n\nWelcome to EduMind AI!\n\nI am your personal AI education assistant.\n\nYou can create academic papers, presentations, study subjects, translate texts, and much more.',
    main_menu: '🏠 Main Menu — choose a module:',
    cancelled: '❌ Action cancelled. Returned to main menu.',
    processing: '⏳ AI is working, please wait...',
    error_generic: '⚠️ An error occurred. Please try again later.',
    maintenance: '🛠 Maintenance in progress. We will be back soon!',
    unauthorized: '⛔ You do not have permission to use this command.',
    lang_updated: '✅ Language updated: English',
  },
};

export function t(lang: Language, key: string): string {
  return MESSAGES[lang]?.[key] ?? MESSAGES.uz[key] ?? key;
}
