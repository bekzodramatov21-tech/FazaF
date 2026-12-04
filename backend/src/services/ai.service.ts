export interface AIProviderStatus {
  provider: 'gemini' | 'openai' | 'ollama' | 'smart-offline';
  model: string;
}

export function getAIProviderStatus(): AIProviderStatus {
  if (process.env.GEMINI_API_KEY) {
    return { provider: 'gemini', model: process.env.AI_MODEL || 'gemini-2.5-flash' };
  }
  if (process.env.OPENAI_API_KEY) {
    return { provider: 'openai', model: process.env.AI_MODEL || 'gpt-4o-mini' };
  }
  if (process.env.USE_OLLAMA === 'true') {
    return { provider: 'ollama', model: process.env.AI_MODEL || 'llama3.1' };
  }
  return { provider: 'smart-offline', model: 'fazaf-academic-engine-v1' };
}

export async function generateText(prompt: string, systemPrompt?: string): Promise<string | null> {
  const status = getAIProviderStatus();

  try {
    if (status.provider === 'gemini') {
      const apiKey = process.env.GEMINI_API_KEY!;
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${status.model}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: systemPrompt ? { parts: [{ text: systemPrompt }] } : undefined,
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7 },
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      return data.candidates?.[0]?.content?.parts?.[0]?.text || null;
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
  fallbackBuilder: () => T
): Promise<T> {
  const raw = await generateText(
    `${prompt}\n\nMUHIM: Faqat toza JSON qaytar, markdown code block (\`\`\`) ishlatma.`,
    systemPrompt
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
