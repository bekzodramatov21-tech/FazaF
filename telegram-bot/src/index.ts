import { getEnv } from './config/env';
import { connectDatabase } from './database/connection';
import { createApiClient } from './integrations/website-api/client';
import { createBot } from './bot/app';
import { logger } from './utils/logger';

async function bootstrap() {
  const env = getEnv();
  await connectDatabase(env.MONGODB_URI);
  const api = createApiClient(env.API_BASE_URL, env.API_KEY);
  const bot = createBot(env, api);

  logger.info('EduMind AI Telegram bot ishga tushmoqda...');
  await bot.start();
}

bootstrap().catch((err) => {
  logger.error({ err }, 'Botni ishga tushirishda kritik xatolik');
  process.exit(1);
});
