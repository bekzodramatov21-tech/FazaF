import { Router } from 'express';
import { ISlide, PresentationItemModel } from '../models/PresentationItem';
import { buildTopicImageUrl, generateJSON } from '../services/ai.service';
import { buildPptxBuffer } from '../services/export.service';
import { createRecord, deleteRecordById, getRecordById, listRecords } from '../services/store.service';

const router = Router();

interface GeneratedPresentation {
  slides: ISlide[];
  speechScript: string;
}

router.get('/', async (req, res) => {
  try {
    const userId = (req.query.userId as string) || 'demo-student';
    const items = await listRecords(PresentationItemModel, 'presentations', { userId });
    res.json({ items });
  } catch (err) {
    res.status(500).json({ error: 'Taqdimotlarni olishda xatolik', details: String(err) });
  }
});

router.post('/generate', async (req, res) => {
  try {
    const {
      topic,
      slideCount = 10,
      theme = 'indigo',
      userId = 'demo-student',
    } = req.body as {
      topic?: string;
      slideCount?: number;
      theme?: 'indigo' | 'emerald' | 'slate' | 'amber';
      userId?: string;
    };

    if (!topic?.trim()) {
      return res.status(400).json({ error: 'Taqdimot mavzusi kiritilishi shart' });
    }

    const count = [5, 10, 15, 20].includes(Number(slideCount)) ? Number(slideCount) : 10;

    const generated = await generateJSON<GeneratedPresentation>(
      `"${topic}" mavzusida ${count} ta slayddan iborat professional o'zbekcha taqdimot yarat.
JSON formati:
{
  "slides": [
    {
      "slideNumber": 1,
      "title": "Slayd sarlavhasi",
      "bullets": ["Qisqa punkt 1", "Qisqa punkt 2", "Qisqa punkt 3"],
      "speakerNotes": "Spiker uchun izoh",
      "visualSuggestion": "Diagramma yoki rasm tavsiyasi"
    }
  ],
  "speechScript": "Himoya uchun to'liq nutq matni"
}`,
      'Sen talabalar uchun taqdimot va himoya nutqlarini tayyorlovchi AI dizayner va spikersan.',
      () => {
        const templates = [
          'Kirish va mavzu dolzarbligi',
          'Asosiy tushunchalar va ta’riflar',
          'Tarixiy rivojlanish va kontekst',
          'Tizimli arxitektura va tarkibiy qismlar',
          'Asosiy metodlar va texnologiyalar',
          'Amaliy qo‘llanilish sohalari',
          'Statistika va qiyosiy tahlil',
          'Afzalliklar va mavjud cheklovlar',
          'Kelajak istiqbollari va innovatsiyalar',
          'Xulosa va savol-javob',
        ];

        const slides: ISlide[] = Array.from({ length: count }, (_, idx) => {
          const title =
            idx === 0
              ? topic
              : idx === count - 1
              ? 'Xulosa va E’tiboringiz uchun rahmat!'
              : templates[idx % templates.length];

          return {
            slideNumber: idx + 1,
            title,
            bullets: [
              `${topic} bo‘yicha ${idx + 1}-asosiy yo‘nalish va tahlil`,
              `Amaliy ko‘rsatkichlar va muhim faktlar`,
              `Talabalar va tadqiqotchilar uchun asosiy xulosa`,
            ],
            speakerNotes: `${idx + 1}-slayd: "${title}" qismini tushuntirayotganda asosiy urg‘uni amaliy misollarga qarating.`,
            visualSuggestion:
              idx % 2 === 0
                ? 'Minimalistik infografika va blok-sxema'
                : 'Taqqoslash jadvali va ikonka to‘plami',
          };
        });

        return {
          slides,
          speechScript: `Assalomu alaykum hurmatli ustozlar va talabalar! Bugungi taqdimotim "${topic}" mavzusiga bag‘ishlangan. Ushbu ${count} ta slayd davomida biz mavzuning nazariy asoslari, amaliy ahamiyati va zamonaviy yechimlarini ko‘rib chiqamiz. Yakunda esa asosiy xulosalar bilan bo‘lishaman.`,
        };
      },
      'presentations'
    );

    const slidesWithImages = (generated.slides || []).map((s) => ({
      ...s,
      imageUrl: buildTopicImageUrl(s.visualSuggestion || `${topic} ${s.title}`, 1024, 576),
    }));

    const saved = await createRecord(PresentationItemModel, 'presentations', {
      userId,
      topic,
      slideCount: count,
      theme,
      slides: slidesWithImages,
      speechScript: generated.speechScript,
    });

    res.status(201).json({ item: saved });
  } catch (err) {
    res.status(500).json({ error: 'Taqdimot yaratishda xatolik', details: String(err) });
  }
});

router.get('/:id/export/pptx', async (req, res) => {
  try {
    const pres = await getRecordById(PresentationItemModel, 'presentations', req.params.id);
    if (!pres) return res.status(404).json({ error: 'Taqdimot topilmadi' });

    const buffer = await buildPptxBuffer({
      topic: String(pres.topic || 'Taqdimot'),
      theme: String(pres.theme || 'indigo'),
      slides: (pres.slides as ISlide[]) || [],
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="fazaf-presentation.pptx"');
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: 'PPTX eksport xatoligi', details: String(err) });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const ok = await deleteRecordById(PresentationItemModel, 'presentations', req.params.id);
    if (!ok) return res.status(404).json({ error: 'Taqdimot topilmadi' });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: 'O‘chirishda xatolik', details: String(err) });
  }
});

export default router;
