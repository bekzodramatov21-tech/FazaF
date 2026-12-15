export type AIRole = 'default' | 'documents' | 'presentations' | 'tutor' | 'audio' | 'assistant';

export interface AIProviderStatus {
  provider: 'gemini' | 'openai' | 'ollama' | 'smart-offline';
  model: string;
}

function getGeminiConfig(role: AIRole = 'default'): { apiKey?: string; model: string } {
  const roleKeyMap: Record<AIRole, string | undefined> = {
    default: process.env.GEMINI_API_KEY,
    documents: process.env.GEMINI_API_KEY_DOCS || process.env.GEMINI_API_KEY,
    presentations: process.env.GEMINI_API_KEY_PRESENTATIONS || process.env.GEMINI_API_KEY,
    tutor: process.env.GEMINI_API_KEY_TUTOR || process.env.GEMINI_API_KEY,
    audio: process.env.GEMINI_API_KEY_AUDIO || process.env.GEMINI_API_KEY,
    assistant: process.env.GEMINI_API_KEY_ASSISTANT || process.env.GEMINI_API_KEY,
  };

  const roleModelMap: Record<AIRole, string | undefined> = {
    default: process.env.AI_MODEL,
    documents: process.env.AI_MODEL_DOCS || process.env.AI_MODEL_PRO || process.env.AI_MODEL,
    presentations: process.env.AI_MODEL_PRESENTATIONS || process.env.AI_MODEL_PRO || process.env.AI_MODEL,
    tutor: process.env.AI_MODEL_TUTOR || process.env.AI_MODEL,
    audio: process.env.AI_MODEL_AUDIO || process.env.AI_MODEL,
    assistant: process.env.AI_MODEL_ASSISTANT || 'gemini-3-pro',
  };

  return {
    apiKey: roleKeyMap[role],
    model: roleModelMap[role] || 'gemini-2.5-flash',
  };
}

export function buildTopicImageUrl(prompt: string, width = 1024, height = 576): string {
  const cleanPrompt = `${prompt}, clean modern educational illustration, high quality, vibrant, no text`;
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanPrompt)}?width=${width}&height=${height}&nologo=true`;
}

export async function fetchTopicImageUrl(query: string): Promise<string | undefined> {
  try {
    const clean = query.replace(/[^\w\s\u0400-\u04FF]/g, ' ').trim();
    if (!clean) return undefined;
    const url = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      clean
    )}&gsrlimit=5&prop=pageimages&piprop=original|thumbnail&pithumbsize=1024&format=json&origin=*`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) return undefined;
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          { original?: { source?: string }; thumbnail?: { source?: string } }
        >;
      };
    };
    const pages = Object.values(data.query?.pages || {});
    for (const p of pages) {
      const src = p.thumbnail?.source || p.original?.source;
      if (src && !src.endsWith('.svg')) {
        return src;
      }
    }
  } catch {
    // Ignore image search failure
  }
  return undefined;
}

export async function fetchWikipediaSummary(topic: string): Promise<string[]> {
  for (const lang of ['uz', 'en']) {
    try {
      const searchUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        topic
      )}&srlimit=1&format=json&origin=*`;
      const sRes = await fetch(searchUrl, { signal: AbortSignal.timeout(5000) });
      if (!sRes.ok) continue;
      const sData = (await sRes.json()) as {
        query?: { search?: Array<{ title?: string }> };
      };
      const title = sData.query?.search?.[0]?.title;
      if (!title) continue;

      const sumUrl = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        title
      )}`;
      const sumRes = await fetch(sumUrl, { signal: AbortSignal.timeout(5000) });
      if (!sumRes.ok) continue;
      const sumData = (await sumRes.json()) as { extract?: string };
      if (sumData.extract) {
        return sumData.extract
          .split(/(?<=[.!?])\s+/)
          .map((s) => s.trim())
          .filter((s) => s.length > 25);
      }
    } catch {
      // Try next language
    }
  }
  return [];
}

