import { Router } from 'express';
import { PlannerTaskModel } from '../models/PlannerTask';
import { generateJSON } from '../services/ai.service';
import {
  createRecord,
  deleteRecordById,
  listRecords,
  updateRecordById,
} from '../services/store.service';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const userId = (req.query.userId as string) || 'demo-student';
    const items = await listRecords(PlannerTaskModel, 'planner_tasks', { userId });
    res.json({ items });
  } catch (err) {
    res.status(500).json({ error: 'Rejalarni olishda xatolik', details: String(err) });
  }
});

router.post('/', async (req, res) => {
  try {
    const {
      title,
      subject = 'Umumiy',
      category = 'assignment',
      priority = 'urgent_important',
      dueDate = '',
      dayOfWeek,
      timeSlot,
      room,
      userId = 'demo-student',
    } = req.body as Record<string, unknown>;

    if (!String(title || '').trim()) {
      return res.status(400).json({ error: 'Vazifa nomi kiritilishi shart' });
    }

    const item = await createRecord(PlannerTaskModel, 'planner_tasks', {
      userId,
      title,
      subject,
      category,
      priority,
      dueDate,
      dayOfWeek,
      timeSlot,
      room,
      completed: false,
    });

    res.status(201).json({ item });
  } catch (err) {
    res.status(500).json({ error: 'Vazifa qo‘shishda xatolik', details: String(err) });
  }
});

router.post('/ai-plan', async (req, res) => {
  try {
    const { goal, examDate, userId = 'demo-student' } = req.body as {
      goal?: string;
      examDate?: string;
      userId?: string;
    };

    if (!goal?.trim()) {
      return res.status(400).json({ error: 'Maqsad yoki fan nomi kiritilishi shart' });
    }

    const generated = await generateJSON<{
      tasks: {
        title: string;
        subject: string;
        category: 'assignment' | 'exam' | 'schedule' | 'personal';
        priority: 'urgent_important' | 'not_urgent_important' | 'urgent_not_important' | 'neither';
        dueDate: string;
      }[];
    }>(
      `Talaba uchun "${goal}" maqsadi bo'yicha (imtihon/deadline: ${examDate || '7 kun ichida'}) 4 ta aniq o'qish vazifasini Eisenhower matritsasi bo'yicha tuz.
JSON:
{
  "tasks": [
    { "title": "...", "subject": "...", "category": "exam", "priority": "urgent_important", "dueDate": "2026-12-10" }
  ]
}`,
      'Sen talabalarning vaqtini boshqaruvchi AI rejalashtiruvchisan.',
      () => ({
        tasks: [
          {
            title: `${goal}: Asosiy ma’ruzalarni konspekt qilish`,
            subject: goal,
            category: 'exam',
            priority: 'urgent_important',
            dueDate: examDate || 'Ertaga',
          },
          {
            title: `${goal}: 30 talik test simulyatsiyasini yechish`,
            subject: goal,
            category: 'assignment',
            priority: 'not_urgent_important',
            dueDate: examDate || '2 kundan keyin',
          },
          {
            title: `${goal}: Flashcardlar orqali terminlarni takrorlash`,
            subject: goal,
            category: 'personal',
            priority: 'urgent_not_important',
            dueDate: examDate || '3 kundan keyin',
          },
        ],
      })
    );

    const createdItems = [];
    for (const t of generated.tasks) {
      const saved = await createRecord(PlannerTaskModel, 'planner_tasks', {
        userId,
        ...t,
        completed: false,
      });
      createdItems.push(saved);
    }

    res.status(201).json({ items: createdItems });
  } catch (err) {
    res.status(500).json({ error: 'AI reja tuzishda xatolik', details: String(err) });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const updated = await updateRecordById(PlannerTaskModel, 'planner_tasks', req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Vazifa topilmadi' });
    res.json({ item: updated });
  } catch (err) {
    res.status(500).json({ error: 'Yangilashda xatolik', details: String(err) });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const ok = await deleteRecordById(PlannerTaskModel, 'planner_tasks', req.params.id);
    if (!ok) return res.status(404).json({ error: 'Vazifa topilmadi' });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: 'O‘chirishda xatolik', details: String(err) });
  }
});

export default router;
