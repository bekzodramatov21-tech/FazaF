import { NextRequest, NextResponse } from 'next/server';

const MAX_CREDITS_PER_WINDOW = 100;
const WINDOW_MS = 4 * 60 * 60 * 1000;

interface QuotaEntry {
  used: number;
  resetAt: number;
}

const quotaStore = new Map<string, QuotaEntry>();

function getClientKey(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'local-client'
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      message?: string;
      imageBase64?: string;
      imageMimeType?: string;
      history?: Array<{ role: 'user' | 'model'; text: string }>;
    };

    const message = body.message || '';
    const imageBase64 = body.imageBase64;
    const imageMimeType = body.imageMimeType || 'image/jpeg';
    const history = body.history || [];

    if (!message.trim() && !imageBase64) {
      return NextResponse.json({ error: 'Xabar yoki rasm yuboring' }, { status: 400 });
    }

    const clientKey = getClientKey(req);
    const now = Date.now();
    let entry = quotaStore.get(clientKey);
    if (!entry || entry.resetAt <= now) {
      entry = { used: 0, resetAt: now + WINDOW_MS };
      quotaStore.set(clientKey, entry);
    }

    const cost = (imageBase64 ? 25 : 0) + (message.length > 500 ? 4 : 2);
    if (entry.used + cost > MAX_CREDITS_PER_WINDOW) {
      const remainingSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      return NextResponse.json(
        {
          error: `Limit tugadi (Hydrogen 3.9 Low). ${Math.ceil(remainingSeconds / 60)} daqiqadan keyin yangilanadi.`,
          remainingCredits: Math.max(0, MAX_CREDITS_PER_WINDOW - entry.used),
          remainingSeconds,
        },
        { status: 429 }
      );
    }
    entry.used += cost;

    const apiKey = process.env.GEMINI_API_KEY_ASSISTANT || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Vercel Environment Variables da GEMINI_API_KEY_ASSISTANT sozlanmagan' },
        { status: 500 }
      );
    }

    const primaryModel = process.env.AI_MODEL_ASSISTANT || 'gemini-2.5-flash';
    const modelsToTry = Array.from(
      new Set([
        primaryModel,
        'gemini-2.5-flash',
        'gemini-3-flash',
        'gemini-3-flash-preview',
        'gemini-2.5-pro',
      ])
    );

    const contents: Array<{ role: string; parts: Array<Record<string, unknown>> }> = [];
    for (const h of history.slice(-12)) {
      contents.push({
        role: h.role === 'model' ? 'model' : 'user',
        parts: [{ text: h.text }],
      });
    }

    const userParts: Array<Record<string, unknown>> = [];
    if (imageBase64) {
      userParts.push({
        inline_data: {
          mime_type: imageMimeType,
          data: imageBase64,
        },
      });
    }
    userParts.push({
      text: message || 'Ushbu rasmni batafsil tahlil qilib ber.',
    });
    contents.push({ role: 'user', parts: userParts });

    const nowStr = new Date().toLocaleString('uz-UZ', {
      timeZone: 'Asia/Tashkent',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    let lastErr = '';
    for (const model of modelsToTry) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(45000),
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: `Sen FazaF AI Yordamchisan (Hydrogen 3.9 Low). Hozirgi aniq sana va vaqt (Toshkent vaqti): ${nowStr}. O'zbek tilida ravon, tushunarli va tuzilgan javob ber.`,
              },
            ],
          },
          contents,
          generationConfig: { temperature: 0.7, maxOutputTokens: 4096 },
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return NextResponse.json({
            reply: text,
            model: 'Hydrogen 3.9 Low',
            remainingImages: Math.max(0, Math.floor((MAX_CREDITS_PER_WINDOW - entry.used) / 25)),
            maxImages: 4,
            remainingCredits: Math.max(0, MAX_CREDITS_PER_WINDOW - entry.used),
            windowResetAt: new Date(entry.resetAt).toISOString(),
          });
        }
      } else {
        const errBody = await res.text().catch(() => '');
        lastErr = `Gemini (${model}) xatosi: ${res.status} ${errBody.slice(0, 150)}`;
      }
    }

    return NextResponse.json(
      { error: lastErr || 'AI javob qaytarmadi' },
      { status: 500 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: 'AI Yordamchi xatoligi', details: String(err) },
      { status: 500 }
    );
  }
}
