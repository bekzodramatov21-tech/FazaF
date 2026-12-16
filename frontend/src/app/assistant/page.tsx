'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Send,
  ImagePlus,
  X,
  Clock,
  Sparkles,
  RotateCcw,
  Loader2,
  User,
} from 'lucide-react';
import { apiFetch, getUserStorageKey } from '@/lib/api';

interface ChatMsg {
  id: string;
  role: 'user' | 'model';
  text: string;
  imagePreview?: string;
}

function formatCountdown(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

export default function AssistantPage() {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const [remainingImages, setRemainingImages] = useState(3);
  const [maxImages, setMaxImages] = useState(3);
  const [remainingSeconds, setRemainingSeconds] = useState(4 * 3600);
  const [modelName, setModelName] = useState('Hydrogen 3.9 Low');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/assistant/status', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        remainingImages: number;
        maxImages: number;
        remainingSeconds: number;
        model: string;
      };
      setRemainingImages(data.remainingImages);
      setMaxImages(data.maxImages);
      setRemainingSeconds(data.remainingSeconds);
      if (data.model) setModelName(data.model);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          // 3 soatlik sessiya tugadi — chat va limit yangilanadi
          setMessages([]);
          fetchStatus();
          return 3 * 3600;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (remainingImages <= 0) {
      setError('3 soatlik rasm tahlil limiti (3 ta) tugadi.');
      return;
    }
    setError(null);
    setImageMimeType(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setImagePreview(result);
      const base64 = result.split(',')[1] || '';
      setImageBase64(base64);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const clearImage = () => {
    setImageBase64(null);
    setImagePreview(null);
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((!input.trim() && !imageBase64) || loading) return;

    const userText = input.trim();
    const userMsg: ChatMsg = {
      id: `${Date.now()}-u`,
      role: 'user',
      text: userText || 'Rasmni tahlil qil',
      imagePreview: imagePreview || undefined,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    const sentImageBase64 = imageBase64;
    const sentMime = imageMimeType;
    clearImage();
    setError(null);
    setLoading(true);

    try {
      const history = nextMessages.slice(-10).map((m) => ({
        role: m.role,
        text: m.text,
      }));
      const isPro = typeof window !== 'undefined' && localStorage.getItem(getUserStorageKey('fazaf_pro')) === 'true';
      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          imageBase64: sentImageBase64 || undefined,
          imageMimeType: sentImageBase64 ? sentMime : undefined,
          history,
          isPro,
        }),
      });
      const res = (await response.json()) as {
        reply: string;
        model: string;
        remainingImages: number;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(res.error || 'Server bilan bog‘lanishda xatolik');
      }

      setRemainingImages(res.remainingImages);
      if (res.model) setModelName(res.model);

      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-m`,
          role: 'model',
          text: res.reply,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto h-[calc(100vh-3rem)] flex flex-col gap-4 p-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-900/80 border border-slate-800 px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/20">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-white">FazaF AI Yordamchi</h1>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/30 font-medium">
                {modelName}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              ChatGPT uslubidagi aqlli suhbat va rasm tahlili
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-xs">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/70 text-slate-200">
            <ImagePlus className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              Rasm: <strong className="text-white">{remainingImages}</strong>/{maxImages}
            </span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/70 text-slate-200">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>{formatCountdown(remainingSeconds)}</span>
          </div>

          <button
            onClick={() => {
              setMessages([]);
              setError(null);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
            title="Yangi chat"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Yangi chat</span>
          </button>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto rounded-2xl bg-slate-900/50 border border-slate-800/80 p-4 sm:p-6 space-y-5">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center">
              <Sparkles className="w-7 h-7 text-violet-400" />
            </div>
            <h2 className="text-lg font-semibold text-white">
              Salom! Qanday yordam bera olaman?
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Savol bering, kod yozdiring yoki rasm yuklab tahlil qildiring. Har 3 soatda{' '}
              <span className="text-slate-200 font-medium">3 ta rasm</span> tahlil qilish
              imkoniyati va chat sessiyasi avtomatik yangilanadi.
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.role === 'model' && (
                <div className="w-8 h-8 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center shrink-0 mt-1">
                  <Bot className="w-4 h-4 text-violet-300" />
                </div>
              )}

              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-violet-600 text-white rounded-br-sm'
                    : 'bg-slate-800/90 border border-slate-700/60 text-slate-200 rounded-bl-sm'
                }`}
              >
                {m.imagePreview && (
                  <img
                    src={m.imagePreview}
                    alt="Yuklangan rasm"
                    className="max-h-56 rounded-xl mb-2 border border-white/10 object-contain"
                  />
                )}
                {m.text}
              </div>

              {m.role === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 mt-1">
                  <User className="w-4 h-4 text-slate-300" />
                </div>
              )}
            </div>
          ))
        )}

        {loading && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center">
              <Loader2 className="w-4 h-4 animate-spin text-violet-300" />
            </div>
            <div className="px-4 py-2.5 rounded-2xl bg-slate-800/70 text-xs text-slate-400">
              AI o‘ylamoqda...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-2 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Input Area */}
      <form
        onSubmit={handleSend}
        className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3 space-y-2"
      >
        {imagePreview && (
          <div className="relative inline-block">
            <img
              src={imagePreview}
              alt="Preview"
              className="h-20 rounded-xl border border-slate-700 object-cover"
            />
            <button
              type="button"
              onClick={clearImage}
              className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageSelect}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={remainingImages <= 0 || loading}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 transition"
            title={`Rasm yuklash (${remainingImages}/3 qoldi)`}
          >
            <ImagePlus className="w-5 h-5" />
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Xabar yozing..."
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none px-2"
          />

          <button
            type="submit"
            disabled={loading || (!input.trim() && !imageBase64)}
            className="p-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white transition"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
