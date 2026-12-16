'use client';

import React, { useEffect, useState } from 'react';
import {
  User,
  Palette,
  Sliders,
  Crown,
  Check,
  Sparkles,
  Save,
  RotateCcw,
  ShieldCheck,
  Bell,
  Globe,
  FileDown,
} from 'lucide-react';
import { getUserStorageKey } from '@/lib/api';
import {
  ACCENT_THEMES,
  applyThemeToDocument,
  BG_THEMES,
  DEFAULT_SETTINGS,
  UserSettings,
} from '@/lib/theme';

export default function SettingsPage() {
  const [user, setUser] = useState<{ name: string; email: string; avatar?: string } | null>(null);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [isPro, setIsPro] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    try {
      const rawUser = localStorage.getItem('fazaf_user');
      if (rawUser) {
        const u = JSON.parse(rawUser);
        setUser(u);
      }
      const rawSettings = localStorage.getItem(getUserStorageKey('fazaf_settings'));
      if (rawSettings) {
        const parsed = { ...DEFAULT_SETTINGS, ...JSON.parse(rawSettings) };
        setSettings(parsed);
        applyThemeToDocument(parsed);
      }
      const proVal = localStorage.getItem(getUserStorageKey('fazaf_pro'));
      setIsPro(proVal === 'true');
    } catch {
      // ignore
    }
  }, []);

  const handleSave = () => {
    localStorage.setItem(getUserStorageKey('fazaf_settings'), JSON.stringify(settings));
    applyThemeToDocument(settings);
    if (user && settings.displayName.trim()) {
      const updatedUser = { ...user, name: settings.displayName.trim() };
      localStorage.setItem('fazaf_user', JSON.stringify(updatedUser));
      setUser(updatedUser);
    }
    window.dispatchEvent(new Event('fazaf-settings-updated'));
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    localStorage.setItem(getUserStorageKey('fazaf_settings'), JSON.stringify(DEFAULT_SETTINGS));
    applyThemeToDocument(DEFAULT_SETTINGS);
    window.dispatchEvent(new Event('fazaf-settings-updated'));
  };

  const togglePro = () => {
    const next = !isPro;
    setIsPro(next);
    localStorage.setItem(getUserStorageKey('fazaf_pro'), String(next));
    window.dispatchEvent(new Event('fazaf-settings-updated'));
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
            <Sliders className="w-7 h-7 text-indigo-400" />
            Profil va Sozlamalar
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Shaxsiy profilingiz, UI ranglari, AI sozlamalari va FazaF PRO obunasi
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 text-sm font-medium transition border border-slate-700"
          >
            <RotateCcw className="w-4 h-4" />
            Tiklash
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition shadow-lg shadow-indigo-500/25"
          >
            <Save className="w-4 h-4" />
            Saqlash
          </button>
        </div>
      </div>

      {savedToast && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2">
          <Check className="w-4 h-4" />
          Sozlamalar muvaffaqiyatli saqlandi!
        </div>
      )}

      {/* 1. Shaxsiy Profil */}
      <section className="rounded-3xl bg-slate-900/70 border border-slate-800 p-6 space-y-5">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
          <User className="w-5 h-5 text-indigo-400" />
          <h2 className="text-lg font-semibold text-white">Shaxsiy Profil</h2>
          {isPro && (
            <span className="ml-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold">
              <Crown className="w-3.5 h-3.5" /> PRO
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          {user?.avatar ? (
            <img src={user.avatar} alt={user.name} className="w-16 h-16 rounded-2xl object-cover border border-slate-700" />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-2xl font-bold text-indigo-300">
              {(user?.name || 'T').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <div className="text-base font-semibold text-white">{user?.name || 'Talaba'}</div>
            <div className="text-sm text-slate-400">{user?.email || 'Google hisob ulanmagan'}</div>
            <div className="text-xs text-emerald-400 mt-1 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Ma&apos;lumotlar ushbu Google hisob uchun alohida saqlanadi
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Ko&apos;rinadigan ism</label>
            <input
              type="text"
              value={settings.displayName}
              onChange={(e) => setSettings({ ...settings, displayName: e.target.value })}
              placeholder={user?.name || 'Ismingiz'}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Universitet / OTM</label>
            <input
              type="text"
              value={settings.university}
              onChange={(e) => setSettings({ ...settings, university: e.target.value })}
              placeholder="Masalan: TATU, O'zMU..."
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Fakultet / Yo&apos;nalish</label>
            <input
              type="text"
              value={settings.faculty}
              onChange={(e) => setSettings({ ...settings, faculty: e.target.value })}
              placeholder="Masalan: Dasturiy injiniring"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">Kurs</label>
            <select
              value={settings.course}
              onChange={(e) => setSettings({ ...settings, course: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500"
            >
              <option value="1-kurs">1-kurs</option>
              <option value="2-kurs">2-kurs</option>
              <option value="3-kurs">3-kurs</option>
              <option value="4-kurs">4-kurs</option>
              <option value="Magistratura">Magistratura</option>
              <option value="Abituriyent">Abituriyent</option>
            </select>
          </div>
        </div>
      </section>

      {/* 2. UI Rangi va Mavzu */}
      <section className="rounded-3xl bg-slate-900/70 border border-slate-800 p-6 space-y-5">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
          <Palette className="w-5 h-5 text-indigo-400" />
          <h2 className="text-lg font-semibold text-white">UI Rangi va Dizayn</h2>
        </div>

        <div className="space-y-3">
          <label className="block text-xs font-medium text-slate-400">Asosiy aksent rangi</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {ACCENT_THEMES.map((t) => {
              const active = settings.accentColor === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    const next = { ...settings, accentColor: t.id };
                    setSettings(next);
                    applyThemeToDocument(next);
                  }}
                  className={`flex items-center gap-3 p-3 rounded-2xl border text-left transition ${
                    active
                      ? 'bg-slate-800/90 border-white/40 ring-2 ring-indigo-500/40'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${t.preview} shrink-0`} />
                  <span className="text-xs font-medium text-slate-200">{t.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <label className="block text-xs font-medium text-slate-400">Orqa fon uslubi</label>
          <div className="grid grid-cols-3 gap-3">
            {BG_THEMES.map((b) => {
              const active = settings.bgTheme === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    const next = { ...settings, bgTheme: b.id };
                    setSettings(next);
                    applyThemeToDocument(next);
                  }}
                  className={`p-3 rounded-2xl border text-center transition ${
                    active
                      ? 'bg-slate-800 border-white/40'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div
                    className="w-full h-6 rounded-lg mb-2 border border-slate-700"
                    style={{ backgroundColor: b.bg }}
                  />
                  <span className="text-xs font-medium text-slate-200">{b.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Qo'shimcha Sozlamalar */}
      <section className="rounded-3xl bg-slate-900/70 border border-slate-800 p-6 space-y-5">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
          <Sparkles className="w-5 h-5 text-indigo-400" />
          <h2 className="text-lg font-semibold text-white">AI va Platforma Sozlamalari</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-400 mb-1.5">
              <Globe className="w-3.5 h-3.5" /> Asosiy til
            </label>
            <select
              value={settings.language}
              onChange={(e) => setSettings({ ...settings, language: e.target.value as UserSettings['language'] })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm"
            >
              <option value="uz">O&apos;zbekcha</option>
              <option value="en">English</option>
              <option value="ru">Русский</option>
            </select>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-400 mb-1.5">
              <Sparkles className="w-3.5 h-3.5" /> AI javob uslubi
            </label>
            <select
              value={settings.aiStyle}
              onChange={(e) => setSettings({ ...settings, aiStyle: e.target.value as UserSettings['aiStyle'] })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm"
            >
              <option value="academic">Batafsil akademik</option>
              <option value="concise">Qisqa va lo&apos;nda</option>
              <option value="friendly">Do&apos;stona va tushunarli</option>
            </select>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-400 mb-1.5">
              <FileDown className="w-3.5 h-3.5" /> Eksport formati
            </label>
            <select
              value={settings.defaultExport}
              onChange={(e) => setSettings({ ...settings, defaultExport: e.target.value as UserSettings['defaultExport'] })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm"
            >
              <option value="docx">Word (.docx)</option>
              <option value="pdf">PDF (.pdf)</option>
              <option value="pptx">PowerPoint (.pptx)</option>
            </select>
          </div>
        </div>

        <label className="flex items-center justify-between p-4 rounded-2xl bg-slate-950/60 border border-slate-800 cursor-pointer">
          <div className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-slate-400" />
            <div>
              <div className="text-sm font-medium text-white">Bildirishnomalar va eslatmalar</div>
              <div className="text-xs text-slate-400">Imtihon va vazifalar muddati yaqinlashganda eslatish</div>
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.notifications}
            onChange={(e) => setSettings({ ...settings, notifications: e.target.checked })}
            className="w-5 h-5 accent-indigo-500 rounded"
          />
        </label>
      </section>

      {/* 4. FazaF PRO Versiya */}
      <section className="rounded-3xl bg-gradient-to-br from-indigo-950/80 via-slate-900 to-amber-950/30 border border-amber-500/30 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center">
              <Crown className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                FazaF PRO
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Chegirma!
                </span>
              </h2>
              <p className="text-sm text-slate-300">
                Barcha AI modullarini boshqaruvchi aqlli yordamchi va kengaytirilgan limitlar
              </p>
            </div>
          </div>

          <div className="text-right">
            <div className="text-xs text-slate-400 line-through">49,000 so&apos;m / oy</div>
            <div className="text-2xl font-extrabold text-amber-400">29,000 so&apos;m <span className="text-xs font-normal text-slate-300">/ oyiga</span></div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-200">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            AI Yordamchi orqali barcha 10 ta AI ni avtomatik ishlatish
          </div>
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            Chat va hujjatlarda rasm yuklash limiti 7 tagacha
          </div>
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            Prezentatsiya va Referatlarni AI Yordamchidan to&apos;g&apos;ridan-to&apos;g&apos;ri yaratish
          </div>
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            Yuqori tezlikdagi PRO AI modellari va ko&apos;paytirilgan limitlar
          </div>
        </div>

        <div className="pt-2">
          {isPro ? (
            <button
              type="button"
              onClick={togglePro}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl font-semibold text-sm transition flex items-center justify-center gap-2 bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30"
            >
              <Crown className="w-4 h-4" />
              PRO Obuna Faol (Bekor qilish)
            </button>
          ) : (
            <a
              href="https://t.me/xswwvv"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex px-6 py-3 rounded-2xl font-semibold text-sm transition items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-lg shadow-amber-500/25"
            >
              <Crown className="w-4 h-4" />
              PRO Versiyani Faollashtirish — 29,000 so‘m/oy
            </a>
          )}
        </div>
      </section>
    </div>
  );
}
