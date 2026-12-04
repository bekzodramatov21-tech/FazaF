'use client';

import React, { useEffect, useState } from 'react';
import { Sparkles, Loader2, CheckCircle2, XCircle, BookOpen } from 'lucide-react';
import { apiFetch } from '@/lib/api';

interface SkillRecord {
  _id: string;
  title: string;
  payload: {
    track: string;
    level: string;
    focus: string;
    lessonTitle: string;
    explanation: string;
    vocabulary: { word: string; translation: string; example: string }[];
    exercises: { question: string; options: string[]; correctIndex: number; tip: string }[];
    speakingPrompt: string;
  };
}

export default function SkillsPage() {
  const [items, setItems] = useState<SkillRecord[]>([]);
  const [selected, setSelected] = useState<SkillRecord | null>(null);
  const [track, setTrack] = useState('IELTS / CEFR');
  const [level, setLevel] = useState('B2');
  const [focus, setFocus] = useState('Grammar & Vocabulary');
  const [loading, setLoading] = useState(false);
  const [chosen, setChosen] = useState<Record<number, number>>({});

  useEffect(() => {
    apiFetch<{ items: SkillRecord[] }>('/skills')
      .then((d) => {
        setItems(d.items);
        if (d.items.length > 0) setSelected(d.items[0]);
      })
      .catch(() => {});
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ item: SkillRecord }>('/skills/generate', {
        method: 'POST',
        body: JSON.stringify({ track, level, focus }),
      });
      setItems((p) => [res.item, ...p]);
      setSelected(res.item);
      setChosen({});
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">AI Language & Skills Tutor</h1>
          <p className="text-sm text-slate-400">
            IELTS / CEFR grammatika, Spaced Repetition so‘z boyligi, Speaking va dasturlash mashqlari
          </p>
        </div>
      </div>

      <form
        onSubmit={handleGenerate}
        className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 grid grid-cols-1 md:grid-cols-4 gap-4"
      >
        <select
          value={track}
          onChange={(e) => setTrack(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
        >
          <option value="IELTS / CEFR">IELTS / CEFR</option>
          <option value="General English">General English</option>
          <option value="Python & Algorithms">Python & Dasturlash</option>
          <option value="Matematika amaliyoti">Matematika amaliyoti</option>
        </select>
        <select
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
        >
          <option value="A2">A2 / Boshlang‘ich</option>
          <option value="B1">B1 / O‘rta</option>
          <option value="B2">B2 / Yuqori o‘rta</option>
          <option value="C1">C1 / Ilg‘or</option>
        </select>
        <input
          value={focus}
          onChange={(e) => setFocus(e.target.value)}
          placeholder="Mashg‘ulot mavzusi"
          className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookOpen className="w-4 h-4" />}
          Dars boshlash
        </button>
      </form>

      {selected && (
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-6 space-y-6">
          <div>
            <h2 className="text-xl font-bold text-white">{selected.payload.lessonTitle}</h2>
            <p className="text-sm text-slate-300 mt-2">{selected.payload.explanation}</p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase text-amber-400 mb-3">
              So‘z boyligi (Spaced Repetition)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {selected.payload.vocabulary?.map((v, i) => (
                <div key={i} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="font-bold text-white text-sm">{v.word}</div>
                  <div className="text-xs text-amber-300">{v.translation}</div>
                  <div className="text-[11px] text-slate-400 italic">{v.example}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase text-amber-400">Interaktiv mashqlar</h3>
            {selected.payload.exercises?.map((ex, qIdx) => {
              const userChoice = chosen[qIdx];
              const answered = userChoice !== undefined;
              return (
                <div key={qIdx} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="text-sm font-medium text-white">{ex.question}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ex.options.map((opt, oIdx) => {
                      const isCorrect = answered && oIdx === ex.correctIndex;
                      const isWrong = answered && userChoice === oIdx && oIdx !== ex.correctIndex;
                      return (
                        <button
                          key={oIdx}
                          onClick={() => setChosen((p) => ({ ...p, [qIdx]: oIdx }))}
                          className={`text-left px-3 py-2 rounded-lg border text-xs flex items-center justify-between ${
                            isCorrect
                              ? 'bg-emerald-500/20 border-emerald-500 text-emerald-200'
                              : isWrong
                              ? 'bg-rose-500/20 border-rose-500 text-rose-200'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <span>{opt}</span>
                          {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                          {isWrong && <XCircle className="w-4 h-4 text-rose-400" />}
                        </button>
                      );
                    })}
                  </div>
                  {answered && <div className="text-xs text-amber-300">Izoh: {ex.tip}</div>}
                </div>
              );
            })}
          </div>

          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-sm text-amber-200">
            <span className="font-semibold">Speaking mashqi: </span>
            {selected.payload.speakingPrompt}
          </div>
        </div>
      )}
    </div>
  );
}
