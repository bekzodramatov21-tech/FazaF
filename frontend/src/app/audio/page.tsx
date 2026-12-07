'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Headphones, Play, Square, Loader2, Sparkles, Volume2 } from 'lucide-react';
import { apiFetch, API_URL } from '@/lib/api';

interface AudioRecord {
  _id: string;
  title: string;
  payload: {
    script: string;
    keyTakeaways: string[];
    estimatedMinutes: number;
    style: string;
  };
}

export default function AudioPage() {
  const [items, setItems] = useState<AudioRecord[]>([]);
  const [selected, setSelected] = useState<AudioRecord | null>(null);
  const [title, setTitle] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [style, setStyle] = useState('podcast');
  const [loading, setLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [ttsLoading, setTtsLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    apiFetch<{ items: AudioRecord[] }>('/audio')
      .then((d) => {
        setItems(d.items);
        if (d.items.length > 0) setSelected(d.items[0]);
      })
      .catch(() => {});
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceText.trim()) return;
    setLoading(true);
    try {
      const res = await apiFetch<{ item: AudioRecord }>('/audio/generate', {
        method: 'POST',
        body: JSON.stringify({ title, sourceText, style }),
      });
      setItems((p) => [res.item, ...p]);
      setSelected(res.item);
      setTitle('');
      setSourceText('');
    } finally {
      setLoading(false);
    }
  };

  const togglePlay = async () => {
    if (!selected) return;
    if (speaking && audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setSpeaking(false);
      return;
    }

    setTtsLoading(true);
    try {
      const res = await fetch(`${API_URL}/audio/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: selected.payload.script, lang: 'uz' }),
      });
      if (!res.ok) throw new Error('TTS xatoligi');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        setSpeaking(false);
        URL.revokeObjectURL(url);
      };
      audio.onerror = () => {
        setSpeaking(false);
        URL.revokeObjectURL(url);
      };
      setSpeaking(true);
      await audio.play();
    } catch {
      setSpeaking(false);
    } finally {
      setTtsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-600/20 border border-amber-500/30 flex items-center justify-center">
          <Headphones className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">AI Audio Teacher</h1>
          <p className="text-sm text-slate-400">
            Ma’ruza va konspektlarni sodda podcast va ovozli darsga aylantirish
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
            placeholder="Dars mavzusi (masalan: Termodinamika 1-qonuni)"
            className="md:col-span-2 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none"
          />
          <select
            value={style}
            onChange={(e) => setStyle(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
          >
            <option value="podcast">Podcast uslubida</option>
            <option value="lecture">Ma’ruza uslubida</option>
            <option value="simple">Juda sodda tushuntirish</option>
          </select>
        </div>
        <textarea
          rows={4}
          value={sourceText}
          onChange={(e) => setSourceText(e.target.value)}
          placeholder="Konspekt yoki ilmiy matnni shu yerga kiriting..."
          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-sm font-semibold inline-flex items-center gap-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          Audio dars yaratish
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-2.5">
          <h2 className="text-sm font-semibold text-slate-300">Audio darslar ({items.length})</h2>
          {items.map((item) => (
            <div
              key={item._id}
              onClick={() => setSelected(item)}
              className={`p-4 rounded-2xl border cursor-pointer ${
                selected?._id === item._id
                  ? 'bg-amber-600/15 border-amber-500/40'
                  : 'bg-slate-900/60 border-slate-800'
              }`}
            >
              <div className="font-medium text-sm text-white">{item.title}</div>
              <div className="text-xs text-slate-400 mt-1">
                ~{item.payload.estimatedMinutes} daqiqa • {item.payload.style}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-8">
          {selected ? (
            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
                <div>
                  <h2 className="text-xl font-bold text-white">{selected.title}</h2>
                  <p className="text-xs text-slate-400">
                    Davomiyligi: ~{selected.payload.estimatedMinutes} daqiqa
                  </p>
                </div>
                <button
                  onClick={togglePlay}
                  className={`px-4 py-2.5 rounded-xl text-white text-xs font-semibold inline-flex items-center gap-2 ${
                    speaking ? 'bg-rose-600 hover:bg-rose-500' : 'bg-amber-600 hover:bg-amber-500'
                  }`}
                >
                  {speaking ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {speaking ? 'To‘xtatish' : 'Ovozli tinglash'}
                </button>
              </div>

              <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
                  <Volume2 className="w-4 h-4" /> Audio ssenariy
                </div>
                <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                  {selected.payload.script}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-2">
                  Asosiy xulosalar
                </h3>
                <ul className="list-disc list-inside space-y-1 text-sm text-slate-300">
                  {selected.payload.keyTakeaways?.map((k, i) => (
                    <li key={i}>{k}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-900/40 border border-slate-800 p-12 text-center text-slate-500 text-sm">
              Audio dars yaratish uchun matn kiriting.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
