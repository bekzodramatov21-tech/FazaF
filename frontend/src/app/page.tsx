'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Presentation,
  Target,
  Headphones,
  NotebookPen,
  GraduationCap,
  CalendarDays,
  Languages,
  Microscope,
  Sparkles,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { apiFetch, DashboardCounts } from '@/lib/api';

const MODULES = [
  {
    href: '/documents',
    title: 'AI Document Creator',
    desc: 'Referat, kurs ishi, mustaqil ish va esse yaratish (DOCX / PDF eksport).',
    icon: FileText,
    color: 'from-indigo-500 to-blue-600',
    statKey: 'documents' as keyof DashboardCounts,
    statLabel: 'hujjat',
  },
  {
    href: '/presentations',
    title: 'AI Presentation Maker',
    desc: '5–20 slayddan iborat taqdimot, spiker izohlari va PPTX yuklab olish.',
    icon: Presentation,
    color: 'from-violet-500 to-purple-600',
    statKey: 'presentations' as keyof DashboardCounts,
    statLabel: 'taqdimot',
  },
  {
    href: '/exams',
    title: 'AI Exam Preparation',
    desc: 'PDF ma’ruzalardan testlar, vaqtli simulyatsiya va xatolar tahlili.',
    icon: Target,
    color: 'from-rose-500 to-pink-600',
    statKey: 'exams' as keyof DashboardCounts,
    statLabel: 'imtihon',
  },
  {
    href: '/audio',
    title: 'AI Audio Teacher',
    desc: 'Konspekt va ma’ruzalarni o‘zbekcha podcast va ovozli darsga aylantirish.',
    icon: Headphones,
    color: 'from-amber-500 to-orange-600',
    statKey: 'audio' as keyof DashboardCounts,
    statLabel: 'audio dars',
  },
  {
    href: '/notes',
    title: 'AI Smart Notes',
    desc: 'Kitob/PDF dan qisqa konspekt, qoidalar va interaktiv flashcardlar.',
    icon: NotebookPen,
    color: 'from-emerald-500 to-teal-600',
    statKey: 'notes' as keyof DashboardCounts,
    statLabel: 'konspekt',
  },
  {
    href: '/tutor',
    title: 'AI Personal Tutor',
    desc: 'Matematika, fizika va barcha fanlardan bosqichma-bosqich shaxsiy repetitor.',
    icon: GraduationCap,
    color: 'from-cyan-500 to-sky-600',
    statKey: 'chats' as keyof DashboardCounts,
    statLabel: 'suhbat',
  },
  {
    href: '/planner',
    title: 'AI Student Planner',
    desc: 'Dars jadvali, deadline’lar va Eisenhower matritsasi asosida rejalashtirish.',
    icon: CalendarDays,
    color: 'from-blue-500 to-indigo-600',
    statKey: 'pendingTasks' as keyof DashboardCounts,
    statLabel: 'faol vazifa',
  },
  {
    href: '/translator',
    title: 'AI Translator',
    desc: 'Ilmiy maqolalarni kontekstual akademik tarjima qilish + DOCX eksport.',
    icon: Languages,
    color: 'from-teal-500 to-emerald-600',
    statKey: 'translations' as keyof DashboardCounts,
    statLabel: 'tarjima',
  },
  {
    href: '/research',
    title: 'AI Research Assistant',
    desc: 'BMI/Magistrlik ishlari uchun gipoteza, reja va APA/IEEE bibliografiya.',
    icon: Microscope,
    color: 'from-fuchsia-500 to-purple-600',
    statKey: 'research' as keyof DashboardCounts,
    statLabel: 'tadqiqot',
  },
  {
    href: '/skills',
    title: 'AI Language & Skills Tutor',
    desc: 'IELTS/CEFR mashqlar, Spaced Repetition so‘z boyligi va Speaking.',
    icon: Sparkles,
    color: 'from-yellow-500 to-amber-600',
    statKey: 'skills' as keyof DashboardCounts,
    statLabel: 'mashg‘ulot',
  },
];

export default function DashboardPage() {
  const [counts, setCounts] = useState<DashboardCounts | null>(null);

  useEffect(() => {
    apiFetch<{ counts: DashboardCounts }>('/dashboard/stats')
      .then((d) => setCounts(d.counts))
      .catch(() => setCounts(null));
  }, []);

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950/60 to-slate-900 border border-indigo-500/20 p-6 sm:p-10">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            10 ta AI Modul • MongoDB integratsiyasi • DOCX / PPTX / PDF Eksport
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            FazaF — Talabalar uchun Markazlashgan AI Ekotizimi
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            Referat va kurs ishlari yozish, slaydlar yaratish, imtihonlarga tayyorgarlik, konspektlar,
            shaxsiy repetitor va ilmiy tadqiqotlar — barchasi bitta zamonaviy platformada.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/documents"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition inline-flex items-center gap-2 shadow-lg shadow-indigo-600/25"
            >
              Hujjat yaratish <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/exams"
              className="px-5 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-100 text-sm font-semibold border border-slate-700 transition"
            >
              Imtihonga tayyorlanish
            </Link>
          </div>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl font-bold text-white">Barcha AI Modullar (10/10)</h2>
          <span className="text-xs text-slate-400">Istalgan modulni tanlab ishni boshlang</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            const countVal = counts ? counts[mod.statKey] : 0;
            return (
              <Link
                key={mod.href}
                href={mod.href}
                className="group rounded-2xl bg-slate-900/70 hover:bg-slate-900 border border-slate-800/90 hover:border-indigo-500/40 p-5 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between mb-4">
                    <div
                      className={`w-11 h-11 rounded-xl bg-gradient-to-br ${mod.color} flex items-center justify-center shadow-md`}
                    >
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-xs px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                      {countVal} {mod.statLabel}
                    </span>
                  </div>
                  <h3 className="font-semibold text-base text-white group-hover:text-indigo-300 transition">
                    {mod.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{mod.desc}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center text-xs font-medium text-indigo-400 group-hover:text-indigo-300">
                  Ochish <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