export function getAIProviderStatus(role: AIRole = 'default'): AIProviderStatus {
  const gemini = getGeminiConfig(role);
  if (gemini.apiKey) {
    return { provider: 'gemini', model: gemini.model };
  }
  if (process.env.OPENAI_API_KEY) {
    return { provider: 'openai', model: process.env.AI_MODEL || 'gpt-4o-mini' };
  }
  if (process.env.USE_OLLAMA === 'true') {
    return { provider: 'ollama', model: process.env.AI_MODEL || 'llama3.1' };
  }
  return { provider: 'smart-offline', model: 'fazaf-academic-engine-v1' };
}

export interface GenerateTextOptions {
  jsonMode?: boolean;
  temperature?: number;
  maxOutputTokens?: number;
  timeoutMs?: number;
}

export async function generateText(
  prompt: string,
  systemPrompt?: string,
  role: AIRole = 'default',
  options: GenerateTextOptions = {}
): Promise<string | null> {
  const status = getAIProviderStatus(role);
  const {
    jsonMode = false,
    temperature = 0.7,
    maxOutputTokens = 4096,
    timeoutMs = 45000,
  } = options;

  try {
    if (status.provider === 'gemini') {
      const { apiKey, model } = getGeminiConfig(role);
      const modelsToTry = Array.from(new Set([model, 'gemini-2.5-flash', 'gemini-2.5-pro']));
      for (const candidateModel of modelsToTry) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${candidateModel}:generateContent?key=${apiKey}`;
        const generationConfig: Record<string, unknown> = {
          temperature,
          maxOutputTokens,
        };
        if (jsonMode) {
          generationConfig.responseMimeType = 'application/json';
        }
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(timeoutMs),
          body: JSON.stringify({
            systemInstruction: systemPrompt ? { parts: [{ text: systemPrompt }] } : undefined,
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            candidates?: { content?: { parts?: { text?: string }[] } }[];
          };
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) return text;
        } else {
          const errText = await res.text().catch(() => '');
          console.error(`Gemini (${candidateModel}) failed [${res.status}]:`, errText.slice(0, 200));
        }
      }
      return null;
    }

    if (status.provider === 'openai') {
      const baseUrl = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
      const body: Record<string, unknown> = {
        model: status.model,
        messages: [
          ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
          { role: 'user', content: prompt },
        ],
        temperature,
        max_tokens: maxOutputTokens,
      };
      if (jsonMode) {
        body.response_format = { type: 'json_object' };
      }
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify(body),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      return data.choices?.[0]?.message?.content || null;
    }

    if (status.provider === 'ollama') {
      const ollamaUrl = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
      const res = await fetch(`${ollamaUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify({
          model: status.model,
          stream: false,
          ...(jsonMode ? { format: 'json' } : {}),
          messages: [
            ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
            { role: 'user', content: prompt },
          ],
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { message?: { content?: string } };
      return data.message?.content || null;
    }
  } catch (err) {
    console.warn('[AI] Tashqi API chaqiruvida xatolik, fallback ishlatiladi:', err);
  }

  return null;
}

export async function generateJSON<T>(
  prompt: string,
  systemPrompt: string,
  fallbackBuilder: () => T,
  role: AIRole = 'default'
): Promise<T> {
  const raw = await generateText(
    `${prompt}\n\nMUHIM: Faqat toza va yaroqli JSON qaytar, markdown code block (\`\`\`) yoki qo'shimcha izoh yozma.`,
    systemPrompt,
    role,
    { jsonMode: true, temperature: 0.4, maxOutputTokens: 8192 }
  );

  if (raw) {
    try {
      const cleaned = raw
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();

      const firstBrace = cleaned.indexOf('{');
      const firstBracket = cleaned.indexOf('[');
      let jsonSlice = cleaned;

      if (firstBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace)) {
        const lastBracket = cleaned.lastIndexOf(']');
        if (lastBracket > firstBracket) {
          jsonSlice = cleaned.slice(firstBracket, lastBracket + 1);
        }
      } else if (firstBrace !== -1) {
        const lastBrace = cleaned.lastIndexOf('}');
        if (lastBrace > firstBrace) {
          jsonSlice = cleaned.slice(firstBrace, lastBrace + 1);
        }
      }

      return JSON.parse(jsonSlice) as T;
    } catch (err) {
      console.warn('[AI] JSON parse xatoligi, fallback ishlatiladi:', err);
    }
  }

  return fallbackBuilder();
}
