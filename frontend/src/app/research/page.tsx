'use client';

import React, { useEffect, useState } from 'react';
import { Microscope, Sparkles, Loader2, ExternalLink } from 'lucide-react';
import { apiFetch } from '@/lib/api';

interface ResearchRecord {
  _id: string;
  title: string;
  payload: {
    topic: string;
    workType: string;
    citationStyle: string;
    relevance: string;
    hypothesis: string;
    researchPlan: string[];
    literatureReview: string;
    citations: { title: string; formatted: string; searchUrl: string; verifiedNote: string }[];
  };
}

export default function ResearchPage() {
  const [items, setItems] = useState<ResearchRecord[]>([]);
  const [selected, setSelected] = useState<ResearchRecord | null>(null);
  const [topic, setTopic] = useState('');
  const [workType, setWorkType] = useState('BMI');
  const [citationStyle, setCitationStyle] = useState('APA');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch<{ items: ResearchRecord[] }>('/research')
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
      const res = await apiFetch<{ item: ResearchRecord }>('/research/generate', {
        method: 'POST',
        body: JSON.stringify({ topic, workType, citationStyle }),
      });
      setItems((p) => [res.item, ...p]);
      setSelected(res.item);
      setTopic('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-fuchsia-600/20 border border-fuchsia-500/30 flex items-center justify-center">
          <Microscope className="w-5 h-5 text-fuchsia-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">AI Research Assistant</h1>
          <p className="text-sm text-slate-400">
            BMI va magistrlik ishlari uchun gipoteza, Literature Review va tekshirilgan bibliografiya
          </p>
        </div>
      </div>

      <form
        onSubmit={handleGenerate}
        className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 grid grid-cols-1 md:grid-cols-12 gap-4"
      >
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Ilmiy tadqiqot mavzusi..."
          className="md:col-span-6 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none"
        />
        <select
          value={workType}
          onChange={(e) => setWorkType(e.target.value)}
          className="md:col-span-2 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
        >
          <option value="BMI">BMI (Bakalavr)</option>
          <option value="Magistrlik">Magistrlik</option>
          <option value="Ilmiy maqola">Ilmiy maqola</option>
        </select>
        <select
          value={citationStyle}
          onChange={(e) => setCitationStyle(e.target.value)}
          className="md:col-span-2 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
        >
          <option value="APA">APA</option>
          <option value="MLA">MLA</option>
          <option value="Chicago">Chicago</option>
          <option value="IEEE">IEEE</option>
        </select>
        <button
          type="submit"
          disabled={loading}
          className="md:col-span-2 py-2.5 px-4 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          Tahlil
        </button>
      </form>

      {selected && (
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-6 space-y-5">
          <h2 className="text-xl font-bold text-white">{selected.title}</h2>
          <div>
            <h3 className="text-xs font-bold uppercase text-fuchsia-400 mb-1">Mavzu dolzarbligi</h3>
            <p className="text-sm text-slate-300">{selected.payload.relevance}</p>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase text-fuchsia-400 mb-1">Ilmiy gipoteza</h3>
            <p className="text-sm text-slate-300">{selected.payload.hypothesis}</p>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase text-fuchsia-400 mb-2">Tadqiqot rejasi</h3>
            <ul className="list-disc list-inside text-sm text-slate-300 space-y-1">
              {selected.payload.researchPlan?.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase text-fuchsia-400 mb-1">Literature Review</h3>
            <p className="text-sm text-slate-300">{selected.payload.literatureReview}</p>
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase text-fuchsia-400 mb-2">
              Manbalar va Bibliografiya ({selected.payload.citationStyle})
            </h3>
            <div className="space-y-2">
              {selected.payload.citations?.map((c, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-medium text-white">{c.formatted}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{c.verifiedNote}</div>
                  </div>
                  <a
                    href={c.searchUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-fuchsia-600/20 text-fuchsia-300 text-xs inline-flex items-center gap-1"
                  >
                    Tekshirish <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
