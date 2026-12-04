import { Router } from 'express';
import multer from 'multer';
import { IFlashcard, SmartNoteModel } from '../models/SmartNote';
import { generateJSON } from '../services/ai.service';
import { extractTextFromPdfBuffer } from '../services/export.service';
import { createRecord, deleteRecordById, listRecords } from '../services/store.service';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });

interface GeneratedSmartNote {
  title: string;
  shortSummary: string;
  detailedNotes: string;
  keyRules: string[];
  formulasAndTerms: { term: string; explanation: string }[];
  flashcards: IFlashcard[];
  reviewQuestions: string[];
}

router.get('/', async (req, res) => {
  try {
    const userId = (req.query.userId as string) || 'demo-student';
    const items = await listRecords(SmartNoteModel, 'notes', { userId });
    res.json({ items });
  } catch (err) {
    res.status(500).json({ error: 'Konspektlarni olishda xatolik', details: String(err) });
  }
});

router.post('/generate', upload.single('file'), async (req, res) => {
  try {
    const { title = '', text = '', userId = 'demo-student' } = req.body as {
      title?: string;
      text?: string;
      userId?: string;
    };

    let content = text;
    let sourceName = 'Matn';
    if (req.file) {
      sourceName = req.file.originalname;
      if (req.file.mimetype === 'application/pdf') {
        const pdfText = await extractTextFromPdfBuffer(req.file.buffer);
        content = `${content}\n${pdfText}`.trim();
      } else {
        content = `${content}\n${req.file.buffer.toString('utf-8')}`.trim();
      }
    }

    if (!content.trim()) {
      return res.status(400).json({ error: 'Konspekt uchun matn yoki PDF fayl yuboring' });
    }

    const effectiveTitle = title.trim() || sourceName || 'Aqlli konspekt';

    const generated = await generateJSON<GeneratedSmartNote>(
      `Quyidagi darslik/ma'ruza matnidan talaba uchun aqlli konspekt, qoidalar, terminlar, flashcardlar va nazorat savollari yarat:
Sarlavha: ${effectiveTitle}
Matn:
${content.slice(0, 7000)}

JSON formati:
{
  "title": "Sarlavha",
  "shortSummary": "Qisqa xulosa",
  "detailedNotes": "Batafsil konspekt",
  "keyRules": ["Qoida 1", "Qoida 2"],
  "formulasAndTerms": [{ "term": "Termin", "explanation": "Izoh" }],
  "flashcards": [{ "front": "Savol/Termin", "back": "Javob/Ta'rif" }],
  "reviewQuestions": ["Nazorat savoli 1", "Nazorat savoli 2"]
}`,
      'Sen katta ilmiy matnlarni talabalar uchun tushunarli konspekt va flashcardlarga aylantiruvchi AI assistentsan.',
      () => {
        const snippet = content.slice(0, 220).replace(/\s+/g, ' ');
        return {
          title: effectiveTitle,
          shortSummary: `Ushbu konspekt "${effectiveTitle}" materialining eng muhim g‘oyalari va asosiy tushunchalarini qisqa hamda tizimli shaklda jamlaydi. Asosiy mazmun: ${snippet}...`,
          detailedNotes: `1. Asosiy g‘oya: Materialda ${effectiveTitle} bo‘yicha fundamental tamoyillar yoritilgan.\n2. Tizimli tahlil: Mavzu nazariy qismlar va amaliy misollar bilan mustahkamlangan.\n3. Imtihon uchun muhim nuqtalar: Asosiy ta’riflar va bog‘liqliklarni yodda tutish tavsiya etiladi.`,
          keyRules: [
            `${effectiveTitle} doirasidagi asosiy tushunchalar o‘zaro mantiqiy bog‘liq.`,
            `Har bir nazariy qoidani amaliy misol bilan mustahkamlash zarur.`,
            `Takrorlashda flashcardlar va nazorat savollaridan foydalanish eslab qolishni 2x oshiradi.`,
          ],
          formulasAndTerms: [
            { term: 'Asosiy konsepsiya', explanation: `${effectiveTitle}ning markaziy ilmiy tushunchasi.` },
            { term: 'Metodologiya', explanation: `Masalalarni yechish va tahlil qilish usullari majmui.` },
            { term: 'Sintez', explanation: `Alohida qismlarni yagona tizimga birlashtirish jarayoni.` },
          ],
          flashcards: [
            { front: `${effectiveTitle}ning asosiy maqsadi nima?`, back: `Tizimli bilim berish va amaliy ko‘nikmani shakllantirish.` },
            { front: `Materialdagi eng muhim tamoyil qaysi?`, back: `Nazariya va amaliyotning uzviy bog‘liqligi.` },
            { front: `Tezkor takrorlash usuli?`, back: `Asosiy qoidalar va terminlarni kartochkalar orqali mashq qilish.` },
          ],
          reviewQuestions: [
            `${effectiveTitle}ning asosiy tushunchalarini o‘z so‘zingiz bilan tushuntirib bering.`,
            `Ushbu mavzu amaliyotda qanday muammolarni hal qilishga yordam beradi?`,
            `Materialdagi asosiy qoidalar o‘rtasida qanday bog‘liqlik bor?`,
          ],
        };
      }
    );

    const saved = await createRecord(SmartNoteModel, 'notes', {
      userId,
      sourceName,
      ...generated,
    });

    res.status(201).json({ item: saved });
  } catch (err) {
    res.status(500).json({ error: 'Konspekt yaratishda xatolik', details: String(err) });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const ok = await deleteRecordById(SmartNoteModel, 'notes', req.params.id);
    if (!ok) return res.status(404).json({ error: 'Konspekt topilmadi' });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: 'O‘chirishda xatolik', details: String(err) });
  }
});

export default router;
