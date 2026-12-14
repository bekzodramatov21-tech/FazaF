import { Router } from 'express';
import { ITutorMessage, TutorChatModel } from '../models/TutorChat';
import { generateText } from '../services/ai.service';
import {
  createRecord,
  deleteRecordById,
  getRecordById,
  listRecords,
  updateRecordById,
} from '../services/store.service';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const userId = (req.query.userId as string) || 'demo-student';
    const items = await listRecords(TutorChatModel, 'tutor_chats', { userId });
    res.json({ items });
  } catch (err) {
    res.status(500).json({ error: 'Chatlarni olishda xatolik', details: String(err) });
  }
});

router.post('/chat', async (req, res) => {
  try {
    const {
      chatId,
      message,
      subject = 'Matematika',
      language = 'uz',
      contextText = '',
      userId = 'demo-student',
    } = req.body as {
      chatId?: string;
      message?: string;
      subject?: string;
      language?: 'uz' | 'ru' | 'en';
      contextText?: string;
      userId?: string;
    };

    if (!message?.trim()) {
      return res.status(400).json({ error: 'Savol matni bo‘sh bo‘lmasligi kerak' });
    }

    const langInstruction =
      language === 'ru'
        ? 'Rus tilida javob ber.'
        : language === 'en'
        ? 'Respond in English.'
        : 'O‘zbek tilida sodda va bosqichma-bosqich tushuntir.';

    const existing = chatId
      ? await getRecordById(TutorChatModel, 'tutor_chats', chatId)
      : null;
    const prevMessages = existing ? ((existing.messages as ITutorMessage[]) || []) : [];
    const recentHistory = prevMessages
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'Talaba' : 'Repetitor'}: ${m.content}`)
      .join('\n');

    const prompt = `${contextText ? `Kontekst (talaba yuklagan material):\n${contextText.slice(0, 3000)}\n\n` : ''}${recentHistory ? `Oldingi suhbat:\n${recentHistory}\n\n` : ''}Fan: ${subject}
Talabaning savoli: ${message}
${langInstruction}
Agar masala bo'lsa, bosqichma-bosqich yechimini ko'rsat. Tushunarsiz joylari bo'lmasin.`;

    const aiReply =
      (await generateText(
        prompt,
        `Sen talabaning shaxsiy AI repetitorisan (${subject} fani bo'yicha). Har doim aniq, misollar bilan va do'stona tushuntirasan.`,
        'tutor'
      )) ||
      `📚 **${subject} — Bosqichma-bosqich tushuntirish**\n\nSavolingiz: *"${message}"*\n\n1️⃣ **Asosiy tushuncha:** Ushbu mavzuni tushunish uchun avval berilgan shartlarni va asosiy qoidani ajratib olamiz.\n2️⃣ **Yechim / Tahlil bosqichi:** ${subject} qonuniyatlariga ko‘ra, masala mantiqiy ketma-ketlikda yechiladi. Agar bu formulali masala bo‘lsa, noma’lumni ajratib, ma’lum qiymatlarni o‘rniga qo‘yamiz.\n3️⃣ **Amaliy misol va xulosa:** Tushunarliroq bo‘lishi uchun har bir qadamni tekshirib chiqing. Agar yana boshqacha usulda tushuntirish kerak bo‘lsa, "boshqacha tushuntir" deb yozing!`;

    const userMsg: ITutorMessage = { role: 'user', content: message, createdAt: new Date() };
    const assistantMsg: ITutorMessage = {
      role: 'assistant',
      content: aiReply,
      createdAt: new Date(),
    };

    if (existing && chatId) {
      const updated = await updateRecordById(TutorChatModel, 'tutor_chats', chatId, {
        messages: [...prevMessages, userMsg, assistantMsg],
      });
      return res.json({ item: updated, reply: aiReply });
    }

    const created = await createRecord(TutorChatModel, 'tutor_chats', {
      userId,
      title: message.slice(0, 50),
      subject,
      language,
      messages: [userMsg, assistantMsg],
    });

    res.status(201).json({ item: created, reply: aiReply });
  } catch (err) {
    res.status(500).json({ error: 'Repetitor javobida xatolik', details: String(err) });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const ok = await deleteRecordById(TutorChatModel, 'tutor_chats', req.params.id);
    if (!ok) return res.status(404).json({ error: 'Chat topilmadi' });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: 'O‘chirishda xatolik', details: String(err) });
  }
});

export default router;
