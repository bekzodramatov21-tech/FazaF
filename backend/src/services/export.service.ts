import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import PptxGenJS from 'pptxgenjs';
import PDFDocument from 'pdfkit';
import pdfParse from 'pdf-parse';
import { IDocumentSection } from '../models/DocumentItem';
import { ISlide } from '../models/PresentationItem';

export async function extractTextFromPdfBuffer(buffer: Buffer): Promise<string> {
  const data = await pdfParse(buffer);
  return (data.text || '').trim();
}

export async function buildDocxBuffer(params: {
  title: string;
  docTypeLabel: string;
  outline: string[];
  introduction: string;
  sections: IDocumentSection[];
  conclusion: string;
  bibliography: string[];
}): Promise<Buffer> {
  const children: Paragraph[] = [
    new Paragraph({
      text: params.docTypeLabel.toUpperCase(),
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
    }),
    new Paragraph({
      text: params.title,
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
      spacing: { after: 300 },
    }),
    new Paragraph({
      text: 'REJA',
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 200, after: 120 },
    }),
    ...params.outline.map(
      (item, idx) =>
        new Paragraph({
          children: [new TextRun({ text: `${idx + 1}. ${item}`, size: 24 })],
          spacing: { after: 80 },
        })
    ),
    new Paragraph({
      text: 'KIRISH',
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 240, after: 120 },
    }),
    new Paragraph({
      children: [new TextRun({ text: params.introduction, size: 24 })],
      spacing: { after: 180 },
    }),
  ];

  for (const sec of params.sections) {
    children.push(
      new Paragraph({
        text: sec.heading,
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 240, after: 120 },
      }),
      new Paragraph({
        children: [new TextRun({ text: sec.content, size: 24 })],
        spacing: { after: 180 },
      })
    );
  }

  children.push(
    new Paragraph({
      text: 'XULOSA',
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 240, after: 120 },
    }),
    new Paragraph({
      children: [new TextRun({ text: params.conclusion, size: 24 })],
      spacing: { after: 180 },
    }),
    new Paragraph({
      text: 'FOYDALANILGAN ADABIYOTLAR',
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 240, after: 120 },
    }),
    ...params.bibliography.map(
      (ref, idx) =>
        new Paragraph({
          children: [new TextRun({ text: `${idx + 1}. ${ref}`, size: 22 })],
          spacing: { after: 80 },
        })
    )
  );

  const doc = new Document({
    sections: [{ properties: {}, children }],
  });

  return Buffer.from(await Packer.toBuffer(doc));
}

export async function buildPdfBuffer(params: {
  title: string;
  subtitle?: string;
  blocks: { heading: string; body: string }[];
}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    if (params.subtitle) {
      doc.fontSize(11).fillColor('#4F46E5').text(params.subtitle.toUpperCase(), { align: 'center' });
      doc.moveDown(0.5);
    }

    doc.fontSize(20).fillColor('#111827').text(params.title, { align: 'center' });
    doc.moveDown(1.5);

    for (const block of params.blocks) {
      doc.fontSize(14).fillColor('#1E293B').text(block.heading);
      doc.moveDown(0.4);
      doc.fontSize(11).fillColor('#334155').text(block.body, { lineGap: 4 });
      doc.moveDown(1);
    }

    doc.end();
  });
}

const THEME_PALETTES: Record<
  string,
  { bg: string; cardBg: string; accent: string; title: string; text: string; muted: string }
> = {
  indigo: {
    bg: '0F172A',
    cardBg: '1E293B',
    accent: '6366F1',
    title: 'FFFFFF',
    text: 'E2E8F0',
    muted: '94A3B8',
  },
  emerald: {
    bg: '064E3B',
    cardBg: '065F46',
    accent: '10B981',
    title: 'FFFFFF',
    text: 'D1FAE5',
    muted: '6EE7B7',
  },
  slate: {
    bg: 'F8FAFC',
    cardBg: 'FFFFFF',
    accent: '2563EB',
    title: '0F172A',
    text: '334155',
    muted: '64748B',
  },
  amber: {
    bg: '1C1917',
    cardBg: '292524',
    accent: 'F59E0B',
    title: 'FEF3C7',
    text: 'E7E5E4',
    muted: 'A8A29E',
  },
  ocean: {
    bg: '082F49',
    cardBg: '0C4A6E',
    accent: '38BDF8',
    title: 'F0F9FF',
    text: 'BAE6FD',
    muted: '7DD3FC',
  },
  crimson: {
    bg: '2A0A12',
    cardBg: '450A1A',
    accent: 'F43F5E',
    title: 'FFF1F2',
    text: 'FFE4E6',
    muted: 'FDA4AF',
  },
  lavender: {
    bg: '1E1B4B',
    cardBg: '312E81',
    accent: 'C084FC',
    title: 'FAF5FF',
    text: 'E9D5FF',
    muted: 'D8B4FE',
  },
  forest: {
    bg: '142419',
    cardBg: '1E3525',
    accent: '84CC16',
    title: 'F7FEE7',
    text: 'ECFCCB',
    muted: 'BEF264',
  },
};

