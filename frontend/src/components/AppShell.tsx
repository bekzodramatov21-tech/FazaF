'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PwaInstallButton } from './PwaInstallButton';
import {
  FileText,
  Presentation,
  Target,
  Headphones,
  NotebookPen,
  GraduationCap,
  CalendarDays,
  Languages,
  Microscope,
  Sparkles,
  LayoutDashboard,
  Database,
  Cpu,
  Menu,
  X,
  Bot,
  LogIn,
  LogOut,
  Settings,
  Crown,
} from 'lucide-react';
import { apiFetch, API_URL, getUserStorageKey, HealthInfo } from '@/lib/api';
import { applyThemeToDocument } from '@/lib/theme';
import { AppLang, UI_TEXTS } from '@/lib/i18n';

const NAV_ITEMS = [
  { href: '/', label: 'Bosh sahifa', icon: LayoutDashboard },
  { href: '/assistant', label: 'AI Yordamchi (ChatGPT)', icon: Bot },
  { href: '/documents', label: '1. AI Document Creator', icon: FileText },
  { href: '/presentations', label: '2. AI Presentation Maker', icon: Presentation },
  { href: '/exams', label: '3. AI Exam Preparation', icon: Target },
  { href: '/audio', label: '4. AI Audio Teacher', icon: Headphones },
  { href: '/notes', label: '5. AI Smart Notes', icon: NotebookPen },
  { href: '/tutor', label: '6. AI Personal Tutor', icon: GraduationCap },
  { href: '/planner', label: '7. AI Student Planner', icon: CalendarDays },
  { href: '/translator', label: '8. AI Translator', icon: Languages },
  { href: '/research', label: '9. AI Research Assistant', icon: Microscope },
  { href: '/skills', label: '10. AI Language & Skills', icon: Sparkles },
  { href: '/settings', label: 'Profil va Sozlamalar', icon: Settings },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<{ name: string; email: string; avatar?: string } | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [lang, setLang] = useState<AppLang>('uz');

  useEffect(() => {
    apiFetch<HealthInfo>('/health')
      .then(setHealth)
      .catch(() => setHealth(null));
    const syncUserAndTheme = () => {
      try {
        const saved = localStorage.getItem('fazaf_user');
        if (saved) setUser(JSON.parse(saved));
        const rawSettings = localStorage.getItem(getUserStorageKey('fazaf_settings'));
        if (rawSettings) {
          const parsed = JSON.parse(rawSettings);
          applyThemeToDocument(parsed);
          if (parsed.language && ['uz', 'en', 'ru'].includes(parsed.language)) {
            setLang(parsed.language);
          }
        }
        setIsPro(localStorage.getItem(getUserStorageKey('fazaf_pro')) === 'true');
      } catch {
        // ignore
      }
    };
    syncUserAndTheme();
    setAuthChecked(true);
    window.addEventListener('fazaf-settings-updated', syncUserAndTheme);
    return () => window.removeEventListener('fazaf-settings-updated', syncUserAndTheme);
  }, []);

  const t = UI_TEXTS[lang] || UI_TEXTS.uz;
  const navItems = [
    { href: '/', label: t.nav.home, icon: LayoutDashboard },
    { href: '/assistant', label: t.nav.assistant, icon: Bot },
    { href: '/documents', label: t.nav.documents, icon: FileText },
    { href: '/presentations', label: t.nav.presentations, icon: Presentation },
    { href: '/exams', label: t.nav.exams, icon: Target },
    { href: '/audio', label: t.nav.audio, icon: Headphones },
    { href: '/notes', label: t.nav.notes, icon: NotebookPen },
    { href: '/tutor', label: t.nav.tutor, icon: GraduationCap },
    { href: '/planner', label: t.nav.planner, icon: CalendarDays },
    { href: '/translator', label: t.nav.translator, icon: Languages },
    { href: '/research', label: t.nav.research, icon: Microscope },
    { href: '/skills', label: t.nav.skills, icon: Sparkles },
    { href: '/settings', label: t.nav.settings, icon: Settings },
  ];

  const SidebarContent = (
    <div className="flex flex-col h-full bg-slate-950/95 border-r border-slate-800/80 w-72">
      <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg"
            style={{ background: 'linear-gradient(135deg, var(--accent-primary, #6366f1), var(--accent-secondary, #8b5cf6))' }}
          >
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="font-bold text-lg tracking-tight text-white">FazaF AI</div>
            <div className="text-[11px] text-slate-400">{t.platformSubtitle}</div>
          </div>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          aria-label="Menyuni yopish"
          className="lg:hidden p-1.5 text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          if (pathname === '/auth/callback') {
    return <>{children}</>;
  }

  if (authChecked && !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#070b14] text-slate-100 p-6">
        <div className="w-full max-w-md rounded-3xl bg-slate-900/80 border border-slate-800 p-8 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <GraduationCap className="w-8 h-8 text-white" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-white">FazaF AI Platformasiga xush kelibsiz</h1>
            <p className="text-sm text-slate-400">
              Platformadan foydalanish uchun Google hisobingiz orqali tizimga kiring.
            </p>
          </div>
          <a
            href={
              typeof window !== 'undefined'
                ? `${API_URL}/auth/google?redirect=${encodeURIComponent(window.location.origin)}`
                : `${API_URL}/auth/google`
            }
            className="w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-2xl bg-white text-slate-900 hover:bg-slate-100 font-semibold text-sm transition shadow-lg"
          >
            <LogIn className="w-4 h-4" />
            Google bilan kirish
          </a>
        </div>
      </div>
    );
  }

  return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/80 border border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-indigo-400' : 'text-slate-500'}`} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800/80 space-y-2 text-xs bg-slate-900/40">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-slate-400">
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            Baza:
          </span>
          <span
            className={`px-2 py-0.5 rounded-full font-medium ${
              health?.database === 'mongodb'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : health
                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                : 'bg-rose-500/15 text-rose-300'
            }`}
          >
            {health?.database === 'mongodb'
              ? 'MongoDB Ulangan'
              : health
              ? 'Local Fallback'
              : 'Offline'}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-slate-400">
            <Cpu className="w-3.5 h-3.5 text-indigo-400" />
            AI Engine:
          </span>
          <span className="text-slate-300 font-mono text-[11px] truncate max-w-[130px]">
            {health?.ai?.provider || '...'}
          </span>
        </div>

        {user ? (
          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">{user.name}</div>
              <div className="text-[10px] text-slate-400 truncate">{user.email}</div>
            </div>
            <button
              onClick={() => {
                localStorage.removeItem('fazaf_token');
                localStorage.removeItem('fazaf_user');
                setUser(null);
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
              title="Chiqish"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <a
            href={
              typeof window !== 'undefined'
                ? `${API_URL}/auth/google?redirect=${encodeURIComponent(window.location.origin)}`
                : `${API_URL}/auth/google`
            }
            className="mt-2 w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white text-slate-900 hover:bg-slate-100 font-semibold text-xs transition"
          >
            <LogIn className="w-3.5 h-3.5" />
            Google bilan kirish
          </a>
        )}
        <div className="mt-3">
          <PwaInstallButton />
        </div>
      </div>
    </div>
  );

  if (pathname === '/auth/callback') {
    return <>{children}</>;
  }

  if (authChecked && !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#070b14] text-slate-100 p-6">
        <div className="w-full max-w-md rounded-3xl bg-slate-900/80 border border-slate-800 p-8 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <GraduationCap className="w-8 h-8 text-white" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-white">FazaF AI Platformasiga xush kelibsiz</h1>
            <p className="text-sm text-slate-400">
              Platformadan foydalanish uchun Google hisobingiz orqali tizimga kiring.
            </p>
          </div>
          <a
            href={
              typeof window !== 'undefined'
                ? `${API_URL}/auth/google?redirect=${encodeURIComponent(window.location.origin)}`
                : `${API_URL}/auth/google`
            }
            className="w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-2xl bg-white text-slate-900 hover:bg-slate-100 font-semibold text-sm transition shadow-lg"
          >
            <LogIn className="w-4 h-4" />
            Google bilan kirish
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[var(--bg)] text-slate-100 transition-colors duration-300">
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">{SidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 h-full">{SidebarContent}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 bg-slate-950/90 backdrop-blur-md border-b border-slate-800 px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Menyuni ochish"
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-bold text-white">FazaF AI Platform</span>
          <div className="w-9" />
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
