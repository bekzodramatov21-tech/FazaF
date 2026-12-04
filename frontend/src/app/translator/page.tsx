'use client';

import React, { useEffect, useState } from 'react';
import { Languages, Sparkles, Loader2, Download } from 'lucide-react';
import { apiFetch, API_URL } from '@/lib/api';

interface TranslationRecord {
  _id: string;
  title: string;
  payload: {
    originalText: string;
    sourceLang: string;
    targetLang: string;
    field: string;
    translatedText: string;
    glossary: { term: string; translation: string; note: string }[];
    simplifiedSummary: string;
  };
}

export default function TranslatorPage() {
  const [items, setItems] = useState<TranslationRecord[]>([]);
  const [selected, setSelected] = useState<TranslationRecord | null>(null);
  const [text, setText] = useState('');
  const [sourceLang, setSourceLang] = useState('en');
  const [targetLang, setTargetLang] = useState('uz');
  const [field, setField] = useState('IT va Muhandislik');
  const [simplify, setSimplify] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch<{ items: TranslationRecord[] }>('/translator')
      .then((d) => {
        setItems(d.items);
        if (d.items.length > 0) setSelected(d.items[0]);
      })
      .catch(() => {});
  }, []);

  const handleTranslate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    try {
      const res = await apiFetch<{ item: TranslationRecord }>('/translator/translate', {
        method: 'POST',
        body: JSON.stringify({ text, sourceLang, targetLang, field, simplify }),
      });
      setItems((p) => [res.item, ...p]);
      setSelected(res.item);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-teal-600/20 border border-teal-500/30 flex items-center justify-center">
          <Languages className="w-5 h-5 text-teal-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">AI Academic Translator</h1>
          <p className="text-sm text-slate-400">
            Ilmiy maqolalarni kontekstual akademik tarjima qilish, terminlar lug‘ati va DOCX eksport
          </p>
        </div>
      </div>

      <form
        onSubmit={handleTranslate}
        className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select
            value={sourceLang}
            onChange={(e) => setSourceLang(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
          >
            <option value="en">Ingliz tilidan</option>
            <option value="ru">Rus tilidan</option>
            <option value="uz">O‘zbek tilidan</option>
          </select>
          <select
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
          >
            <option value="uz">O‘zbek tiliga</option>
            <option value="en">Ingliz tiliga</option>
            <option value="ru">Rus tiliga</option>
          </select>
          <input
            value={field}
            onChange={(e) => setField(e.target.value)}
            placeholder="Soha (masalan: Tibbiyot, IT)"
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none"
          />
          <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={simplify}
              onChange={(e) => setSimplify(e.target.checked)}
            />
            Jumlalarni soddalashtirish
          </label>
        </div>
        <textarea
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ilmiy maqola yoki kitob parchasini kiriting..."
          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-semibold inline-flex items-center gap-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          Akademik tarjima qilish
        </button>
      </form>

      {selected && (
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <h2 className="font-bold text-white">{selected.title}</h2>
            <a
              href={`${API_URL}/translator/${selected._id}/export/docx`}
              className="px-3.5 py-2 rounded-xl bg-teal-600/20 border border-teal-500/30 text-teal-300 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Word (.docx)
            </a>
          </div>
          <p className="text-sm text-slate-200 whitespace-pre-line leading-relaxed">
            {selected.payload.translatedText}
          </p>
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300">
            <span className="text-teal-400 font-semibold">Soddalashtirilgan mazmun: </span>
            {selected.payload.simplifiedSummary}
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase text-teal-400 mb-2">Ilmiy terminlar izohi</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {selected.payload.glossary?.map((g, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                  <div className="font-semibold text-white">
                    {g.term} → {g.translation}
                  </div>
                  <div className="text-slate-400 mt-1">{g.note}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
