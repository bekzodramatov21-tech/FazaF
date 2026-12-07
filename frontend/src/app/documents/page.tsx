'use client';

import React, { useEffect, useState } from 'react';
import { FileText, Download, Trash2, Loader2, Sparkles } from 'lucide-react';
import { apiFetch, API_URL } from '@/lib/api';

interface DocItem {
  _id: string;
  title: string;
  docType: string;
  topic: string;
  language: string;
  coverImageUrl?: string;
  outline: string[];
  introduction: string;
  sections: { heading: string; content: string; imageUrl?: string }[];
  conclusion: string;
  bibliography: string[];
  createdAt: string;
}

export default function DocumentsPage() {
  const [items, setItems] = useState<DocItem[]>([]);
  const [selected, setSelected] = useState<DocItem | null>(null);
  const [topic, setTopic] = useState('');
  const [docType, setDocType] = useState('referat');
  const [language, setLanguage] = useState('uz');
  const [sectionCount, setSectionCount] = useState(3);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    const data = await apiFetch<{ items: DocItem[] }>('/documents');
    setItems(data.items);
    if (!selected && data.items.length > 0) setSelected(data.items[0]);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setLoading(true);
    try {
      const res = await apiFetch<{ item: DocItem }>('/documents/generate', {
        method: 'POST',
        body: JSON.stringify({ topic, docType, language, sectionCount }),
      });
      setItems((prev) => [res.item, ...prev]);
      setSelected(res.item);
      setTopic('');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/documents/${id}`, { method: 'DELETE' });
    setItems((prev) => prev.filter((x) => x._id !== id));
    if (selected?._id === id) setSelected(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center">
          <FileText className="w-5 h-5 text-indigo-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">AI Document Creator</h1>
          <p className="text-sm text-slate-400">
            Referat, kurs ishi, mustaqil ish va esse yaratish (Word / PDF eksport)
          </p>
        </div>
      </div>

      <form
        onSubmit={handleGenerate}
        className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 grid grid-cols-1 md:grid-cols-12 gap-4"
      >
        <div className="md:col-span-5">
          <label className="block text-xs text-slate-400 mb-1.5">Mavzu nomi</label>
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Masalan: Sun’iy intellektning ta’limdagi o‘rni"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:border-indigo-500 outline-none"
          />
        </div>
        <div className="md:col-span-3">
          <label className="block text-xs text-slate-400 mb-1.5">Hujjat turi</label>
          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
          >
            <option value="referat">Referat</option>
            <option value="kurs_ishi">Kurs ishi</option>
            <option value="mustaqil_ish">Mustaqil ish</option>
            <option value="esse">Akademik esse</option>
            <option value="laboratoriya">Laboratoriya ishi</option>
            <option value="maqola">Ilmiy maqola</option>
            <option value="konspekt">Konspekt</option>
            <option value="hisobot">Amaliyot hisoboti</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs text-slate-400 mb-1.5">Til / Bo‘lim</label>
          <div className="flex gap-2">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-1/2 px-2 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            >
              <option value="uz">UZ</option>
              <option value="ru">RU</option>
              <option value="en">EN</option>
            </select>
            <select
              value={sectionCount}
              onChange={(e) => setSectionCount(Number(e.target.value))}
              className="w-1/2 px-2 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            >
              <option value={2}>2 bob</option>
              <option value={3}>3 bob</option>
              <option value={4}>4 bob</option>
              <option value={5}>5 bob</option>
            </select>
          </div>
        </div>
        <div className="md:col-span-2 flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Yaratish
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-2.5">
          <h2 className="text-sm font-semibold text-slate-300">Saqlangan hujjatlar ({items.length})</h2>
          {items.length === 0 && (
            <div className="rounded-2xl bg-slate-900/40 border border-slate-800/80 p-6 text-center text-xs text-slate-500">
              Hali hujjat yaratilmagan. Yuqoridan mavzu kiriting!
            </div>
          )}
          {items.map((item) => (
            <div
              key={item._id}
              onClick={() => setSelected(item)}
              className={`p-4 rounded-2xl border cursor-pointer transition flex items-start justify-between gap-2 ${
                selected?._id === item._id
                  ? 'bg-indigo-600/15 border-indigo-500/40'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="min-w-0">
                <div className="font-medium text-sm text-white truncate">{item.title}</div>
                <div className="text-xs text-slate-400 mt-1">
                  {item.docType} • {item.sections?.length || 0} bo‘lim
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

        <div className="lg:col-span-8">
          {selected ? (
            <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-6 space-y-6">
              {selected.coverImageUrl && (
                <div className="relative w-full h-52 rounded-2xl overflow-hidden border border-slate-800">
                  <img
                    src={selected.coverImageUrl}
                    alt={selected.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent flex items-end p-5">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-500/30 border border-indigo-400/40 text-indigo-200 text-xs font-medium uppercase">
                      {selected.docType.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
                <h2 className="text-xl font-bold text-white">{selected.title}</h2>
                <div className="flex gap-2">
                  <a
                    href={`${API_URL}/documents/${selected._id}/export/docx`}
                    className="px-3.5 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> Word (.docx)
                  </a>
                  <a
                    href={`${API_URL}/documents/${selected._id}/export/pdf`}
                    className="px-3.5 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> PDF (.pdf)
                  </a>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-2">Reja</h3>
                <ul className="list-decimal list-inside space-y-1 text-sm text-slate-300">
                  {selected.outline?.map((o, i) => (
                    <li key={i}>{o}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-2">Kirish</h3>
                <p className="text-sm text-slate-300 whitespace-pre-line leading-relaxed">
                  {selected.introduction}
                </p>
              </div>

              {selected.sections?.map((sec, idx) => (
                <div key={idx} className="rounded-xl bg-slate-950/60 border border-slate-800/80 p-4 space-y-3">
                  <h3 className="text-base font-semibold text-white">{sec.heading}</h3>
                  {sec.imageUrl && (
                    <div className="w-full h-48 rounded-xl overflow-hidden border border-slate-800">
                      <img
                        src={sec.imageUrl}
                        alt={sec.heading}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  )}
                  <p className="text-sm text-slate-300 whitespace-pre-line leading-relaxed">
                    {sec.content}
                  </p>
                </div>
              ))}

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-2">Xulosa</h3>
                <p className="text-sm text-slate-300 whitespace-pre-line leading-relaxed">
                  {selected.conclusion}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-2">
                  Foydalanilgan adabiyotlar
                </h3>
                <ul className="list-decimal list-inside space-y-1 text-xs text-slate-400">
                  {selected.bibliography?.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-900/40 border border-slate-800 p-12 text-center text-slate-500 text-sm">
              Hujjatni ko‘rish uchun chap ro‘yxatdan tanlang yoki yangisini yarating.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
