'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Headphones,
  Play,
  Square,
  Loader2,
  Sparkles,
  Volume2,
  Mic,
  Upload,
  Copy,
  Check,
  FileAudio,
} from 'lucide-react';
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

interface TranscriptionRecord {
  _id: string;
  title: string;
  payload: {
    transcript: string;
    summary: string;
    keyPoints: string[];
    language: string;
  };
}

export default function AudioPage() {
  const [tab, setTab] = useState<'tts' | 'transcribe'>('transcribe');

  // TTS state
  const [items, setItems] = useState<AudioRecord[]>([]);
  const [selected, setSelected] = useState<AudioRecord | null>(null);
  const [title, setTitle] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [style, setStyle] = useState('podcast');
  const [loading, setLoading] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [ttsLoading, setTtsLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Transcriber state
  const [transcriptions, setTranscriptions] = useState<TranscriptionRecord[]>([]);
  const [selectedTrans, setSelectedTrans] = useState<TranscriptionRecord | null>(null);
  const [transTitle, setTransTitle] = useState('');
  const [transLang, setTransLang] = useState<'uz' | 'ru' | 'en'>('uz');
  const [rawTranscript, setRawTranscript] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [transLoading, setTransLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [copied, setCopied] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    apiFetch<{ items: AudioRecord[] }>('/audio')
      .then((d) => {
        setItems(d.items);
        if (d.items.length > 0) setSelected(d.items[0]);
      })
      .catch(() => {});

    apiFetch<{ items: TranscriptionRecord[] }>('/audio/transcriptions')
      .then((d) => {
        setTranscriptions(d.items);
        if (d.items.length > 0) setSelectedTrans(d.items[0]);
      })
      .catch(() => {});

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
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
      audio.onended = () => setSpeaking(false);
      await audio.play();
      setSpeaking(true);
    } finally {
      setTtsLoading(false);
    }
  };

  const toggleLiveMic = () => {
    if (recording && recognitionRef.current) {
      recognitionRef.current.stop();
      setRecording(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Brauzeringiz jonli ovoz yozishni qo‘llab-quvvatlamaydi. Audio fayl yuklang.');
      return;
    }

    const rec = new SpeechRecognition();
    rec.lang = transLang === 'ru' ? 'ru-RU' : transLang === 'en' ? 'en-US' : 'uz-UZ';
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (event: any) => {
      let full = '';
      for (let i = 0; i < event.results.length; i++) {
        full += event.results[i][0].transcript + ' ';
      }
      setRawTranscript(full.trim());
    };
    rec.onerror = () => setRecording(false);
    rec.onend = () => setRecording(false);

    recognitionRef.current = rec;
    rec.start();
    setRecording(true);
  };

  const handleTranscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!audioFile && !rawTranscript.trim()) return;
    setTransLoading(true);
    try {
      let audioBase64: string | undefined;
      let mimeType: string | undefined;

      if (audioFile) {
        mimeType = audioFile.type || 'audio/mp3';
        audioBase64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(audioFile);
        });
      }

      const res = await apiFetch<{ item: TranscriptionRecord }>('/audio/transcribe', {
        method: 'POST',
        body: JSON.stringify({
          title: transTitle || audioFile?.name || 'Ovozli yozuv',
          audioBase64,
          mimeType,
          rawTranscript,
          language: transLang,
        }),
      });
      setTranscriptions((p) => [res.item, ...p]);
      setSelectedTrans(res.item);
      setTransTitle('');
      setRawTranscript('');
      setAudioFile(null);
    } finally {
      setTransLoading(false);
    }
  };

  const copyTranscript = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center">
            <Headphones className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Audio Studio & Transcriber AI</h1>
            <p className="text-sm text-slate-400">
              Ovoz va audio fayllarni matnga aylantirish (Transcriber AI) hamda matndan audio dars yaratish
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl bg-slate-900 border border-slate-800 p-1">
          <button
            type="button"
            onClick={() => setTab('transcribe')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              tab === 'transcribe' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Mic className="w-3.5 h-3.5" /> Transcriber AI (Ovoz → Matn)
          </button>
          <button
            type="button"
            onClick={() => setTab('tts')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              tab === 'tts' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" /> Audio Dars (Matn → Ovoz)
          </button>
        </div>
      </div>

      {tab === 'transcribe' ? (
        <>
          <form
            onSubmit={handleTranscribe}
            className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-5">
                <label className="block text-xs text-slate-400 mb-1.5">Sarlavha (ixtiyoriy)</label>
                <input
                  value={transTitle}
                  onChange={(e) => setTransTitle(e.target.value)}
                  placeholder="Masalan: Matematika 4-ma’ruza"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none focus:border-cyan-500"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-xs text-slate-400 mb-1.5">Til</label>
                <select
                  value={transLang}
                  onChange={(e) => setTransLang(e.target.value as 'uz' | 'ru' | 'en')}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                >
                  <option value="uz">O‘zbekcha</option>
                  <option value="ru">Ruscha</option>
                  <option value="en">Inglizcha</option>
                </select>
              </div>
              <div className="md:col-span-4 flex items-end gap-2">
                <label className="flex-1 cursor-pointer px-3.5 py-2.5 rounded-xl bg-slate-950 border border-dashed border-slate-700 hover:border-cyan-500 text-xs text-slate-300 flex items-center justify-center gap-2 truncate">
                  <Upload className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span className="truncate">
                    {audioFile ? audioFile.name : 'Audio fayl yuklash (.mp3, .wav)'}
                  </span>
                  <input
                    type="file"
                    accept="audio/*,video/*"
                    className="hidden"
                    onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
                  />
                </label>
                <button
                  type="button"
                  onClick={toggleLiveMic}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 ${
                    recording
                      ? 'bg-rose-600 hover:bg-rose-500 text-white animate-pulse'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                  }`}
                >
                  <Mic className="w-4 h-4" /> {recording ? 'To‘xtatish' : 'Mikrofon'}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5">
                Jonli ovoz matni (mikrofon yoqilganda avtomatik yoziladi)
              </label>
              <textarea
                rows={4}
                value={rawTranscript}
                onChange={(e) => setRawTranscript(e.target.value)}
                placeholder="Mikrofon tugmasini bosing yoki audio fayl yuklang..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white outline-none focus:border-cyan-500"
              />
            </div>

            <button
              type="submit"
              disabled={transLoading || (!audioFile && !rawTranscript.trim())}
              className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              {transLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              AI bilan matnga aylantirish
            </button>
          </form>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 space-y-2.5">
              <h2 className="text-sm font-semibold text-slate-300">
                Transkripsiyalar ({transcriptions.length})
              </h2>
              {transcriptions.map((t) => (
                <div
                  key={t._id}
                  onClick={() => setSelectedTrans(t)}
                  className={`p-4 rounded-2xl border cursor-pointer flex items-start gap-3 ${
                    selectedTrans?._id === t._id
                      ? 'bg-cyan-600/15 border-cyan-500/40'
                      : 'bg-slate-900/60 border-slate-800'
                  }`}
                >
                  <FileAudio className="w-4 h-4 text-cyan-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-medium text-sm text-white truncate">{t.title}</div>
                    <div className="text-xs text-slate-400 mt-1 uppercase">
                      {t.payload.language}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-8">
              {selectedTrans ? (
                <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-lg font-bold text-white">{selectedTrans.title}</h2>
                    <button
                      type="button"
                      onClick={() => copyTranscript(selectedTrans.payload.transcript)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 inline-flex items-center gap-1.5"
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copied ? 'Nusxalandi' : 'Nusxalash'}
                    </button>
                  </div>

                  <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-4 text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
                    {selectedTrans.payload.transcript}
                  </div>

                  <div className="rounded-xl bg-cyan-950/20 border border-cyan-500/20 p-4 space-y-2">
                    <div className="text-xs font-semibold text-cyan-300">Qisqa xulosa</div>
                    <p className="text-xs text-slate-300">{selectedTrans.payload.summary}</p>
                    {selectedTrans.payload.keyPoints?.length > 0 && (
                      <ul className="list-disc list-inside text-xs text-slate-300 space-y-1 pt-1">
                        {selectedTrans.payload.keyPoints.map((kp, i) => (
                          <li key={i}>{kp}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-slate-900/40 border border-slate-800 p-12 text-center text-slate-500 text-sm">
                  Audio fayl yuklang yoki mikrofondan ovoz yozib matnga aylantiring.
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <>
          <form
            onSubmit={handleGenerate}
            className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Audio dars sarlavhasi"
                className="md:col-span-2 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              />
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              >
                <option value="podcast">Podkast uslubi</option>
                <option value="lecture">Ma’ruza uslubi</option>
                <option value="simple">Sodda tushuntirish</option>
              </select>
            </div>
            <textarea
              rows={4}
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              placeholder="Audio darsga aylantiriladigan matnni kiriting..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2"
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
                      ? 'bg-cyan-600/15 border-cyan-500/40'
                      : 'bg-slate-900/60 border-slate-800'
                  }`}
                >
                  <div className="font-medium text-sm text-white truncate">{item.title}</div>
                  <div className="text-xs text-slate-400 mt-1">
                    {item.payload.estimatedMinutes} daqiqa • {item.payload.style}
                  </div>
                </div>
              ))}
            </div>

            <div className="lg:col-span-8">
              {selected ? (
                <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-white">{selected.title}</h2>
                    <button
                      type="button"
                      onClick={togglePlay}
                      disabled={ttsLoading}
                      className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold inline-flex items-center gap-2"
                    >
                      {ttsLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : speaking ? (
                        <Square className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                      {speaking ? 'To‘xtatish' : 'Tinglash'}
                    </button>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {selected.payload.script}
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl bg-slate-900/40 border border-slate-800 p-12 text-center text-slate-500 text-sm">
                  Audio dars yaratish uchun yuqoridagi formani to‘ldiring.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
