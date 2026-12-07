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
    model: roleModelMap[role] || 'gemini-3-pro',
  };
}

export function buildTopicImageUrl(prompt: string, width = 1024, height = 576): string {
  const cleanPrompt = `${prompt}, clean modern educational illustration, high quality, vibrant, no text`;
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanPrompt)}?width=${width}&height=${height}&nologo=true`;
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

export async function generateText(
  prompt: string,
  systemPrompt?: string,
  role: AIRole = 'default'
): Promise<string | null> {
  const status = getAIProviderStatus(role);

  try {
    if (status.provider === 'gemini') {
      const { apiKey, model } = getGeminiConfig(role);
      const modelsToTry = Array.from(new Set([model, 'gemini-2.5-pro', 'gemini-2.5-flash']));
      for (const candidateModel of modelsToTry) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${candidateModel}:generateContent?key=${apiKey}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: systemPrompt ? { parts: [{ text: systemPrompt }] } : undefined,
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.75 },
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
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: status.model,
          messages: [
            ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
            { role: 'user', content: prompt },
          ],
          temperature: 0.7,
        }),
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
        body: JSON.stringify({
          model: status.model,
          stream: false,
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
    `${prompt}\n\nMUHIM: Faqat toza JSON qaytar, markdown code block (\`\`\`) ishlatma.`,
    systemPrompt,
    role
  );

  if (raw) {
    try {
      const cleaned = raw
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();
      return JSON.parse(cleaned) as T;
    } catch {
      // fallback if JSON parsing fails
    }
  }

  return fallbackBuilder();
}
