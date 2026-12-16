export interface UserSettings {
  displayName: string;
  university: string;
  faculty: string;
  course: string;
  accentColor: 'indigo' | 'emerald' | 'rose' | 'amber' | 'sky' | 'crimson';
  bgTheme: 'midnight' | 'slate' | 'oled';
  language: 'uz' | 'en' | 'ru';
  aiStyle: 'concise' | 'academic' | 'friendly';
  defaultExport: 'docx' | 'pdf' | 'pptx';
  notifications: boolean;
}

export const DEFAULT_SETTINGS: UserSettings = {
  displayName: '',
  university: '',
  faculty: '',
  course: '1-kurs',
  accentColor: 'indigo',
  bgTheme: 'midnight',
  language: 'uz',
  aiStyle: 'academic',
  defaultExport: 'docx',
  notifications: true,
};

export const ACCENT_THEMES = [
  { id: 'indigo', name: 'Indigo & Binafsha', primary: '#6366f1', secondary: '#8b5cf6', preview: 'from-indigo-500 to-violet-600' },
  { id: 'emerald', name: 'Zumrad & Yashil', primary: '#10b981', secondary: '#14b8a6', preview: 'from-emerald-500 to-teal-600' },
  { id: 'rose', name: 'Atirgul & Pushti', primary: '#f43f5e', secondary: '#ec4899', preview: 'from-rose-500 to-pink-600' },
  { id: 'amber', name: 'Oltin & Apelsin', primary: '#f59e0b', secondary: '#ea580c', preview: 'from-amber-500 to-orange-600' },
  { id: 'sky', name: 'Osmon & Moviy', primary: '#0ea5e9', secondary: '#3b82f6', preview: 'from-sky-500 to-blue-600' },
  { id: 'crimson', name: 'Qizil & Yoqut', primary: '#ef4444', secondary: '#dc2626', preview: 'from-red-500 to-rose-700' },
] as const;

export const BG_THEMES = [
  { id: 'midnight', name: 'Tun (Midnight)', bg: '#070b14', surface: '#0f172a' },
  { id: 'slate', name: 'Kulrang (Slate)', bg: '#0f172a', surface: '#1e293b' },
  { id: 'oled', name: 'Qora (OLED)', bg: '#000000', surface: '#09090b' },
] as const;

export function applyThemeToDocument(settings: Partial<UserSettings>) {
  if (typeof document === 'undefined') return;
  const accent = ACCENT_THEMES.find((a) => a.id === settings.accentColor) || ACCENT_THEMES[0];
  const bg = BG_THEMES.find((b) => b.id === settings.bgTheme) || BG_THEMES[0];
  const root = document.documentElement;
  root.style.setProperty('--accent-primary', accent.primary);
  root.style.setProperty('--accent-secondary', accent.secondary);
  root.style.setProperty('--bg', bg.bg);
  root.style.setProperty('--surface', bg.surface);
  root.setAttribute('data-accent', accent.id);
}