export async function buildPptxBuffer(params: {
  topic: string;
  theme: string;
  slides: ISlide[];
}): Promise<Buffer> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.title = params.topic;

  const palette = THEME_PALETTES[params.theme] || THEME_PALETTES.indigo;
  const total = params.slides.length;

  for (let idx = 0; idx < total; idx++) {
    const s = params.slides[idx];
    const slide = pptx.addSlide();
    slide.background = { color: palette.bg };

    const layout =
      s.layout ||
      (idx === 0
        ? 'cover'
        : idx === total - 1
        ? 'closing'
        : idx % 3 === 1
        ? 'split-right'
        : idx % 3 === 2
        ? 'split-left'
        : 'cards');

    // Top accent bar
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 10,
      h: 0.14,
      fill: { color: palette.accent },
    });

    let imageData: string | null = null;
    if (s.imageUrl) {
      try {
        const imgRes = await fetch(s.imageUrl, { signal: AbortSignal.timeout(8000) });
        if (imgRes.ok) {
          const buf = Buffer.from(await imgRes.arrayBuffer());
          const mime = imgRes.headers.get('content-type') || 'image/jpeg';
          imageData = `data:${mime};base64,${buf.toString('base64')}`;
        }
      } catch {
        // Ignore image fetch failure so PPTX export still succeeds
      }
    }

    if (layout === 'cover' || layout === 'closing') {
      slide.addShape(pptx.ShapeType.rect, {
        x: 0.7,
        y: 1.1,
        w: 1.2,
        h: 0.08,
        fill: { color: palette.accent },
      });

      slide.addText(s.title, {
        x: 0.7,
        y: 1.35,
        w: imageData ? 5.2 : 8.6,
        h: 1.4,
        fontSize: 32,
        bold: true,
        color: palette.title,
        valign: 'top',
      });

      const bulletText = s.bullets.map((b) => ({
        text: b,
        options: { bullet: true, breakLine: true, color: palette.text, fontSize: 16 },
      }));
      slide.addText(bulletText, {
        x: 0.7,
        y: 2.85,
        w: imageData ? 5.2 : 8.6,
        h: 2.0,
        valign: 'top',
      });

      if (imageData) {
        slide.addImage({
          data: imageData,
          x: 6.1,
          y: 1.1,
          w: 3.3,
          h: 3.6,
        });
      }
    } else if (layout === 'split-left') {
      slide.addText(`${s.slideNumber}. ${s.title}`, {
        x: 0.6,
        y: 0.4,
        w: 8.8,
        h: 0.7,
        fontSize: 24,
        bold: true,
        color: palette.title,
      });

      if (imageData) {
        slide.addImage({
          data: imageData,
          x: 0.6,
          y: 1.35,
          w: 3.8,
          h: 3.4,
        });
      }

      const bulletText = s.bullets.map((b) => ({
        text: b,
        options: { bullet: true, breakLine: true, color: palette.text, fontSize: 16 },
      }));
      slide.addText(bulletText, {
        x: imageData ? 4.7 : 0.6,
        y: 1.35,
        w: imageData ? 4.7 : 8.8,
        h: 3.5,
        valign: 'top',
      });
    } else if (layout === 'cards') {
      slide.addText(`${s.slideNumber}. ${s.title}`, {
        x: 0.6,
        y: 0.4,
        w: 8.8,
        h: 0.7,
        fontSize: 24,
        bold: true,
        color: palette.title,
      });

      const cards = s.bullets.slice(0, 4);
      const cols = cards.length <= 2 ? cards.length : 2;
      const cardW = cols === 1 ? 8.8 : 4.25;
      const cardH = cards.length <= 2 ? 3.2 : 1.55;

      cards.forEach((b, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = 0.6 + col * (cardW + 0.3);
        const y = 1.35 + row * (cardH + 0.25);

        slide.addShape(pptx.ShapeType.roundRect, {
          x,
          y,
          w: cardW,
          h: cardH,
          fill: { color: palette.cardBg },
          line: { color: palette.accent, width: 1 },
        });

        slide.addText(b, {
          x: x + 0.2,
          y: y + 0.15,
          w: cardW - 0.4,
          h: cardH - 0.3,
          fontSize: 15,
          color: palette.text,
          valign: 'middle',
        });
      });
    } else {
      // split-right (default)
      slide.addText(`${s.slideNumber}. ${s.title}`, {
        x: 0.6,
        y: 0.4,
        w: 8.8,
        h: 0.7,
        fontSize: 24,
        bold: true,
        color: palette.title,
      });

      const bulletText = s.bullets.map((b) => ({
        text: b,
        options: { bullet: true, breakLine: true, color: palette.text, fontSize: 16 },
      }));

      slide.addText(bulletText, {
        x: 0.6,
        y: 1.35,
        w: imageData ? 4.8 : 8.8,
        h: 3.5,
        valign: 'top',
      });

      if (imageData) {
        slide.addImage({
          data: imageData,
          x: 5.7,
          y: 1.35,
          w: 3.7,
          h: 3.3,
        });
      }
    }

    slide.addText(`FazaF AI Presentation • ${params.topic}`, {
      x: 0.6,
      y: 5.15,
      w: 6.5,
      h: 0.3,
      fontSize: 10,
      color: palette.muted,
    });

    slide.addText(`${s.slideNumber} / ${total}`, {
      x: 7.5,
      y: 5.15,
      w: 1.9,
      h: 0.3,
      fontSize: 10,
      align: 'right',
      color: palette.accent,
      bold: true,
    });

    if (s.speakerNotes) {
      slide.addNotes(s.speakerNotes);
    }
  }

  const out = await pptx.write({ outputType: 'nodebuffer' });
  return Buffer.isBuffer(out) ? out : Buffer.from(out as ArrayBuffer);
}
