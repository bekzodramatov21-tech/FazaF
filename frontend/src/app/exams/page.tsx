'use client';

import React, { useEffect, useState } from 'react';
import { Target, Upload, Clock, CheckCircle2, XCircle, Loader2, Sparkles } from 'lucide-react';
import { apiFetch, API_URL } from '@/lib/api';

interface Question {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topicTag: string;
}

interface ExamSession {
  _id: string;
  title: string;
  subject: string;
  examType: string;
  totalQuestions: number;
  durationMinutes: number;
  questions: Question[];
  userAnswers: Record<string, number>;
  score?: number;
  weakTopics: string[];
  studyPlan: string[];
  completed: boolean;
}

export default function ExamsPage() {
  const [exams, setExams] = useState<ExamSession[]>([]);
  const [activeExam, setActiveExam] = useState<ExamSession | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [subject, setSubject] = useState('');
  const [topicText, setTopicText] = useState('');
  const [examType, setExamType] = useState('oraliq');
  const [questionCount, setQuestionCount] = useState(20);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    apiFetch<{ items: ExamSession[] }>('/exams')
      .then((d) => {
        setExams(d.items);
        if (d.items.length > 0) {
          setActiveExam(d.items[0]);
          setAnswers(d.items[0].userAnswers || {});
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!activeExam || activeExam.completed || secondsLeft <= 0) return;
    const timer = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, [activeExam, secondsLeft]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() && !topicText.trim() && !file) return;
    setLoading(true);
    try {
      const form = new FormData();
      form.append('subject', subject);
      form.append('topicText', topicText);
      form.append('examType', examType);
      form.append('questionCount', String(questionCount));
      if (file) form.append('file', file);

      const res = await fetch(`${API_URL}/exams/generate`, { method: 'POST', body: form });
      const data = (await res.json()) as { item: ExamSession };
      setExams((p) => [data.item, ...p]);
      setActiveExam(data.item);
      setAnswers({});
      setSecondsLeft(data.item.durationMinutes * 60);
      setSubject('');
      setTopicText('');
      setFile(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!activeExam) return;
    const res = await apiFetch<{ item: ExamSession }>(`/exams/${activeExam._id}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    });
    setActiveExam(res.item);
    setExams((p) => p.map((x) => (x._id === res.item._id ? res.item : x)));
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-rose-600/20 border border-rose-500/30 flex items-center justify-center">
          <Target className="w-5 h-5 text-rose-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">AI Exam Preparation</h1>
          <p className="text-sm text-slate-400">
            Ma’ruza PDF’larini yuklab oraliq va yakuniy nazoratlarga test simulyatsiyasi
          </p>
        </div>
      </div>

      <form
        onSubmit={handleGenerate}
        className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5">
            <label className="block text-xs text-slate-400 mb-1.5">Fan nomi</label>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Masalan: Ma’lumotlar bazasi (MongoDB & SQL)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none focus:border-rose-500"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-slate-400 mb-1.5">Nazorat turi</label>
            <select
              value={examType}
              onChange={(e) => setExamType(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            >
              <option value="oraliq">Oraliq</option>
              <option value="yakuniy">Yakuniy</option>
              <option value="amaliy">Amaliy</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-slate-400 mb-1.5">Savollar soni</label>
            <select
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            >
              <option value={10}>10 savol</option>
              <option value={20}>20 savol</option>
              <option value={30}>30 savol</option>
              <option value={50}>50 savol</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs text-slate-400 mb-1.5">Ma’ruza PDF (ixtiyoriy)</label>
            <label className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-dashed border-slate-700 text-xs text-slate-300 cursor-pointer hover:border-rose-500">
              <Upload className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="truncate">{file ? file.name : 'PDF fayl yuklash'}</span>
              <input
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            value={topicText}
            onChange={(e) => setTopicText(e.target.value)}
            placeholder="Yoki konspekt / mavzular ro‘yxatini shu yerga tashlang..."
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Test yaratish
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-2.5">
          <h2 className="text-sm font-semibold text-slate-300">Imtihonlar ({exams.length})</h2>
          {exams.map((ex) => (
            <div
              key={ex._id}
              onClick={() => {
                setActiveExam(ex);
                setAnswers(ex.userAnswers || {});
                setSecondsLeft(ex.completed ? 0 : ex.durationMinutes * 60);
              }}
              className={`p-4 rounded-2xl border cursor-pointer ${
                activeExam?._id === ex._id
                  ? 'bg-rose-600/15 border-rose-500/40'
                  : 'bg-slate-900/60 border-slate-800'
              }`}
            >
              <div className="font-medium text-sm text-white">{ex.title}</div>
              <div className="text-xs text-slate-400 mt-1 flex items-center justify-between">
                <span>{ex.completed ? `Natija: ${ex.score}%` : `${ex.durationMinutes} daqiqa`}</span>
                <span className={ex.completed ? 'text-emerald-400' : 'text-amber-400'}>
                  {ex.completed ? 'Yakunlangan' : 'Jarayonda'}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-8 space-y-4">
          {activeExam ? (
            <>
              <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-bold text-lg text-white">{activeExam.title}</h2>
                  <p className="text-xs text-slate-400">
                    {activeExam.totalQuestions} ta savol • {activeExam.durationMinutes} daqiqa
                  </p>
                </div>
                {!activeExam.completed ? (
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-amber-300 font-mono text-sm flex items-center gap-1.5">
                      <Clock className="w-4 h-4" /> {formatTime(secondsLeft)}
                    </span>
                    <button
                      onClick={handleSubmit}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                    >
                      Tekshirish
                    </button>
                  </div>
                ) : (
                  <div className="px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold text-sm">
                    Natija: {activeExam.score}%
                  </div>
                )}
              </div>

              {activeExam.completed && (
                <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-3">
                  <div className="text-sm font-semibold text-white">Shaxsiy Study Plan & Bo‘shliqlar</div>
                  {activeExam.weakTopics?.length > 0 && (
                    <div className="text-xs text-rose-300">
                      Takrorlash kerak bo‘lgan mavzular: {activeExam.weakTopics.join(', ')}
                    </div>
                  )}
                  <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                    {activeExam.studyPlan?.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-4">
                {activeExam.questions.map((q) => {
                  const chosen = answers[String(q.id)];
                  return (
                    <div key={q.id} className="rounded-2xl bg-slate-900/60 border border-slate-800 p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-medium text-sm text-white">
                          {q.id}. {q.question}
                        </div>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 shrink-0">
                          {q.topicTag}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, idx) => {
                          const isSelected = chosen === idx;
                          const isCorrect = activeExam.completed && q.correctIndex === idx;
                          const isWrong = activeExam.completed && isSelected && q.correctIndex !== idx;
                          return (
                            <button
                              key={idx}
                              disabled={activeExam.completed}
                              onClick={() => setAnswers((prev) => ({ ...prev, [String(q.id)]: idx }))}
                              className={`text-left px-3.5 py-2.5 rounded-xl border text-xs transition flex items-center justify-between gap-2 ${
                                isCorrect
                                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
                                  : isWrong
                                  ? 'bg-rose-500/20 border-rose-500/50 text-rose-200'
                                  : isSelected
                                  ? 'bg-indigo-600/25 border-indigo-500 text-white'
                                  : 'bg-slate-950/80 border-slate-800 text-slate-300 hover:border-slate-700'
                              }`}
                            >
                              <span>{opt}</span>
                              {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                              {isWrong && <XCircle className="w-4 h-4 text-rose-400 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                      {activeExam.completed && (
                        <div className="text-xs text-slate-400 bg-slate-950/70 p-3 rounded-xl border border-slate-800/80">
                          <span className="text-indigo-300 font-semibold">Izoh:</span> {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="rounded-2xl bg-slate-900/40 border border-slate-800 p-12 text-center text-slate-500 text-sm">
              Imtihon yaratish uchun yuqoridan fan nomini kiriting yoki PDF yuklang.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
