import { Router } from 'express';

const router = Router();

const WINDOW_MS = 3 * 60 * 60 * 1000; // 3 soat
const MAX_IMAGES_FREE = 3;
const MAX_IMAGES_PRO = 7;

interface UserQuota {
  windowStart: number;
  imagesUsed: number;
}

const quotaStore = new Map<string, UserQuota>();

function getOrRefreshQuota(userId: string): { quota: UserQuota; resetAt: number } {
  const now = Date.now();
  let quota = quotaStore.get(userId);
  if (!quota || now - quota.windowStart >= WINDOW_MS) {
    quota = { windowStart: now, imagesUsed: 0 };
    quotaStore.set(userId, quota);
  }
  return { quota, resetAt: quota.windowStart + WINDOW_MS };
}

async function callGeminiAssistant(params: {
  message: string;
  imageBase64?: string;
  imageMimeType?: string;
  history?: Array<{ role: 'user' | 'model'; text: string }>;
  isPro?: boolean;
}): Promise<{ reply: string; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY_ASSISTANT || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_ASSISTANT sozlanmagan');
  }

  const primaryModel = process.env.AI_MODEL_ASSISTANT || 'gemini-3-pro';
  const modelsToTry = Array.from(new Set([primaryModel, 'gemini-3-pro', 'gemini-2.5-pro', 'gemini-2.5-flash']));

  const contents: Array<{ role: string; parts: Array<Record<string, unknown>> }> = [];
  for (const h of (params.history || []).slice(-12)) {
    contents.push({
      role: h.role === 'model' ? 'model' : 'user',
      parts: [{ text: h.text }],
    });
  }

  const userParts: Array<Record<string, unknown>> = [];
  if (params.imageBase64) {
    userParts.push({
      inline_data: {
        mime_type: params.imageMimeType || 'image/jpeg',
        data: params.imageBase64,
      },
    });
  }
  userParts.push({
    text: params.message || 'Ushbu rasmni batafsil tahlil qilib ber.',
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
              text: params.isPro
                ? "Sen FazaF PRO AI Yordamchisan. O'zbek tilida ravon, chuqur va professional javob ber. Agar foydalanuvchi prezentatsiya, referat/hujjat, imtihon testi, audio dars, konspekt, shaxsiy repetitor, reja, tarjima, ilmiy tadqiqot yoki til/ko'nikma mashqini yaratishni so'rasa, javobing oxirida mos ravishda quyidagi teglardan birini qo'sh: [[ACTION:presentation|MAVZU]], [[ACTION:document|MAVZU|referat]], [[ACTION:exam|MAVZU]], [[ACTION:audio|MAVZU]], [[ACTION:notes|MAVZU]], [[ACTION:tutor|MAVZU]], [[ACTION:planner|MAVZU]], [[ACTION:translator|MATN]], [[ACTION:research|MAVZU]], [[ACTION:skills|MAVZU]]."
                : "Sen FazaF AI Yordamchisan (ChatGPT darajasidagi aqlli, aniq va do'stona yordamchi). O'zbek tilida ravon, tushunarli va tuzilgan javob ber.",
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
      if (text) return { reply: text, model };
    } else {
      const errBody = await res.text().catch(() => '');
      lastErr = `Gemini (${model}) xatosi: ${res.status} ${errBody.slice(0, 150)}`;
    }
  }

  throw new Error(lastErr || 'AI javob qaytarmadi');
}

router.get('/status', (req, res) => {
  const userId = req.userId || 'demo-student';
  const isPro = req.query.isPro === 'true';
  const maxImages = isPro ? MAX_IMAGES_PRO : MAX_IMAGES_FREE;
  const { quota, resetAt } = getOrRefreshQuota(userId);
  const remainingImages = Math.max(0, maxImages - quota.imagesUsed);
  const remainingSeconds = Math.max(0, Math.floor((resetAt - Date.now()) / 1000));

  res.json({
    maxImages,
    imagesUsed: quota.imagesUsed,
    remainingImages,
    windowResetAt: new Date(resetAt).toISOString(),
    remainingSeconds,
    model: process.env.AI_MODEL_ASSISTANT || 'gemini-3-pro',
  });
});

router.post('/chat', async (req, res) => {
  try {
    const {
      message = '',
      imageBase64,
      imageMimeType,
      history = [],
      isPro = false,
    } = req.body as {
      message?: string;
      imageBase64?: string;
      imageMimeType?: string;
      history?: Array<{ role: 'user' | 'model'; text: string }>;
      isPro?: boolean;
    };
    const userId = req.userId || 'demo-student';
    const maxImages = isPro ? MAX_IMAGES_PRO : MAX_IMAGES_FREE;

    if (!message.trim() && !imageBase64) {
      return res.status(400).json({ error: 'Xabar yoki rasm yuboring' });
    }

    const { quota, resetAt } = getOrRefreshQuota(userId);

    if (imageBase64) {
      if (quota.imagesUsed >= maxImages) {
        return res.status(429).json({
          error: `3 soatlik rasm tahlil limiti (${maxImages} ta) tugadi. Limit har 3 soatda yangilanadi.`,
          remainingImages: 0,
          windowResetAt: new Date(resetAt).toISOString(),
        });
      }
      quota.imagesUsed += 1;
    }

    const { reply, model } = await callGeminiAssistant({
      message,
      imageBase64,
      imageMimeType,
      history,
      isPro,
    });

    res.json({
      reply,
      model,
      remainingImages: Math.max(0, maxImages - quota.imagesUsed),
      maxImages,
      windowResetAt: new Date(resetAt).toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: 'AI Yordamchi xatoligi', details: String(err) });
  }
});

export default router;
