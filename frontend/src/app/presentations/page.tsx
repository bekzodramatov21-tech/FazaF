'use client';

import React, { useEffect, useState } from 'react';
import {
  Presentation,
  Download,
  Trash2,
  Loader2,
  Sparkles,
  Mic,
  Plus,
  Wand2,
  Palette,
  PenLine,
} from 'lucide-react';
import { apiFetch, API_URL } from '@/lib/api';

interface Slide {
  slideNumber: number;
  title: string;
  bullets: string[];
  speakerNotes: string;
  visualSuggestion: string;
  imageUrl?: string;
  layout?: string;
}

interface PresItem {
  _id: string;
  topic: string;
  slideCount: number;
  theme: string;
  slides: Slide[];
  speechScript: string;
}

interface DraftSlide {
  title: string;
  bulletsText: string;
}

const THEMES: Record<
  string,
  {
    label: string;
    bg: string;
    card: string;
    accent: string;
    title: string;
    text: string;
    swatch: string;
  }
> = {
  indigo: {
    label: 'Indigo Executive',
    bg: 'bg-[#0F172A]',
    card: 'bg-[#1E293B] border-indigo-500/40',
    accent: 'text-indigo-400',
    title: 'text-white',
    text: 'text-slate-200',
    swatch: 'bg-indigo-500',
  },
  emerald: {
    label: 'Emerald Pro',
    bg: 'bg-[#064E3B]',
    card: 'bg-[#065F46] border-emerald-400/40',
    accent: 'text-emerald-300',
    title: 'text-white',
    text: 'text-emerald-50',
    swatch: 'bg-emerald-500',
  },
  slate: {
    label: 'Clean Light',
    bg: 'bg-slate-100',
    card: 'bg-white border-blue-500/30',
    accent: 'text-blue-600',
    title: 'text-slate-900',
    text: 'text-slate-700',
    swatch: 'bg-blue-600',
  },
  amber: {
    label: 'Amber Gold',
    bg: 'bg-[#1C1917]',
    card: 'bg-[#292524] border-amber-500/40',
    accent: 'text-amber-400',
    title: 'text-amber-50',
    text: 'text-stone-200',
    swatch: 'bg-amber-500',
  },
  ocean: {
    label: 'Ocean Blue',
    bg: 'bg-[#082F49]',
    card: 'bg-[#0C4A6E] border-sky-400/40',
    accent: 'text-sky-300',
    title: 'text-sky-50',
    text: 'text-sky-100',
    swatch: 'bg-sky-400',
  },
  crimson: {
    label: 'Crimson Editorial',
    bg: 'bg-[#2A0A12]',
    card: 'bg-[#450A1A] border-rose-500/40',
    accent: 'text-rose-400',
    title: 'text-rose-50',
    text: 'text-rose-100',
    swatch: 'bg-rose-500',
  },
  lavender: {
    label: 'Lavender Tech',
    bg: 'bg-[#1E1B4B]',
    card: 'bg-[#312E81] border-purple-400/40',
    accent: 'text-purple-300',
    title: 'text-purple-50',
    text: 'text-purple-100',
    swatch: 'bg-purple-400',
  },
  forest: {
    label: 'Nordic Forest',
    bg: 'bg-[#142419]',
    card: 'bg-[#1E3525] border-lime-400/40',
    accent: 'text-lime-400',
    title: 'text-lime-50',
    text: 'text-lime-100',
    swatch: 'bg-lime-500',
  },
};

