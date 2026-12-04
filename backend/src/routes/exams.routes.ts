import { Router } from 'express';
import multer from 'multer';
import { ExamSessionModel, IExamQuestion } from '../models/ExamSession';
import { generateJSON } from '../services/ai.service';
import { extractTextFromPdfBuffer } from '../services/export.service';
import {
  createRecord,
  deleteRecordById,
  getRecordById,
  listRecords,
  updateRecordById,
} from '../services/store.service';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });

interface GeneratedExam {
  questions: IExamQuestion[];
  studyPlan: string[];
}

router.get('/', async (req, res) => {
  try {
    const userId = (req.query.userId as string) || 'demo-student';
    const items = await listRecords(ExamSessionModel, 'exams', { userId });
    res.json({ items });
  } catch (err) {
    res.status(500).json({ error: 'Imtihonlarni olishda xatolik', details: String(err) });
  }
});

router.post('/generate', upload.single('file'), async (req, res) => {
  try {
    const {
      subject,
      topicText = '',
      examType = 'oraliq',
      questionCount = 20,
      userId = 'demo-student',
    } = req.body as {
      subject?: string;
      topicText?: string;
      examType?: 'oraliq' | 'yakuniy' | 'amaliy';
      questionCount?: string | number;
      userId?: string;
    };

    let sourceContent = topicText;
    if (req.file && req.file.mimetype === 'application/pdf') {
      const pdfText = await extractTextFromPdfBuffer(req.file.buffer);
      sourceContent = `${sourceContent}\n${pdfText}`.trim();
    }

    if (!subject?.trim() && !sourceContent.trim()) {
      return res.status(400).json({ error: 'Fan nomi yoki ma’ruza matni/PDF kiritilishi shart' });
    }

    const finalSubject = subject?.trim() || 'Yuklangan ma’ruza';
    const count = [10, 20, 30, 50].includes(Number(questionCount)) ? Number(questionCount) : 20;
    const durationMinutes = Math.round(count * 1.5);

    const generated = await generateJSON<GeneratedExam>(
      `"${finalSubject}" fani bo‘yicha ${examType} nazorat uchun ${count} ta test savoli tuz.
${sourceContent ? `Asosiy manba matni:\n${sourceContent.slice(0, 6000)}` : ''}
JSON formati:
{
  "questions": [
    {
      "id": 1,
      "question": "Savol matni?",
      "options": ["A varianti", "B varianti", "C varianti", "D varianti"],
      "correctIndex": 0,
      "explanation": "To'g'ri javob izohi",
      "topicTag": "Mavzu tegi"
    }
  ],
  "studyPlan": ["1-kun: ...", "2-kun: ..."]
}`,
      'Sen universitet imtihonlariga tayyorlovchi professional metodist va testolog AI san.',
      () => {
        const questions: IExamQuestion[] = Array.from({ length: count }, (_, idx) => {
          const n = idx + 1;
          const correctIndex = idx % 4;
          const tags = ['Nazariya', 'Amaliyot', 'Terminologiya', 'Tahlil'];
          return {
            id: n,
            question: `${finalSubject} (${examType} nazorat) — ${n}-savol: Ushbu mavzuning asosiy tamoyili va qo‘llanilish sohasi qaysi javobda to‘g‘ri ko‘rsatilgan?`,
            options: [
              `Tizimli yondashuv va ${finalSubject} metodologiyasiga asoslangan asosiy tamoyil`,
              `Faqat nazariy taxminlarga tayanuvchi yondashuv`,
              `Amaliyot bilan bog‘liq bo‘lmagan ikkilamchi jarayon`,
              `Yuqoridagilarning barchasi noto‘g‘ri`,
            ].map((opt, oIdx) => {
              // Rotate so correctIndex varies naturally
              const shifted = (oIdx - correctIndex + 4) % 4;
              return [
                `Tizimli yondashuv va ${finalSubject} metodologiyasiga asoslangan asosiy tamoyil`,
                `Faqat nazariy taxminlarga tayanuvchi yondashuv`,
                `Amaliyot bilan bog‘liq bo‘lmagan ikkilamchi jarayon`,
                `Yuqoridagilarning barchasi noto‘g‘ri`,
              ][shifted];
            }),
            correctIndex,
            explanation: `To‘g‘ri javob tizimli yondashuv va ${finalSubject}ning asosiy metodologik qoidalariga tayanadi.`,
            topicTag: tags[idx % tags.length],
          };
        });

        return {
          questions,
          studyPlan: [
            `1-bosqich: ${finalSubject} bo‘yicha asosiy ta’rif va tushunchalarni takrorlash`,
            `2-bosqich: Murakkab mavzular va formulalar ustida mashq qilish`,
            `3-bosqich: Vaqt bilan ${count} talik simulyatsiyani qayta topshirish`,
          ],
        };
      }
    );

    const saved = await createRecord(ExamSessionModel, 'exams', {
      userId,
      title: `${finalSubject} — ${examType.toUpperCase()} (${count} savol)`,
      subject: finalSubject,
      examType,
      totalQuestions: generated.questions.length,
      durationMinutes,
      questions: generated.questions,
      userAnswers: {},
      weakTopics: [],
      studyPlan: generated.studyPlan,
      completed: false,
    });

    res.status(201).json({ item: saved });
  } catch (err) {
    res.status(500).json({ error: 'Imtihon yaratishda xatolik', details: String(err) });
  }
});

router.post('/:id/submit', async (req, res) => {
  try {
    const exam = await getRecordById(ExamSessionModel, 'exams', req.params.id);
    if (!exam) return res.status(404).json({ error: 'Imtihon topilmadi' });

    const { answers = {} } = req.body as { answers?: Record<string, number> };
    const questions = (exam.questions as IExamQuestion[]) || [];
    let correct = 0;
    const weakSet = new Set<string>();

    for (const q of questions) {
      const userChoice = answers[String(q.id)];
      if (userChoice === q.correctIndex) {
        correct++;
      } else if (q.topicTag) {
        weakSet.add(q.topicTag);
      }
    }

    const score = questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0;
    const updated = await updateRecordById(ExamSessionModel, 'exams', req.params.id, {
      userAnswers: answers,
      score,
      weakTopics: Array.from(weakSet),
      completed: true,
    });

    res.json({ item: updated, correct, total: questions.length, score });
  } catch (err) {
    res.status(500).json({ error: 'Natijani saqlashda xatolik', details: String(err) });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const ok = await deleteRecordById(ExamSessionModel, 'exams', req.params.id);
    if (!ok) return res.status(404).json({ error: 'Imtihon topilmadi' });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: 'O‘chirishda xatolik', details: String(err) });
  }
});

export default router;
