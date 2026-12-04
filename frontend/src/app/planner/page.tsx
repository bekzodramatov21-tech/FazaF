'use client';

import React, { useEffect, useState } from 'react';
import { CalendarDays, Plus, Trash2, CheckCircle2, Circle, Sparkles, Loader2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';

interface PlannerTask {
  _id: string;
  title: string;
  subject: string;
  category: string;
  priority: 'urgent_important' | 'not_urgent_important' | 'urgent_not_important' | 'neither';
  dueDate: string;
  completed: boolean;
}

const QUADRANTS = [
  { key: 'urgent_important', label: '1. Muhim va Shoshilinch', color: 'border-rose-500/40 bg-rose-500/5' },
  { key: 'not_urgent_important', label: '2. Muhim, lekin Shoshilinch emas', color: 'border-indigo-500/40 bg-indigo-500/5' },
  { key: 'urgent_not_important', label: '3. Shoshilinch', color: 'border-amber-500/40 bg-amber-500/5' },
  { key: 'neither', label: '4. Rejadagi / Keyinroq', color: 'border-slate-700 bg-slate-900/40' },
] as const;

export default function PlannerPage() {
  const [tasks, setTasks] = useState<PlannerTask[]>([]);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [priority, setPriority] = useState<PlannerTask['priority']>('urgent_important');
  const [dueDate, setDueDate] = useState('');
  const [aiGoal, setAiGoal] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);

  useEffect(() => {
    apiFetch<{ items: PlannerTask[] }>('/planner')
      .then((d) => setTasks(d.items))
      .catch(() => {});
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const res = await apiFetch<{ item: PlannerTask }>('/planner', {
      method: 'POST',
      body: JSON.stringify({ title, subject: subject || 'Umumiy', priority, dueDate }),
    });
    setTasks((p) => [res.item, ...p]);
    setTitle('');
    setSubject('');
    setDueDate('');
  };

  const handleAiPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiGoal.trim()) return;
    setLoadingAi(true);
    try {
      const res = await apiFetch<{ items: PlannerTask[] }>('/planner/ai-plan', {
        method: 'POST',
        body: JSON.stringify({ goal: aiGoal }),
      });
      setTasks((p) => [...res.items, ...p]);
      setAiGoal('');
    } finally {
      setLoadingAi(false);
    }
  };

  const toggleComplete = async (task: PlannerTask) => {
    const res = await apiFetch<{ item: PlannerTask }>(`/planner/${task._id}`, {
      method: 'PATCH',
      body: JSON.stringify({ completed: !task.completed }),
    });
    setTasks((p) => p.map((t) => (t._id === task._id ? res.item : t)));
  };

  const handleDelete = async (id: string) => {
    await apiFetch(`/planner/${id}`, { method: 'DELETE' });
    setTasks((p) => p.filter((t) => t._id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
          <CalendarDays className="w-5 h-5 text-blue-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">AI Student Planner</h1>
          <p className="text-sm text-slate-400">
            Eisenhower matritsasi, deadline’lar va AI kunlik o‘qish rejasi
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <form
          onSubmit={handleAdd}
          className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-3"
        >
          <div className="text-sm font-semibold text-white">Yangi vazifa qo‘shish</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Vazifa nomi (masalan: Kurs ishi 1-bob)"
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none"
            />
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Fan nomi"
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none"
            />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as PlannerTask['priority'])}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            >
              {QUADRANTS.map((q) => (
                <option key={q.key} value={q.key}>
                  {q.label}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Qo‘shish
          </button>
        </form>

        <form
          onSubmit={handleAiPlan}
          className="rounded-2xl bg-indigo-950/30 border border-indigo-500/20 p-5 flex flex-col justify-between space-y-3"
        >
          <div>
            <div className="text-sm font-semibold text-indigo-300">AI Reja Generatori</div>
            <p className="text-xs text-slate-400 mt-1">
              Yaqinlashayotgan imtihon yoki loyihangizni yozing — AI tayyorgarlik vazifalarini tuzib beradi.
            </p>
          </div>
          <div className="flex gap-2">
            <input
              value={aiGoal}
              onChange={(e) => setAiGoal(e.target.value)}
              placeholder="Masalan: Oliy matematika yakuniy nazorat"
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none"
            />
            <button
              type="submit"
              disabled={loadingAi}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              {loadingAi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Reja tuzish
            </button>
          </div>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {QUADRANTS.map((q) => {
          const list = tasks.filter((t) => t.priority === q.key);
          return (
            <div key={q.key} className={`rounded-2xl border p-5 space-y-3 ${q.color}`}>
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-sm text-white">{q.label}</h2>
                <span className="text-xs text-slate-400">{list.length} ta</span>
              </div>
              {list.length === 0 && (
                <div className="text-xs text-slate-500 py-4 text-center">Vazifalar yo‘q</div>
              )}
              <div className="space-y-2">
                {list.map((t) => (
                  <div
                    key={t._id}
                    className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2"
                  >
                    <button
                      onClick={() => toggleComplete(t)}
                      className="flex items-center gap-2.5 text-left min-w-0"
                    >
                      {t.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div
                          className={`text-xs font-medium truncate ${
                            t.completed ? 'line-through text-slate-500' : 'text-white'
                          }`}
                        >
                          {t.title}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {t.subject} {t.dueDate ? `• ${t.dueDate}` : ''}
                        </div>
                      </div>
                    </button>
                    <button
                      onClick={() => handleDelete(t._id)}
                      className="p-1 text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
