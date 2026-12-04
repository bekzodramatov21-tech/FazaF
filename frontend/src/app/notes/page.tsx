'use client';

import React, { useEffect, useState } from 'react';
import { NotebookPen, Upload, Loader2, Sparkles, RotateCw } from 'lucide-react';
import { apiFetch, API_URL } from '@/lib/api';

interface SmartNote {
  _id: string;
  title: string;
  sourceName: string;
  shortSummary: string;
  detailedNotes: string;
  keyRules: string[];
  formulasAndTerms: { term: string; explanation: string }[];
  flashcards: { front: string; back: string }[];
  reviewQuestions: string[];
}

export default function NotesPage() {
  const [notes, setNotes] = useState<SmartNote[]>([]);
  const [selected, setSelected] = useState<SmartNote | null>(null);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});

  useEffect(() => {
    apiFetch<{ items: SmartNote[] }>('/notes')
      .then((d) => {
        setNotes(d.items);
        if (d.items.length > 0) setSelected(d.items[0]);
      })
      .catch(() => {});
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !file) return;
    setLoading(true);
    try {
      const form = new FormData();
      form.append('title', title);
      form.append('text', text);
      if (file) form.append('file', file);
      const res = await fetch(`${API_URL}/notes/generate`, { method: 'POST', body: form });
      const data = (await res.json()) as { item: SmartNote };
      setNotes((p) => [data.item, ...p]);
      setSelected(data.item);
      setFlipped({});
      setTitle('');
      setText('');
      setFile(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center">
          <NotebookPen className="w-5 h-5 text-emerald-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">AI Smart Notes</h1>
          <p className="text-sm text-slate-400">
            Katta matn va PDF’lardan qisqa konspekt, formulalar va interaktiv flashcardlar
          </p>
        </div>
      </div>

      <form
        onSubmit={handleGenerate}
        className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Konspekt sarlavhasi (masalan: Algoritmlar nazariyasi)"
            className="md:col-span-2 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none"
          />
          <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-dashed border-slate-700 text-xs text-slate-300 cursor-pointer hover:border-emerald-500">
            <Upload className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate">{file ? file.name : 'PDF / TXT yuklash'}</span>
            <input
              type="file"
              accept=".pdf,.txt,.md"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
        </div>
        <textarea
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Yoki darslik matnini shu yerga qo‘ying..."
          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold inline-flex items-center gap-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          Konspekt & Flashcard yaratish
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-2.5">
          <h2 className="text-sm font-semibold text-slate-300">Konspektlar ({notes.length})</h2>
          {notes.map((n) => (
            <div
              key={n._id}
              onClick={() => {
                setSelected(n);
                setFlipped({});
              }}
              className={`p-4 rounded-2xl border cursor-pointer ${
                selected?._id === n._id
                  ? 'bg-emerald-600/15 border-emerald-500/40'
                  : 'bg-slate-900/60 border-slate-800'
              }`}
            >
              <div className="font-medium text-sm text-white">{n.title}</div>
              <div className="text-xs text-slate-400 mt-1">
                {n.flashcards?.length || 0} flashcard • {n.sourceName}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-8">
          {selected ? (
            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-6 space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white">{selected.title}</h2>
                <p className="text-sm text-slate-300 mt-2 leading-relaxed">{selected.shortSummary}</p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
                  Batafsil konspekt
                </h3>
                <p className="text-sm text-slate-300 whitespace-pre-line leading-relaxed">
                  {selected.detailedNotes}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
                  Muhim qoidalar
                </h3>
                <ul className="list-disc list-inside space-y-1 text-sm text-slate-300">
                  {selected.keyRules?.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-3">
                  Interaktiv Flashcardlar (bosib aylantiring)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {selected.flashcards?.map((fc, idx) => {
                    const isFlipped = Boolean(flipped[idx]);
                    return (
                      <div
                        key={idx}
                        onClick={() => setFlipped((p) => ({ ...p, [idx]: !p[idx] }))}
                        className={`p-4 rounded-2xl border cursor-pointer min-h-[120px] flex flex-col justify-between transition ${
                          isFlipped
                            ? 'bg-emerald-600/20 border-emerald-500/40'
                            : 'bg-slate-950 border-slate-800 hover:border-emerald-500/30'
                        }`}
                      >
                        <div className="text-[10px] uppercase text-slate-400 flex items-center justify-between">
                          <span>{isFlipped ? 'Javob' : 'Savol'}</span>
                          <RotateCw className="w-3 h-3" />
                        </div>
                        <div className="text-xs text-white font-medium mt-2">
                          {isFlipped ? fc.back : fc.front}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
                  Nazorat savollari
                </h3>
                <ul className="list-decimal list-inside space-y-1 text-xs text-slate-300">
                  {selected.reviewQuestions?.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-900/40 border border-slate-800 p-12 text-center text-slate-500 text-sm">
              Konspekt yaratish uchun matn yoki PDF yuklang.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
