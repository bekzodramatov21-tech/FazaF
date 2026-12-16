import { Router } from 'express';
import { ISlide, PresentationItemModel, PresentationTheme } from '../models/PresentationItem';
import {
  buildTopicImageUrl,
  fetchTopicImageUrl,
  fetchWikipediaSummary,
  generateJSON,
} from '../services/ai.service';
import { buildPptxBuffer } from '../services/export.service';
import {
  createRecord,
  deleteRecordById,
  getRecordById,
  listRecords,
  updateRecordById,
} from '../services/store.service';

const router = Router();

interface GeneratedPresentation {
  slides: ISlide[];
  speechScript: string;
}

router.get('/', async (req, res) => {
  try {
    const userId = req.userId || 'demo-student';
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
      theme?: PresentationTheme;
      userId?: string;
    };

    if (!topic?.trim()) {
      return res.status(400).json({ error: 'Taqdimot mavzusi kiritilishi shart' });
    }

    const count = [5, 10, 15, 20].includes(Number(slideCount)) ? Number(slideCount) : 10;
    const wikiFacts = await fetchWikipediaSummary(topic);
    const wikiContext =
      wikiFacts.length > 0
        ? `\nMavzu bo'yicha real ma'lumotlar (Wikipedia):\n${wikiFacts.slice(0, 8).join(' ')}\n`
        : '';

    const generated = await generateJSON<GeneratedPresentation>(
      `"${topic}" mavzusida ${count} ta slayddan iborat chuqur, faktlarga boy professional o'zbekcha taqdimot yarat.${wikiContext}
Har bir slaydda aniq faktlar, raqamlar, misollar va inglizcha qisqa "imageQuery" (Wikipedia/Wikimedia'dan rasm qidirish uchun 2-3 ta kalit so'z) bo'lsin.
JSON formati:
{
  "slides": [
    {
      "slideNumber": 1,
      "title": "Slayd sarlavhasi",
      "bullets": ["Aniq fakt yoki tahlil 1", "Aniq fakt 2", "Amaliy misol 3"],
      "speakerNotes": "Spiker uchun batafsil izoh",
      "visualSuggestion": "Diagramma yoki rasm tavsiyasi",
      "imageQuery": "quantum computer processor"
    }
  ],
  "speechScript": "Himoya uchun to'liq nutq matni"
}`,
      'Sen talabalar uchun taqdimot va himoya nutqlarini tayyorlovchi AI dizayner va tadqiqotchisan.',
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

          const fact1 = wikiFacts[idx % Math.max(wikiFacts.length, 1)];
          const fact2 = wikiFacts[(idx + 1) % Math.max(wikiFacts.length, 1)];

          return {
            slideNumber: idx + 1,
            title,
            bullets: fact1
              ? [
                  fact1,
                  ...(fact2 && fact2 !== fact1 ? [fact2] : []),
                  `${topic} — ${title.toLowerCase()} bo‘yicha asosiy xulosa`,
                ]
              : [
                  `${topic} bo‘yicha ${idx + 1}-asosiy yo‘nalish va tahlil`,
                  `Amaliy ko‘rsatkichlar va muhim faktlar`,
                  `Talabalar va tadqiqotchilar uchun asosiy xulosa`,
                ],
            speakerNotes: `${idx + 1}-slayd: "${title}" qismini tushuntirayotganda asosiy urg‘uni amaliy misollarga qarating.`,
            visualSuggestion:
              idx % 2 === 0
                ? 'Minimalistik infografika va blok-sxema'
                : 'Taqqoslash jadvali va ikonka to‘plami',
            layout:
              idx === 0
                ? 'cover'
                : idx === count - 1
                ? 'closing'
                : idx % 3 === 1
                ? 'split-right'
                : idx % 3 === 2
                ? 'split-left'
                : 'cards',
          };
        });

        return {
          slides,
          speechScript: `Assalomu alaykum hurmatli ustozlar va talabalar! Bugungi taqdimotim "${topic}" mavzusiga bag‘ishlangan. Ushbu ${count} ta slayd davomida biz mavzuning nazariy asoslari, amaliy ahamiyati va zamonaviy yechimlarini ko‘rib chiqamiz. Yakunda esa asosiy xulosalar bilan bo‘lishaman.`,
        };
      },
      'presentations'
    );

    const slidesWithImages = await Promise.all(
      (generated.slides || []).map(async (s, idx) => {
        const query =
          (s as ISlide & { imageQuery?: string }).imageQuery || `${topic} ${s.title}`;
        const imageUrl = (await fetchTopicImageUrl(query)) || buildTopicImageUrl(query);
        const layouts = ['cover', 'split-right', 'split-left', 'cards', 'hero-top', 'timeline', 'stats', 'closing'];
        const layout = s.layout || (idx === 0 ? 'cover' : idx === (generated.slides?.length || 1) - 1 ? 'closing' : layouts[(idx % 6) + 1]);
        return {
          ...s,
          layout,
          imageUrl,
        };
      })
    );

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

