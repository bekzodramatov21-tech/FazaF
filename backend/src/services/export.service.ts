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

const THEME_PALETTES: Record<string, { bg: string; accent: string; title: string; text: string }> = {
  indigo: { bg: '0F172A', accent: '6366F1', title: 'FFFFFF', text: 'E2E8F0' },
  emerald: { bg: '064E3B', accent: '10B981', title: 'FFFFFF', text: 'D1FAE5' },
  slate: { bg: 'F8FAFC', accent: '0F172A', title: '0F172A', text: '334155' },
  amber: { bg: '1C1917', accent: 'F59E0B', title: 'FEF3C7', text: 'E7E5E4' },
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

  for (const s of params.slides) {
    const slide = pptx.addSlide();
    slide.background = { color: palette.bg };

    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 10,
      h: 0.15,
      fill: { color: palette.accent },
    });

    slide.addText(`${s.slideNumber}. ${s.title}`, {
      x: 0.6,
      y: 0.45,
      w: 8.8,
      h: 0.8,
      fontSize: 26,
      bold: true,
      color: palette.title,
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

    const bulletText = s.bullets.map((b) => ({
      text: b,
      options: { bullet: true, breakLine: true, color: palette.text, fontSize: 16 },
    }));

    slide.addText(bulletText, {
      x: 0.7,
      y: 1.5,
      w: imageData ? 4.8 : 8.5,
      h: 3.4,
      valign: 'top',
    });

    if (imageData) {
      slide.addImage({
        data: imageData,
        x: 5.7,
        y: 1.5,
        w: 3.7,
        h: 3.2,
      });
    }

    slide.addText(`FazaF AI Presentation • ${params.topic}`, {
      x: 0.6,
      y: 5.15,
      w: 8.8,
      h: 0.3,
      fontSize: 10,
      color: palette.accent,
    });

    if (s.speakerNotes) {
      slide.addNotes(s.speakerNotes);
    }
  }

  const out = await pptx.write({ outputType: 'nodebuffer' });
  return Buffer.isBuffer(out) ? out : Buffer.from(out as ArrayBuffer);
}
