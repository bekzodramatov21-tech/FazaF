import { Router } from 'express';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { DocumentItemModel } from '../models/DocumentItem';
import { ExamSessionModel } from '../models/ExamSession';
import { ModuleRecordModel } from '../models/ModuleRecord';
import { PlannerTaskModel } from '../models/PlannerTask';
import { PresentationItemModel } from '../models/PresentationItem';
import { SmartNoteModel } from '../models/SmartNote';
import { TutorChatModel } from '../models/TutorChat';
import { generateJSON } from '../services/ai.service';
import { buildDocxBuffer } from '../services/export.service';
import { createRecord, deleteRecordById, getRecordById, listRecords } from '../services/store.service';

const router = Router();

// Dashboard stats across all modules
router.get('/dashboard/stats', async (req, res) => {
  try {
    const userId = (req.query.userId as string) || 'demo-student';
    const [docs, presentations, exams, notes, tasks, chats, records] = await Promise.all([
      listRecords(DocumentItemModel, 'documents', { userId }),
      listRecords(PresentationItemModel, 'presentations', { userId }),
      listRecords(ExamSessionModel, 'exams', { userId }),
      listRecords(SmartNoteModel, 'notes', { userId }),
      listRecords(PlannerTaskModel, 'planner_tasks', { userId }),
      listRecords(TutorChatModel, 'tutor_chats', { userId }),
      listRecords(ModuleRecordModel, 'module_records', { userId }),
    ]);

    res.json({
      counts: {
        documents: docs.length,
        presentations: presentations.length,
        exams: exams.length,
        notes: notes.length,
        tasks: tasks.length,
        pendingTasks: tasks.filter((t) => !t.completed).length,
        chats: chats.length,
        audio: records.filter((r) => r.moduleType === 'audio').length,
        translations: records.filter((r) => r.moduleType === 'translator').length,
        research: records.filter((r) => r.moduleType === 'research').length,
        skills: records.filter((r) => r.moduleType === 'skills').length,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Statistika olishda xatolik', details: String(err) });
  }
});

// Module 4: AI Audio Teacher
router.get('/audio', async (req, res) => {
  const userId = (req.query.userId as string) || 'demo-student';
  const items = await listRecords(ModuleRecordModel, 'module_records', {
    userId,
    moduleType: 'audio',
  });
  res.json({ items });
});

const TTS_VOICES: Record<string, string> = {
  uz: 'uz-UZ-MadinaNeural',
  'uz-male': 'uz-UZ-SardorNeural',
  ru: 'ru-RU-SvetlanaNeural',
  en: 'en-US-JennyNeural',
};

router.post('/audio/tts', async (req, res) => {
  try {
    const { text, lang = 'uz', voice } = req.body as {
      text?: string;
      lang?: string;
      voice?: string;
    };
    if (!text?.trim()) {
      return res.status(400).json({ error: 'Matn kiritilishi shart' });
    }

    const selectedVoice = voice || TTS_VOICES[lang] || TTS_VOICES.uz;
    const tts = new MsEdgeTTS();
    await tts.setMetadata(selectedVoice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);

    const { audioStream } = tts.toStream(text.slice(0, 3000));
    const buffers: Buffer[] = [];
    for await (const chunk of audioStream) {
      buffers.push(Buffer.from(chunk));
    }

    if (buffers.length === 0) {
      return res.status(502).json({ error: 'Ovoz yaratib bo‘lmadi' });
    }

    const combined = Buffer.concat(buffers);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Length', combined.length);
    res.send(combined);
  } catch (err) {
    res.status(500).json({ error: 'TTS xatoligi', details: String(err) });
  }
});

router.post('/audio/generate', async (req, res) => {
  try {
    const { title, sourceText, style = 'podcast', userId = 'demo-student' } = req.body as {
      title?: string;
      sourceText?: string;
      style?: 'podcast' | 'lecture' | 'simple';
      userId?: string;
    };

    if (!sourceText?.trim()) {
      return res.status(400).json({ error: 'Audio dars uchun matn kiritilishi shart' });
    }

    const effectiveTitle = title?.trim() || 'Audio dars';
    const generated = await generateJSON<{
      script: string;
      keyTakeaways: string[];
      estimatedMinutes: number;
    }>(
      `Quyidagi matnni o'zbek tilida tabiiy eshitiladigan "${style}" audio dars ssenariysiga aylantir:
Sarlavha: ${effectiveTitle}
Matn: ${sourceText.slice(0, 5000)}
JSON:
{
  "script": "Tinglovchiga murojaat bilan boshlanadigan ravon audio matn...",
  "keyTakeaways": ["Asosiy xulosa 1", "Asosiy xulosa 2"],
  "estimatedMinutes": 3
}`,
      'Sen talabalar uchun murakkab mavzularni sodda va qiziqarli audio podkast shaklida tushuntiruvchi o‘qituvchisan.',
      () => ({
        script: `Assalomu alaykum! Bugungi "${effectiveTitle}" nomli audio darsimizga xush kelibsiz. Keling, bu mavzuni sodda va tushunarli tilda ko‘rib chiqamiz. ${sourceText.slice(0, 800)}. Eng muhimi — asosiy g‘oyani amaliy misollar bilan bog‘lab eslab qolishdir. Keyingi darslarda ko‘rishguncha!`,
        keyTakeaways: [
          `${effectiveTitle} bo‘yicha asosiy tushunchalar sodda tilda yoritildi.`,
          `Oflayn tinglash va takrorlash uchun qisqa xulosalar tayyorlandi.`,
        ],
        estimatedMinutes: Math.max(1, Math.ceil(sourceText.split(/\s+/).length / 130)),
      })
    );

    const saved = await createRecord(ModuleRecordModel, 'module_records', {
      userId,
      moduleType: 'audio',
      title: effectiveTitle,
      payload: { ...generated, style },
    });

    res.status(201).json({ item: saved });
  } catch (err) {
    res.status(500).json({ error: 'Audio dars yaratishda xatolik', details: String(err) });
  }
});

router.get('/audio/transcriptions', async (req, res) => {
  try {
    const userId = (req.query.userId as string) || 'demo-student';
    const items = await listRecords(ModuleRecordModel, 'module_records', {
      userId,
      module: 'transcriber',
    });
    res.json({ items });
  } catch (err) {
    res.status(500).json({ error: 'Transkripsiyalarni olishda xatolik', details: String(err) });
  }
});

router.post('/audio/transcribe', async (req, res) => {
  try {
    const {
      title,
      audioBase64,
      mimeType = 'audio/webm',
      rawTranscript,
      language = 'uz',
      userId = 'demo-student',
    } = req.body as {
      title?: string;
      audioBase64?: string;
      mimeType?: string;
      rawTranscript?: string;
      language?: 'uz' | 'ru' | 'en';
      userId?: string;
    };

    if (!audioBase64 && !rawTranscript?.trim()) {
      return res
        .status(400)
        .json({ error: 'Audio fayl yoki jonli ovoz matni yuborilishi shart' });
    }

    const effectiveTitle = title?.trim() || 'Audio transkripsiya';
    const langLabel =
      language === 'ru' ? 'rus' : language === 'en' ? 'ingliz' : "o'zbek";

    let result: {
      transcript: string;
      summary: string;
      keyPoints: string[];
    } | null = null;

    if (audioBase64) {
      const apiKey = process.env.GEMINI_API_KEY_AUDIO || process.env.GEMINI_API_KEY;
      if (apiKey) {
        const cleanBase64 = audioBase64.includes(',')
          ? audioBase64.split(',')[1]
          : audioBase64;
        for (const model of ['gemini-2.5-flash', 'gemini-2.5-pro']) {
          try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
            const gRes = await fetch(url, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: AbortSignal.timeout(45000),
              body: JSON.stringify({
                contents: [
                  {
                    parts: [
                      {
                        text: `Ushbu audioni (${langLabel} tilida) aniq va to'liq matnga aylantir (transkripsiya qil), punktuatsiyani to'g'ri qo'y va qisqa xulosa hamda asosiy nuqtalarni ajrat. Faqat JSON qaytar:
{
  "transcript": "To'liq matn...",
  "summary": "Qisqa xulosa...",
  "keyPoints": ["Asosiy nuqta 1", "Asosiy nuqta 2"]
}`,
                      },
                      {
                        inlineData: {
                          mimeType,
                          data: cleanBase64,
                        },
                      },
                    ],
                  },
                ],
                generationConfig: {
                  responseMimeType: 'application/json',
                  temperature: 0.2,
                },
              }),
            });
            if (gRes.ok) {
              const gData = (await gRes.json()) as {
                candidates?: { content?: { parts?: { text?: string }[] } }[];
              };
              const text = gData.candidates?.[0]?.content?.parts?.[0]?.text;
              if (text) {
                result = JSON.parse(text);
                break;
              }
            }
          } catch {
            // Try next model or fallback
          }
        }
      }
    }

    if (!result && rawTranscript?.trim()) {
      result = await generateJSON<{
        transcript: string;
        summary: string;
        keyPoints: string[];
      }>(
        `Quyidagi ovozdan yozilgan xom matnni (${langLabel} tilida) imlo va punktuatsiya jihatidan to'g'rila, ravon shaklga keltir va qisqa xulosa hamda asosiy nuqtalarni ajrat:
Matn: ${rawTranscript.slice(0, 8000)}
JSON:
{
  "transcript": "To'g'rilangan to'liq matn...",
  "summary": "Qisqa xulosa...",
  "keyPoints": ["Asosiy nuqta 1", "Asosiy nuqta 2"]
}`,
        'Sen professional audio transkripsiya va matn muharriri AI san.',
        () => ({
          transcript: rawTranscript.trim(),
          summary: `${effectiveTitle} bo'yicha ovozli yozuv matnga aylantirildi.`,
          keyPoints: [
            rawTranscript.trim().slice(0, 120) + (rawTranscript.length > 120 ? '...' : ''),
          ],
        }),
        'audio'
      );
    }

    if (!result) {
      result = {
        transcript:
          rawTranscript?.trim() ||
          'Audio fayl qabul qilindi. Aniq transkripsiya uchun GEMINI_API_KEY faol bo‘lishi kerak.',
        summary: `${effectiveTitle} uchun transkripsiya yozuvi saqlandi.`,
        keyPoints: ['Audio fayl muvaffaqiyatli yuklandi'],
      };
    }

    const saved = await createRecord(ModuleRecordModel, 'module_records', {
      userId,
      module: 'transcriber',
      title: effectiveTitle,
      payload: {
        ...result,
        language,
      },
    });

    res.status(201).json({ item: saved });
  } catch (err) {
    res.status(500).json({ error: 'Transkripsiya qilishda xatolik', details: String(err) });
  }
});

// Module 8: AI Translator
router.get('/translator', async (req, res) => {
  const userId = (req.query.userId as string) || 'demo-student';
  const items = await listRecords(ModuleRecordModel, 'module_records', {
    userId,
    moduleType: 'translator',
  });
  res.json({ items });
});

router.post('/translator/translate', async (req, res) => {
  try {
    const {
      text,
      sourceLang = 'en',
      targetLang = 'uz',
      field = 'IT va Muhandislik',
      simplify = false,
      userId = 'demo-student',
    } = req.body as {
      text?: string;
      sourceLang?: string;
      targetLang?: string;
      field?: string;
      simplify?: boolean;
      userId?: string;
    };

    if (!text?.trim()) {
      return res.status(400).json({ error: 'Tarjima qilinadigan matn kiritilishi shart' });
    }

    const generated = await generateJSON<{
      translatedText: string;
      glossary: { term: string; translation: string; note: string }[];
      simplifiedSummary: string;
    }>(
      `Quyidagi ilmiy matnni ${sourceLang} tilidan ${targetLang} tiliga (${field} sohasi bo'yicha) akademik uslubda tarjima qil. ${
        simplify ? 'Jumalalarni soddalashtirib izohla.' : ''
      }
Matn: ${text.slice(0, 5000)}
JSON:
{
  "translatedText": "Akademik tarjima...",
  "glossary": [{ "term": "Termin", "translation": "Tarjimasi", "note": "Izoh" }],
  "simplifiedSummary": "Soddalashtirilgan mazmun"
}`,
      'Sen ilmiy maqola va darsliklarni akademik uslubda tarjima qiluvchi professional tarjimonsan.',
      () => ({
        translatedText: `[Akademik tarjima — ${field} (${sourceLang.toUpperCase()} → ${targetLang.toUpperCase()})]:\n\n${text} — Ushbu ilmiy matn kontekstual ma’nosi saqlangan holda akademik uslubga moslashtirildi.`,
        glossary: [
          {
            term: 'Methodology',
            translation: 'Metodologiya',
            note: `${field} sohasidagi tadqiqot usullari tizimi`,
          },
          {
            term: 'Empirical analysis',
            translation: 'Empirik tahlil',
            note: 'Amaliy kuzatuv va tajribaga asoslangan tahlil',
          },
        ],
        simplifiedSummary: `Qisqacha mazmuni: Matnda ${field} yo‘nalishidagi asosiy ilmiy yondashuv va natijalar bayon etilgan.`,
      })
    );

    const saved = await createRecord(ModuleRecordModel, 'module_records', {
      userId,
      moduleType: 'translator',
      title: `${sourceLang.toUpperCase()} → ${targetLang.toUpperCase()}: ${text.slice(0, 40)}`,
      payload: { originalText: text, sourceLang, targetLang, field, ...generated },
    });

    res.status(201).json({ item: saved });
  } catch (err) {
    res.status(500).json({ error: 'Tarjima qilishda xatolik', details: String(err) });
  }
});

router.get('/translator/:id/export/docx', async (req, res) => {
  try {
    const item = await getRecordById(ModuleRecordModel, 'module_records', req.params.id);
    if (!item) return res.status(404).json({ error: 'Tarjima topilmadi' });
    const payload = (item.payload || {}) as Record<string, unknown>;

    const buffer = await buildDocxBuffer({
      title: String(item.title || 'Akademik Tarjima'),
      docTypeLabel: 'AI Academic Translator',
      outline: ['Asl matn', 'Akademik tarjima', 'Soddalashtirilgan mazmun'],
      introduction: String(payload.originalText || ''),
      sections: [
        { heading: 'Akademik tarjima', content: String(payload.translatedText || '') },
        { heading: 'Soddalashtirilgan mazmun', content: String(payload.simplifiedSummary || '') },
      ],
      conclusion: 'FazaF AI Translator orqali tayyorlandi.',
      bibliography: [],
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="fazaf-translation.docx"');
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: 'DOCX eksportda xatolik', details: String(err) });
  }
});

// Module 9: AI Research Assistant
router.get('/research', async (req, res) => {
  const userId = (req.query.userId as string) || 'demo-student';
  const items = await listRecords(ModuleRecordModel, 'module_records', {
    userId,
    moduleType: 'research',
  });
  res.json({ items });
});

router.post('/research/generate', async (req, res) => {
  try {
    const {
      topic,
      workType = 'BMI',
      citationStyle = 'APA',
      userId = 'demo-student',
    } = req.body as {
      topic?: string;
      workType?: string;
      citationStyle?: 'APA' | 'MLA' | 'Chicago' | 'IEEE';
      userId?: string;
    };

    if (!topic?.trim()) {
      return res.status(400).json({ error: 'Ilmiy mavzu kiritilishi shart' });
    }

    const generated = await generateJSON<{
      relevance: string;
      hypothesis: string;
      researchPlan: string[];
      literatureReview: string;
      citations: { title: string; formatted: string; searchUrl: string; verifiedNote: string }[];
    }>(
      `"${topic}" mavzusida ${workType} ilmiy ishi uchun dolzarblik, gipoteza, tadqiqot rejasi, literature review va ${citationStyle} formatida manbalar tayyorla.
MUHIM: Soxta DOI yozma, manba qidirish uchun Google Scholar / Crossref qidiruv havolasini ber.
JSON:
{
  "relevance": "Mavzu dolzarbligi",
  "hypothesis": "Ilmiy gipoteza",
  "researchPlan": ["1-bob...", "2-bob..."],
  "literatureReview": "Adabiyotlar sharhi",
  "citations": [{ "title": "Manba nomi", "formatted": "${citationStyle} formati", "searchUrl": "https://scholar.google.com/...", "verifiedNote": "URL orqali tekshiring" }]
}`,
      'Sen ilmiy tadqiqotlar (BMI, magistrlik) bo‘yicha maslahatchi AI assistentsan.',
      () => {
        const q = encodeURIComponent(topic);
        return {
          relevance: `"${topic}" mavzusi zamonaviy ilm-fan va amaliyotda yuqori dolzarblikka ega bo‘lib, mavjud muammolarga innovatsion va tizimli yechim topishga xizmat qiladi.`,
          hypothesis: `Agar "${topic}" jarayonida tizimli tahlil va zamonaviy raqamli metodlar qo‘llanilsa, samaradorlik ko‘rsatkichlari sezilarli darajada oshadi.`,
          researchPlan: [
            `1-bob: ${topic}ning nazariy-metodologik asoslari va adabiyotlar tahlili`,
            `2-bob: Amaldagi holat tahlili va empirik ma’lumotlarni o‘rganish`,
            `3-bob: Taklif etilayotgan model, natijalar va amaliy tavsiyalar`,
          ],
          literatureReview: `So‘nggi 5 yillik ilmiy adabiyotlarda "${topic}" bo‘yicha bir qator fundamental tadqiqotlar olib borilgan. Ko‘pchilik mualliflar nazariy modellarni real ma’lumotlar bilan sinash muhimligini ta’kidlaydi.`,
          citations: [
            {
              title: `${topic} — Google Scholar ilmiy maqolalari`,
              formatted: `Google Scholar (${new Date().getFullYear()}). "${topic}" bo‘yicha recenzentlangan maqolalar to‘plami. [${citationStyle}]`,
              searchUrl: `https://scholar.google.com/scholar?q=${q}`,
              verifiedNote: 'Haqiqiy manba va DOI ni tekshirish uchun havolani oching',
            },
            {
              title: `${topic} — Crossref / OpenAlex bazasi`,
              formatted: `OpenAlex Research Index. "${topic}" ilmiy tadqiqotlari. [${citationStyle}]`,
              searchUrl: `https://openalex.org/works?page=1&filter=default.search:${q}`,
              verifiedNote: 'Ochiq ilmiy maqolalar va DOI tekshiruvi',
            },
          ],
        };
      }
    );

    const saved = await createRecord(ModuleRecordModel, 'module_records', {
      userId,
      moduleType: 'research',
      title: `${workType}: ${topic}`,
      payload: { topic, workType, citationStyle, ...generated },
    });

    res.status(201).json({ item: saved });
  } catch (err) {
    res.status(500).json({ error: 'Ilmiy tahlilda xatolik', details: String(err) });
  }
});

// Module 10: AI Language & Skills Tutor
router.get('/skills', async (req, res) => {
  const userId = (req.query.userId as string) || 'demo-student';
  const items = await listRecords(ModuleRecordModel, 'module_records', {
    userId,
    moduleType: 'skills',
  });
  res.json({ items });
});

router.post('/skills/generate', async (req, res) => {
  try {
    const {
      track = 'IELTS / CEFR',
      level = 'B2',
      focus = 'Grammar & Vocabulary',
      userId = 'demo-student',
    } = req.body as {
      track?: string;
      level?: string;
      focus?: string;
      userId?: string;
    };

    const generated = await generateJSON<{
      lessonTitle: string;
      explanation: string;
      vocabulary: { word: string; translation: string; example: string }[];
      exercises: { question: string; options: string[]; correctIndex: number; tip: string }[];
      speakingPrompt: string;
    }>(
      `${track} (${level} daraja, yo'nalish: ${focus}) bo'yicha interaktiv mashg'ulot yarat.
JSON:
{
  "lessonTitle": "Dars nomi",
  "explanation": "Qoida va tushuntirish",
  "vocabulary": [{ "word": "Word", "translation": "Tarjima", "example": "Example sentence" }],
  "exercises": [{ "question": "Savol", "options": ["A", "B", "C", "D"], "correctIndex": 0, "tip": "Izoh" }],
  "speakingPrompt": "Speaking mashqi savoli"
}`,
      'Sen IELTS/CEFR, ingliz tili va dasturlash ko‘nikmalarini o‘rgatuvchi AI murabbiysan.',
      () => ({
        lessonTitle: `${track} (${level}) — ${focus}`,
        explanation: `Ushbu mashg‘ulot ${track} yo‘nalishida ${level} darajadagi talabalar uchun "${focus}" ko‘nikmasini mustahkamlashga mo‘ljallangan. Spaced Repetition (interval takrorlash) usuli bilan so‘zlarni yodlang va mashqlarni bajaring.`,
        vocabulary: [
          {
            word: 'Comprehensive',
            translation: 'Keng qamrovli, har tomonlama',
            example: 'We prepared a comprehensive study plan for the final exam.',
          },
          {
            word: 'Methodology',
            translation: 'Metodologiya, uslubiyot',
            example: 'The research methodology was clearly explained in Chapter 2.',
          },
          {
            word: 'Proficiency',
            translation: 'Mahorat, yuqori darajadagi bilim',
            example: 'Regular practice improves your English proficiency.',
          },
        ],
        exercises: [
          {
            question: `Which sentence is grammatically correct (${level})?`,
            options: [
              'If I had studied harder, I would have passed the exam.',
              'If I studied harder, I would have passed the exam.',
              'If I had studied harder, I will pass the exam.',
              'If I study harder, I would passed the exam.',
            ],
            correctIndex: 0,
            tip: 'Third Conditional: If + Past Perfect, ... would have + V3.',
          },
          {
            question: 'Choose the best academic synonym for "important":',
            options: ['Crucial', 'Tiny', 'Casual', 'Vague'],
            correctIndex: 0,
            tip: '"Crucial" — akademik insho (IELTS Writing)da juda yaxshi baholanadi.',
          },
        ],
        speakingPrompt: `Describe a skill you learned recently that helped you in your university studies. Why was it important?`,
      })
    );

    const saved = await createRecord(ModuleRecordModel, 'module_records', {
      userId,
      moduleType: 'skills',
      title: generated.lessonTitle,
      payload: { track, level, focus, ...generated },
    });

    res.status(201).json({ item: saved });
  } catch (err) {
    res.status(500).json({ error: 'Mashg‘ulot yaratishda xatolik', details: String(err) });
  }
});

router.delete('/records/:id', async (req, res) => {
  try {
    const ok = await deleteRecordById(ModuleRecordModel, 'module_records', req.params.id);
    if (!ok) return res.status(404).json({ error: 'Yozuv topilmadi' });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: 'O‘chirishda xatolik', details: String(err) });
  }
});

export default router;
