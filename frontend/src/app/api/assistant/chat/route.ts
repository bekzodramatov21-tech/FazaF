import { NextRequest, NextResponse } from 'next/server';

const MAX_IMAGES_PER_WINDOW = 3;
const WINDOW_MS = 3 * 60 * 60 * 1000;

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

    const apiKey = process.env.GEMINI_API_KEY_ASSISTANT || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Vercel Environment Variables da GEMINI_API_KEY_ASSISTANT sozlanmagan' },
        { status: 500 }
      );
    }

    const primaryModel = process.env.AI_MODEL_ASSISTANT || 'gemini-3-pro';
    const modelsToTry = Array.from(
      new Set([
        primaryModel,
        'gemini-3-pro',
        'gemini-3-pro-preview',
        'gemini-3.0-pro',
        'gemini-3-flash',
        'gemini-3-flash-preview',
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
                text: "Sen FazaF AI Yordamchisan (ChatGPT darajasidagi aqlli, aniq va do'stona yordamchi). O'zbek tilida ravon, tushunarli va tuzilgan javob ber.",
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
            model,
            remainingImages: MAX_IMAGES_PER_WINDOW,
            maxImages: MAX_IMAGES_PER_WINDOW,
            windowResetAt: new Date(Date.now() + WINDOW_MS).toISOString(),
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