router.post('/enhance', async (req, res) => {
  try {
    const {
      topic,
      theme = 'indigo',
      slides = [],
      userId = 'demo-student',
    } = req.body as {
      topic?: string;
      theme?: PresentationTheme;
      slides?: Array<{ title?: string; bullets?: string[] }>;
      userId?: string;
    };

    if (!topic?.trim() || !Array.isArray(slides) || slides.length === 0) {
      return res
        .status(400)
        .json({ error: 'Mavzu va kamida 1 ta slayd ma’lumoti kiritilishi shart' });
    }

    const cleanedSlides = slides.map((s, idx) => ({
      slideNumber: idx + 1,
      title: (s.title || `Slayd ${idx + 1}`).trim(),
      bullets: (s.bullets || []).map((b) => b.trim()).filter(Boolean),
    }));

    const enhanced = await generateJSON<GeneratedPresentation>(
      `Foydalanuvchi "${topic}" mavzusida quyidagi slaydlarni yozdi:
${JSON.stringify(cleanedSlides, null, 2)}

Vazifa: Har bir slaydning mazmunini saqlagan holda, matnlarni professional, ravon va taqdimotga mos qisqa punktlarga (bullets) to'g'rilab boyit, har bir slayd uchun mos layout ("cover", "split-right", "split-left", "cards", "closing"), spiker izohi (speakerNotes) va vizual tavsiya (visualSuggestion) hamda umumiy himoya nutqini (speechScript) yarat.
JSON formati:
{
  "slides": [
    {
      "slideNumber": 1,
      "title": "To'g'rilangan sarlavha",
      "bullets": ["Punkt 1", "Punkt 2", "Punkt 3"],
      "speakerNotes": "Spiker uchun izoh",
      "visualSuggestion": "Rasm yoki infografika tavsiyasi",
      "layout": "cover"
    }
  ],
  "speechScript": "Himoya uchun to'liq nutq matni"
}`,
      'Sen foydalanuvchi yozgan slayd matnlarini tahrirlab, professional va chiroyli taqdimotga aylantiruvchi AI muharrir va dizaynersan.',
      () => ({
        slides: cleanedSlides.map((s, idx) => ({
          slideNumber: idx + 1,
          title: s.title,
          bullets:
            s.bullets.length > 0
              ? s.bullets
              : [`${s.title} bo‘yicha asosiy tahlil va muhim nuqtalar`],
          speakerNotes: `${idx + 1}-slayd ("${s.title}") bo‘yicha asosiy fikrlarni misollar bilan tushuntiring.`,
          visualSuggestion: `${topic} ${s.title} minimalistik infografika`,
          layout:
            idx === 0
              ? 'cover'
              : idx === cleanedSlides.length - 1
              ? 'closing'
              : idx % 3 === 1
              ? 'split-right'
              : idx % 3 === 2
              ? 'split-left'
              : 'cards',
        })),
        speechScript: `Assalomu alaykum! Bugungi "${topic}" mavzusidagi taqdimotimizda ${cleanedSlides.length} ta asosiy bo‘limni ko‘rib chiqamiz.`,
      }),
      'presentations'
    );

    const slidesWithImages = await Promise.all(
      (enhanced.slides || []).map(async (s, idx) => {
        const imageUrl = await fetchTopicImageUrl(`${topic} ${s.title}`);
        return {
          ...s,
          slideNumber: idx + 1,
          imageUrl,
        };
      })
    );

    const saved = await createRecord(PresentationItemModel, 'presentations', {
      userId,
      topic: topic.trim(),
      slideCount: slidesWithImages.length,
      theme,
      slides: slidesWithImages,
      speechScript: enhanced.speechScript,
    });

    res.status(201).json({ item: saved });
  } catch (err) {
    res.status(500).json({ error: 'Slaydlarni AI bilan bezatishda xatolik', details: String(err) });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const { theme, slides, topic } = req.body as {
      theme?: PresentationTheme;
      slides?: ISlide[];
      topic?: string;
    };
    const update: Record<string, unknown> = {};
    if (theme) update.theme = theme;
    if (slides) {
      update.slides = slides;
      update.slideCount = slides.length;
    }
    if (topic) update.topic = topic;

    const updated = await updateRecordById(
      PresentationItemModel,
      'presentations',
      req.params.id,
      update
    );
    if (!updated) return res.status(404).json({ error: 'Taqdimot topilmadi' });
    res.json({ item: updated });
  } catch (err) {
    res.status(500).json({ error: 'Taqdimotni yangilashda xatolik', details: String(err) });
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
