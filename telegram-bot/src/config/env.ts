import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  BOT_TOKEN: z.string().min(10, 'BOT_TOKEN talab qilinadi'),
  API_BASE_URL: z.string().url().default('https://fazaf-backend.onrender.com/api'),
  API_KEY: z.string().optional().default(''),
  MONGODB_URI: z.string().optional().default(''),
  ADMIN_IDS: z
    .string()
    .optional()
    .default('')
    .transform((val) =>
      val
        .split(',')
        .map((id) => Number(id.trim()))
        .filter((id) => Number.isFinite(id) && id > 0)
    ),
  DEFAULT_LANGUAGE: z.enum(['uz', 'ru', 'en']).default('uz'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.string().default('info'),
});

export type EnvConfig = z.infer<typeof envSchema>;

let cachedEnv: EnvConfig | null = null;

export function getEnv(): EnvConfig {
  if (cachedEnv) return cachedEnv;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Environment konfiguratsiyasi xato: ${issues}`);
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}
