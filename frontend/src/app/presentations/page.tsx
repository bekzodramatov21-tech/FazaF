'use client';

import React, { useEffect, useState } from 'react';
import { Presentation, Download, Trash2, Loader2, Sparkles, Mic } from 'lucide-react';
import { apiFetch, API_URL } from '@/lib/api';

interface Slide {
  slideNumber: number;
  title: string;
  bullets: string[];
  speakerNotes: string;
  visualSuggestion: string;
  imageUrl?: string;
}

interface PresItem {
  _id: string;
  topic: string;
  slideCount: number;
  theme: string;
  slides: Slide[];
  speechScript: string;
}

export default function PresentationsPage() {
  const [items, setItems] = useState<PresItem[]>([]);
  const [selected, setSelected] = useState<PresItem | null>(null);
  const [topic, setTopic] = useState('');
  const [slideCount, setSlideCount] = useState(10);
  const [theme, setTheme] = useState('indigo');
  const [loading, setLoading] = useState(false);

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

  const handleDelete = async (id: string) => {
    await apiFetch(`/presentations/${id}`, { method: 'DELETE' });
    setItems((p) => p.filter((x) => x._id !== id));
    if (selected?._id === id) setSelected(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center">
          <Presentation className="w-5 h-5 text-violet-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">AI Presentation Maker</h1>
          <p className="text-sm text-slate-400">
            5–20 slayddan iborat taqdimotlar, spiker izohlari va PPTX yuklab olish
          </p>
        </div>
      </div>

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
          <label className="block text-xs text-slate-400 mb-1.5">Dizayn mavzusi</label>
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
          >
            <option value="indigo">Indigo Dark</option>
            <option value="emerald">Emerald Pro</option>
            <option value="slate">Clean Light</option>
            <option value="amber">Amber Gold</option>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-2.5">
          <h2 className="text-sm font-semibold text-slate-300">Taqdimotlar ({items.length})</h2>
          {items.map((item) => (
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
                <div className="text-xs text-slate-400 mt-1">
                  {item.slideCount} slayd • {item.theme}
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
          ))}
        </div>

        <div className="lg:col-span-8 space-y-4">
          {selected ? (
            <>
              <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-white">{selected.topic}</h2>
                  <p className="text-xs text-slate-400">{selected.slides.length} ta tayyor slayd</p>
                </div>
                <a
                  href={`${API_URL}/presentations/${selected._id}/export/pptx`}
                  className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold inline-flex items-center gap-2"
                >
                  <Download className="w-4 h-4" /> PowerPoint (.pptx) yuklab olish
                </a>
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
                    className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5 flex flex-col justify-between space-y-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-violet-400 mb-1">
                        Slayd {s.slideNumber}
                      </div>
                      {s.imageUrl && (
                        <div className="mb-3 overflow-hidden rounded-xl border border-slate-800 bg-slate-950/60">
                          <img
                            src={s.imageUrl}
                            alt={s.title}
                            loading="lazy"
                            className="w-full h-40 object-cover"
                          />
                        </div>
                      )}
                      <h3 className="font-semibold text-white text-base mb-2">{s.title}</h3>
                      <ul className="list-disc list-inside space-y-1 text-xs text-slate-300">
                        {s.bullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="pt-3 border-t border-slate-800/80 text-[11px] text-slate-400 space-y-1">
                      <div>
                        <span className="text-slate-300 font-medium">Spiker izohi:</span>{' '}
                        {s.speakerNotes}
                      </div>
                      <div>
                        <span className="text-slate-300 font-medium">Vizual:</span>{' '}
                        {s.visualSuggestion}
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
