'use client';

import React, { useEffect, useState } from 'react';
import { GraduationCap, Send, Plus, Loader2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface TutorChat {
  _id: string;
  title: string;
  subject: string;
  language: 'uz' | 'ru' | 'en';
  messages: Message[];
}

export default function TutorPage() {
  const [chats, setChats] = useState<TutorChat[]>([]);
  const [activeChat, setActiveChat] = useState<TutorChat | null>(null);
  const [subject, setSubject] = useState('Matematika');
  const [language, setLanguage] = useState<'uz' | 'ru' | 'en'>('uz');
  const [contextText, setContextText] = useState('');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch<{ items: TutorChat[] }>('/tutor')
      .then((d) => {
        setChats(d.items);
        if (d.items.length > 0) setActiveChat(d.items[0]);
      })
      .catch(() => {});
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const text = input;
    setInput('');
    setLoading(true);
    try {
      const res = await apiFetch<{ item: TutorChat }>('/tutor/chat', {
        method: 'POST',
        body: JSON.stringify({
          chatId: activeChat?._id,
          message: text,
          subject,
          language,
          contextText,
        }),
      });
      setActiveChat(res.item);
      setChats((prev) => {
        const exists = prev.some((c) => c._id === res.item._id);
        return exists ? prev.map((c) => (c._id === res.item._id ? res.item : c)) : [res.item, ...prev];
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center">
            <GraduationCap className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">AI Personal Tutor</h1>
            <p className="text-sm text-slate-400">
              Matematika, fizika, kimyo va barcha fanlardan bosqichma-bosqich shaxsiy repetitor
            </p>
          </div>
        </div>
        <button
          onClick={() => setActiveChat(null)}
          className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Yangi suhbat
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 space-y-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Fan</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              >
                <option>Matematika</option>
                <option>Fizika</option>
                <option>Kimyo</option>
                <option>Dasturlash</option>
                <option>Iqtisodiyot</option>
                <option>Tarix</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Muloqot tili</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'uz' | 'ru' | 'en')}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              >
                <option value="uz">O‘zbekcha</option>
                <option value="ru">Ruscha</option>
                <option value="en">Inglizcha</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">
                Qo‘shimcha material (RAG kontekst)
              </label>
              <textarea
                rows={3}
                value={contextText}
                onChange={(e) => setContextText(e.target.value)}
                placeholder="Ma’ruza matnini kiritsangiz, AI aynan shu asosda javob beradi..."
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-400">Oldingi suhbatlar</div>
            {chats.map((c) => (
              <div
                key={c._id}
                onClick={() => setActiveChat(c)}
                className={`p-3 rounded-xl border cursor-pointer text-xs ${
                  activeChat?._id === c._id
                    ? 'bg-cyan-600/15 border-cyan-500/40 text-white'
                    : 'bg-slate-900/60 border-slate-800 text-slate-300'
                }`}
              >
                <div className="font-medium truncate">{c.title}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">{c.subject}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-8 rounded-2xl bg-slate-900/70 border border-slate-800 flex flex-col h-[560px]">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {!activeChat && (
              <div className="h-full flex items-center justify-center text-center text-slate-500 text-sm">
                Istalgan fan bo‘yicha savol yoki masala yozing — AI bosqichma-bosqich tushuntiradi!
              </div>
            )}
            {activeChat?.messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-cyan-600 text-white'
                      : 'bg-slate-950 border border-slate-800 text-slate-200'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="px-4 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-400 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-cyan-400" /> AI repetitor yozmoqda...
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSend} className="p-4 border-t border-slate-800 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Savol yoki masalani yozing..."
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" /> Yuborish
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
