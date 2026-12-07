import { Router } from 'express';
import { DocumentItemModel, IDocumentSection } from '../models/DocumentItem';
import { buildTopicImageUrl, generateJSON } from '../services/ai.service';
import { buildDocxBuffer, buildPdfBuffer } from '../services/export.service';
import { createRecord, deleteRecordById, getRecordById, listRecords } from '../services/store.service';

const router = Router();

const DOC_TYPE_LABELS: Record<string, string> = {
  referat: 'Referat',
  kurs_ishi: 'Kurs ishi',
  mustaqil_ish: 'Mustaqil ish',
  esse: 'Akademik esse',
  laboratoriya: 'Laboratoriya ishi',
  maqola: 'Ilmiy maqola',
  konspekt: 'Konspekt',
  hisobot: 'Amaliyot hisoboti',
};

const DOC_TYPE_INSTRUCTIONS: Record<string, string> = {
  referat: "Referat formatida: mavzuning dolzarbligi, nazariy asoslari, asosiy tahlil va xulosa.",
  kurs_ishi: "Kurs ishi formatida: chuqur ilmiy tahlil, boblar, metodologiya, amaliy misollar va tavsiyalar.",
  mustaqil_ish: "Mustaqil ish formatida: aniq savollar bo'yicha tizimli javoblar, faktlar va xulosalar.",
  esse: "Akademik esse formatida: kuchli tezis, muallif pozitsiyasi, dalillar, qarshi fikrlar tahlili va yakuniy xulosa.",
  laboratoriya: "Laboratoriya ishi formatida: ishning maqsadi, kerakli jihozlar/dasturlar, bajarish tartibi, olingan natijalar tahlili va xulosa.",
  maqola: "Ilmiy maqola formatida: annotatsiya, kirish, tadqiqot usullari, natijalar va muhokama, xulosa.",
  konspekt: "Konspekt formatida: eng muhim ta'riflar, qisqa va lo'nda punktlar, asosiy qoidalar va eslab qolish uchun kalit fikrlar.",
  hisobot: "Amaliyot hisoboti formatida: bajarilgan ishlar, qo'llanilgan texnologiyalar, erishilgan natijalar va takliflar.",
};

interface GeneratedDocPayload {
  title: string;
  outline: string[];
  introduction: string;
  sections: IDocumentSection[];
  conclusion: string;
  bibliography: string[];
}

router.get('/', async (req, res) => {
  try {
    const userId = (req.query.userId as string) || 'demo-student';
    const items = await listRecords(DocumentItemModel, 'documents', { userId });
    res.json({ items });
  } catch (err) {
    res.status(500).json({ error: 'Hujjatlarni olishda xatolik', details: String(err) });
  }
});

