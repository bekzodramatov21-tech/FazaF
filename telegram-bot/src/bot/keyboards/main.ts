import { InlineKeyboard } from 'grammy';

export function mainMenuKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text('📚 Academic Work', 'menu:academic')
    .text('🎨 Presentation Maker', 'menu:presentation')
    .row()
    .text('🧠 AI Personal Tutor', 'menu:tutor')
    .text('📝 Smart Notes', 'menu:notes')
    .row()
    .text('🎧 Audio Teacher', 'menu:audio')
    .text('📅 Student Planner', 'menu:planner')
    .row()
    .text('🌍 Translator', 'menu:translator')
    .text('🔬 Research Assistant', 'menu:research')
    .row()
    .text('🎯 Exam Preparation', 'menu:exam')
    .text('✨ Language & Skills', 'menu:skills')
    .row()
    .text('👤 My Profile', 'menu:profile')
    .text('📂 My Documents', 'menu:history')
    .row()
    .text('⚙️ Settings', 'menu:settings')
    .text('❓ Help & Support', 'menu:help');
}

export function backCancelKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text('🔙 Orqaga', 'action:back')
    .text('❌ Bekor qilish', 'action:cancel');
}

export function academicTypesKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text('📄 Referat', 'acad_type:referat')
    .text('📘 Kurs ishi', 'acad_type:kurs_ishi')
    .row()
    .text('📝 Mustaqil ish', 'acad_type:mustaqil_ish')
    .text('✍️ Akademik esse', 'acad_type:esse')
    .row()
    .text('🧪 Laboratoriya ishi', 'acad_type:laboratoriya')
    .text('🔬 Research paper', 'acad_type:research')
    .row()
    .text('🏠 Asosiy menyu', 'action:cancel');
}

export function presentationStylesKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text('Minimal', 'pres_style:Minimal')
    .text('Academic', 'pres_style:Academic')
    .row()
    .text('Modern', 'pres_style:Modern')
    .text('Business', 'pres_style:Business')
    .text('Creative', 'pres_style:Creative')
    .row()
    .text('❌ Bekor qilish', 'action:cancel');
}

export function languageKeyboard(): InlineKeyboard {
  return new InlineKeyboard()
    .text('🇺🇿 O‘zbekcha', 'lang:uz')
    .text('🇷🇺 Русский', 'lang:ru')
    .text('🇬🇧 English', 'lang:en')
    .row()
    .text('🏠 Asosiy menyu', 'action:cancel');
}