export default function PresentationsPage() {
  const [items, setItems] = useState<PresItem[]>([]);
  const [selected, setSelected] = useState<PresItem | null>(null);
  const [mode, setMode] = useState<'ai' | 'manual'>('ai');
  const [topic, setTopic] = useState('');
  const [slideCount, setSlideCount] = useState(10);
  const [theme, setTheme] = useState('indigo');
  const [loading, setLoading] = useState(false);

  const [draftSlides, setDraftSlides] = useState<DraftSlide[]>([
    { title: 'Kirish va mavzu dolzarbligi', bulletsText: 'Asosiy muammo\nMaqsad va vazifalar' },
    { title: 'Asosiy tahlil va yechimlar', bulletsText: 'Texnologik yondashuv\nKutilayotgan natijalar' },
    { title: 'Xulosa', bulletsText: 'Asosiy yakuniy fikrlar\nSavol-javob' },
  ]);

  useEffect(() => {
    apiFetch<{ items: PresItem[] }>('/presentations')
      .then((d) => {
        setItems(d.items);
        if (d.items.length > 0) setSelected(d.items[0]);
      })
      .catch(() => {});
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setLoading(true);
    try {
      const res = await apiFetch<{ item: PresItem }>('/presentations/generate', {
        method: 'POST',
        body: JSON.stringify({ topic, slideCount, theme }),
      });
      setItems((p) => [res.item, ...p]);
      setSelected(res.item);
      setTopic('');
    } finally {
      setLoading(false);
    }
  };

  const handleEnhanceManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || draftSlides.length === 0) return;
    setLoading(true);
    try {
      const slidesPayload = draftSlides.map((s) => ({
        title: s.title,
        bullets: s.bulletsText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
      }));
      const res = await apiFetch<{ item: PresItem }>('/presentations/enhance', {
        method: 'POST',
        body: JSON.stringify({ topic, theme, slides: slidesPayload }),
      });
      setItems((p) => [res.item, ...p]);
      setSelected(res.item);
      setTopic('');
    } finally {
      setLoading(false);
    }
  };

  const handleThemeSwitch = async (newTheme: string) => {
    if (!selected) return;
    const res = await apiFetch<{ item: PresItem }>(`/presentations/${selected._id}`, {
      method: 'PATCH',
      body: JSON.stringify({ theme: newTheme }),
    });
    setSelected(res.item);
    setItems((p) => p.map((x) => (x._id === res.item._id ? res.item : x)));
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/presentations/${id}`, { method: 'DELETE' });
    setItems((p) => p.filter((x) => x._id !== id));
    if (selected?._id === id) setSelected(null);
  };

  const activePalette = THEMES[selected?.theme || theme] || THEMES.indigo;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center">
            <Presentation className="w-5 h-5 text-violet-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">AI Presentation Maker</h1>
            <p className="text-sm text-slate-400">
              8 xil professional rangli shablonlar, AI generatsiya va qo‘lda yozilgan slaydlarni AI bilan bezatish
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl bg-slate-900 border border-slate-800 p-1">
          <button
            type="button"
            onClick={() => setMode('ai')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              mode === 'ai' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" /> AI Avto-yaratish
          </button>
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              mode === 'manual' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <PenLine className="w-3.5 h-3.5" /> Qo‘lda yozish + AI Bezatish
          </button>
        </div>
      </div>

      {mode === 'ai' ? (
        <form
          onSubmit={handleGenerate}
          className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 grid grid-cols-1 md:grid-cols-12 gap-4"
        >
          <div className="md:col-span-6">
            <label className="block text-xs text-slate-400 mb-1.5">Taqdimot mavzusi</label>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Masalan: Kvant kompyuterlari va kelajak texnologiyalari"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none focus:border-violet-500"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-slate-400 mb-1.5">Slaydlar soni</label>
            <select
              value={slideCount}
              onChange={(e) => setSlideCount(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            >
              <option value={5}>5 slayd</option>
              <option value={10}>10 slayd</option>
              <option value={15}>15 slayd</option>
              <option value={20}>20 slayd</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-slate-400 mb-1.5">Rangli shablon</label>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            >
              {Object.entries(THEMES).map(([key, t]) => (
                <option key={key} value={key}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Yaratish
            </button>
          </div>
        </form>
      ) : (
        <form
          onSubmit={handleEnhanceManual}
          className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-7">
              <label className="block text-xs text-slate-400 mb-1.5">Taqdimot mavzusi</label>
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Masalan: Startap loyihamiz taqdimoti"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none focus:border-violet-500"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs text-slate-400 mb-1.5">Rangli shablon</label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              >
                {Object.entries(THEMES).map(([key, t]) => (
                  <option key={key} value={key}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2 flex items-end">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                AI Bezatish
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {draftSlides.map((ds, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-violet-400">Slayd {idx + 1}</span>
                  {draftSlides.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setDraftSlides((p) => p.filter((_, i) => i !== idx))}
                      className="text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <input
                  value={ds.title}
                  onChange={(e) =>
                    setDraftSlides((p) =>
                      p.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item))
                    )
                  }
                  placeholder="Slayd sarlavhasi"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-white"
                />
                <textarea
                  rows={3}
                  value={ds.bulletsText}
                  onChange={(e) =>
                    setDraftSlides((p) =>
                      p.map((item, i) =>
                        i === idx ? { ...item, bulletsText: e.target.value } : item
                      )
                    )
                  }
                  placeholder="Har bir qatorga 1 tadan fikr yozing..."
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-200"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              setDraftSlides((p) => [
                ...p,
                { title: `Yangi slayd ${p.length + 1}`, bulletsText: '' },
              ])
            }
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Slayd qo‘shish
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-2.5">
          <h2 className="text-sm font-semibold text-slate-300">Taqdimotlar ({items.length})</h2>
          {items.map((item) => {
            const p = THEMES[item.theme] || THEMES.indigo;
            return (
              <div
                key={item._id}
                onClick={() => setSelected(item)}
                className={`p-4 rounded-2xl border cursor-pointer flex items-start justify-between gap-2 ${
                  selected?._id === item._id
                    ? 'bg-violet-600/15 border-violet-500/40'
                    : 'bg-slate-900/60 border-slate-800'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-medium text-sm text-white truncate">{item.topic}</div>
                  <div className="text-xs text-slate-400 mt-1 flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${p.swatch}`} />
                    <span>
                      {item.slideCount} slayd • {p.label}
                    </span>
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(item._id);
                  }}
                  className="p-1.5 text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-8 space-y-4">
          {selected ? (
            <>
              <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-white">{selected.topic}</h2>
                  <p className="text-xs text-slate-400">
                    {selected.slides.length} ta tayyor slayd • {activePalette.label}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5">
                    <Palette className="w-3.5 h-3.5 text-slate-400" />
                    {Object.entries(THEMES).map(([key, t]) => (
                      <button
                        key={key}
                        type="button"
                        title={t.label}
                        onClick={() => handleThemeSwitch(key)}
                        className={`w-4 h-4 rounded-full ${t.swatch} ${
                          selected.theme === key ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-950' : 'opacity-70 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                  <a
                    href={`${API_URL}/presentations/${selected._id}/export/pptx`}
                    className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" /> PowerPoint (.pptx)
                  </a>
                </div>
              </div>

              <div className="rounded-2xl bg-indigo-950/30 border border-indigo-500/20 p-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300 mb-2">
                  <Mic className="w-4 h-4" /> Himoya uchun tayyor nutq matni (Speech Script)
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{selected.speechScript}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selected.slides.map((s) => (
                  <div
                    key={s.slideNumber}
                    className={`rounded-2xl border p-5 flex flex-col justify-between space-y-3 transition-colors ${activePalette.bg} ${activePalette.card}`}
                  >
                    <div>
                      <div className={`text-xs font-bold mb-1 flex items-center justify-between ${activePalette.accent}`}>
                        <span>Slayd {s.slideNumber}</span>
                        {s.layout && <span className="opacity-75 uppercase text-[10px]">{s.layout}</span>}
                      </div>
                      {s.imageUrl && (
                        <div className="mb-3 overflow-hidden rounded-xl border border-black/20">
                          <img
                            src={s.imageUrl}
                            alt={s.title}
                            loading="lazy"
                            className="w-full h-40 object-cover"
                          />
                        </div>
                      )}
                      <h3 className={`font-semibold text-base mb-2 ${activePalette.title}`}>{s.title}</h3>
                      <ul className={`list-disc list-inside space-y-1 text-xs ${activePalette.text}`}>
                        {s.bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                    <div className={`pt-3 border-t border-white/10 text-[11px] space-y-1 opacity-80 ${activePalette.text}`}>
                      <div>
                        <span className="font-medium">Spiker izohi:</span> {s.speakerNotes}
                      </div>
                      <div>
                        <span className="font-medium">Vizual:</span> {s.visualSuggestion}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="rounded-2xl bg-slate-900/40 border border-slate-800 p-12 text-center text-slate-500 text-sm">
              Taqdimot yaratish uchun yuqoridagi formani to‘ldiring.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