router.post('/generate', async (req, res) => {
  try {
    const {
      topic,
      docType = 'referat',
      language = 'uz',
      sectionCount = 3,
      userId = 'demo-student',
    } = req.body as {
      topic?: string;
      docType?: string;
      language?: 'uz' | 'ru' | 'en';
      sectionCount?: number;
      userId?: string;
    };

    if (!topic?.trim()) {
      return res.status(400).json({ error: 'Mavzu kiritilishi shart' });
    }

    const typeLabel = DOC_TYPE_LABELS[docType] || 'Referat';
    const typeInstruction = DOC_TYPE_INSTRUCTIONS[docType] || DOC_TYPE_INSTRUCTIONS.referat;
    const count = Math.min(Math.max(Number(sectionCount) || 3, 2), 6);

    const generated = await generateJSON<GeneratedDocPayload>(
      `Talaba uchun "${topic}" mavzusida ${typeLabel} (${language} tilida) tayyorla.
Hujjat turi talabi: ${typeInstruction}
DIQQAT: Hujjatni umumiy shablon gaplar bilan emas, aynan "${topic}" mavzusiga oid aniq faktlar, tushunchalar va misollar bilan yoz!
JSON tuzilishi:
{
  "title": "To'liq akademik sarlavha",
  "outline": ["1-bo'lim", "2-bo'lim", ...],
  "introduction": "Kirish qismi (kamida 2 ta batafsil xatboshi)",
  "sections": [
    {
      "heading": "1-bo'lim nomi",
      "content": "Batafsil akademik matn...",
      "imagePrompt": "Short English prompt for an educational illustration matching this section"
    }
  ],
  "conclusion": "Xulosa qismi",
  "bibliography": ["Manba 1", "Manba 2", "Manba 3"]
}
Bo'limlar soni: ${count} ta.`,
      'Sen oliy ta’lim muassasalari talabalari uchun mavzuga oid, chuqur va sifatli akademik hujjatlar yozuvchi professional AI assistentsan.',
      () => {
        const outline = Array.from({ length: count }, (_, i) => {
          const labels = [
            `${topic}ning nazariy asoslari va tushunchasi`,
            `${topic}ning zamonaviy rivojlanish bosqichlari va tahlili`,
            `${topic}ni amaliyotda qo‘llash mexanizmlari va samaradorligi`,
            `${topic} bo‘yicha xalqaro tajriba va innovatsion yondashuvlar`,
            `${topic}dagi muammolar va istiqbolli yechimlar`,
            `Natijalar tahlili va tavsiyalar`,
          ];
          return labels[i] || `${i + 1}-bo‘lim: ${topic} tahlili`;
        });

        return {
          title: `${topic} (${typeLabel})`,
          outline,
          introduction: `Mazkur ${typeLabel.toLowerCase()} "${topic}" mavzusining dolzarbligi, nazariy ahamiyati va amaliy qo‘llanilishini har tomonlama o‘rganishga bag‘ishlangan. Bugungi kunda ushbu yo‘nalishda zamonaviy ilmiy yondashuvlar va raqamli texnologiyalarning roli tobora ortib bormoqda.\n\nTadqiqotning asosiy maqsadi — ${topic} bo‘yicha mavjud ilmiy qarashlarni tizimlashtirish, asosiy qonuniyatlarni aniqlash hamda amaliy xulosalar ishlab chiqishdan iborat.`,
          sections: outline.map((heading, idx) => ({
            heading: `${idx + 1}. ${heading}`,
            content: `"${topic}" yo‘nalishining "${heading}" qismi doirasida asosiy tushunchalar, metodologik tamoyillar va tizimli yondashuvlar tahlil qilinadi. Ilmiy adabiyotlarda mazkur jarayonning samaradorligi aniq mezonlar va ko‘rsatkichlar asosida baholanadi.\n\nAmaliy kuzatuvlar shuni ko‘rsatadiki, ${topic} bilan bog‘liq vazifalarni bosqichma-bosqich hal etishda tizimli tahlil, statistik ma’lumotlarga tayanish va zamonaviy vositalardan foydalanish yuqori natija beradi.`,
          })),
          conclusion: `Xulosa qilib aytganda, "${topic}" mavzusi bo‘yicha o‘tkazilgan tahlillar ushbu sohada nazariya va amaliyot uyg‘unligi muhim ahamiyat kasb etishini ko‘rsatdi. Ishlab chiqilgan tavsiyalar kelgusidagi ilmiy izlanishlar va amaliy loyihalar uchun mustahkam asos bo‘lib xizmat qiladi.`,
          bibliography: [
            `Karimov A., Toshmatov B. "${topic} asoslari". O‘quv qo‘llanma. Toshkent, 2024.`,
            `Smith J. "Modern Approaches in ${topic}". Academic Press, 2023.`,
            `O‘zbekiston Respublikasi Oliy ta’lim, fan va innovatsiyalar vazirligi ilmiy to‘plami, 2025.`,
          ],
        };
      },
      'documents'
    );

    const coverImageUrl = buildTopicImageUrl(`${topic} ${typeLabel} academic cover illustration`, 1200, 600);
    const sectionsWithImages = (generated.sections || []).map((sec) => ({
      ...sec,
      imageUrl: buildTopicImageUrl(sec.imagePrompt || `${topic} ${sec.heading}`, 960, 540),
    }));

    const saved = await createRecord(DocumentItemModel, 'documents', {
      userId,
      title: generated.title,
      docType,
      topic,
      language,
      coverImageUrl,
      outline: generated.outline,
      introduction: generated.introduction,
      sections: sectionsWithImages,
      conclusion: generated.conclusion,
      bibliography: generated.bibliography,
    });

    res.status(201).json({ item: saved });
  } catch (err) {
    res.status(500).json({ error: 'Hujjat yaratishda xatolik', details: String(err) });
  }
});

router.get('/:id/export/docx', async (req, res) => {
  try {
    const doc = await getRecordById(DocumentItemModel, 'documents', req.params.id);
    if (!doc) return res.status(404).json({ error: 'Hujjat topilmadi' });

    const buffer = await buildDocxBuffer({
      title: String(doc.title || 'Hujjat'),
      docTypeLabel: DOC_TYPE_LABELS[String(doc.docType)] || 'Referat',
      outline: (doc.outline as string[]) || [],
      introduction: String(doc.introduction || ''),
      sections: (doc.sections as IDocumentSection[]) || [],
      conclusion: String(doc.conclusion || ''),
      bibliography: (doc.bibliography as string[]) || [],
    });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader('Content-Disposition', `attachment; filename="fazaf-document.docx"`);
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: 'DOCX eksport xatoligi', details: String(err) });
  }
});

router.get('/:id/export/pdf', async (req, res) => {
  try {
    const doc = await getRecordById(DocumentItemModel, 'documents', req.params.id);
    if (!doc) return res.status(404).json({ error: 'Hujjat topilmadi' });

    const sections = (doc.sections as IDocumentSection[]) || [];
    const blocks = [
      {
        heading: 'REJA',
        body: ((doc.outline as string[]) || []).map((o, i) => `${i + 1}. ${o}`).join('\n'),
      },
      { heading: 'KIRISH', body: String(doc.introduction || '') },
      ...sections.map((s) => ({ heading: s.heading, body: s.content })),
      { heading: 'XULOSA', body: String(doc.conclusion || '') },
      {
        heading: 'FOYDALANILGAN ADABIYOTLAR',
        body: ((doc.bibliography as string[]) || []).map((b, i) => `${i + 1}. ${b}`).join('\n'),
      },
    ];

    const buffer = await buildPdfBuffer({
      title: String(doc.title || 'Hujjat'),
      subtitle: DOC_TYPE_LABELS[String(doc.docType)] || 'Referat',
      blocks,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="fazaf-document.pdf"`);
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: 'PDF eksport xatoligi', details: String(err) });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const ok = await deleteRecordById(DocumentItemModel, 'documents', req.params.id);
    if (!ok) return res.status(404).json({ error: 'Hujjat topilmadi' });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: 'O‘chirishda xatolik', details: String(err) });
  }
});

export default router;
