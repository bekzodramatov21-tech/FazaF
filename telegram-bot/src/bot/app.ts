import { Bot, Context, InputFile } from 'grammy';
import type { EnvConfig } from '../config/env';
import { WebsiteApiClient } from '../integrations/website-api/client';
import {
  getAllUserIds,
  getAllUsersCount,
  getOrCreateUser,
  incrementUserStats,
  logActivity,
  updateUserLanguage,
} from '../services/user.service';
import type { Language, UserSession } from '../types';
import { t } from '../utils/i18n';
import { logger } from '../utils/logger';
import {
  academicTypesKeyboard,
  backCancelKeyboard,
  languageKeyboard,
  mainMenuKeyboard,
  presentationStylesKeyboard,
} from './keyboards/main';
import { isRateLimited } from './middlewares/rateLimit';

const sessions = new Map<number, UserSession>();
let maintenanceMode = false;

function getSession(userId: number): UserSession {
  const existing = sessions.get(userId);
  if (existing) return existing;
  const fresh: UserSession = { step: 'idle', data: {} };
  sessions.set(userId, fresh);
  return fresh;
}

export function createBot(env: EnvConfig, api: WebsiteApiClient): Bot {
  const bot = new Bot(env.BOT_TOKEN);

  const isAdmin = (userId?: number) => Boolean(userId && env.ADMIN_IDS.includes(userId));

  bot.use(async (ctx, next) => {
    const userId = ctx.from?.id;
    if (!userId) return;
    if (maintenanceMode && !isAdmin(userId)) {
      await ctx.reply(t(env.DEFAULT_LANGUAGE, 'maintenance'));
      return;
    }
    if (isRateLimited(userId)) return;
    await next();
  });

  bot.command('start', async (ctx) => {
    const from = ctx.from;
    if (!from) return;
    const { user } = await getOrCreateUser({
      telegramId: from.id,
      username: from.username,
      firstName: from.first_name,
      defaultLanguage: env.DEFAULT_LANGUAGE,
    });
    sessions.set(from.id, { step: 'idle', data: {} });
    await logActivity(from.id, 'start');
    await ctx.reply(t(user.language, 'welcome'), { reply_markup: mainMenuKeyboard() });
  });

  bot.command('admin', async (ctx) => {
    if (!isAdmin(ctx.from?.id)) return ctx.reply(t('uz', 'unauthorized'));
    const total = await getAllUsersCount();
    await ctx.reply(
      `🛡 *EduMind AI Admin Panel*\n\n👥 Foydalanuvchilar: ${total}\n🛠 Maintenance: ${maintenanceMode ? 'ON' : 'OFF'}\n\nBuyruqlar:\n/stats — Statistika\n/users — Foydalanuvchilar soni\n/broadcast — Xabar yuborish\n/maintenance — Texnik rejimni yoqish/o‘chirish`,
      { parse_mode: 'Markdown' }
    );
  });

  bot.command('stats', async (ctx) => {
    if (!isAdmin(ctx.from?.id)) return ctx.reply(t('uz', 'unauthorized'));
    const total = await getAllUsersCount();
    let healthText = 'Offline';
    try {
      const h = await api.health();
      healthText = `${h.status} (${h.database || 'db'})`;
    } catch {
      healthText = 'Unreachable';
    }
    await ctx.reply(`📊 *Statistika*\n\n👥 Jami foydalanuvchilar: ${total}\n🌐 Backend API: ${healthText}`, {
      parse_mode: 'Markdown',
    });
  });

  bot.command('users', async (ctx) => {
    if (!isAdmin(ctx.from?.id)) return ctx.reply(t('uz', 'unauthorized'));
    const total = await getAllUsersCount();
    await ctx.reply(`👥 Ro‘yxatdan o‘tgan foydalanuvchilar: ${total}`);
  });

  bot.command('maintenance', async (ctx) => {
    if (!isAdmin(ctx.from?.id)) return ctx.reply(t('uz', 'unauthorized'));
    maintenanceMode = !maintenanceMode;
    await ctx.reply(`🛠 Maintenance rejimi: ${maintenanceMode ? 'YOQILDI' : 'O‘CHIRILDI'}`);
  });

  bot.command('broadcast', async (ctx) => {
    if (!isAdmin(ctx.from?.id) || !ctx.from) return ctx.reply(t('uz', 'unauthorized'));
    const session = getSession(ctx.from.id);
    session.step = 'admin_broadcast';
    await ctx.reply('📢 Barcha foydalanuvchilarga yuboriladigan xabar matnini yozing:', {
      reply_markup: backCancelKeyboard(),
    });
  });

  bot.on('callback_query:data', async (ctx) => {
    const data = ctx.callbackQuery.data;
    const userId = ctx.from.id;
    const { user } = await getOrCreateUser({
      telegramId: userId,
      username: ctx.from.username,
      firstName: ctx.from.first_name,
      defaultLanguage: env.DEFAULT_LANGUAGE,
    });
    const session = getSession(userId);
    await ctx.answerCallbackQuery();

    if (data === 'action:cancel' || data === 'action:back') {
      session.step = 'idle';
      session.data = {};
      return ctx.reply(t(user.language, 'main_menu'), { reply_markup: mainMenuKeyboard() });
    }

    if (data === 'menu:academic') {
      session.step = 'academic_type';
      return ctx.reply('📚 Akademik ish turini tanlang:', { reply_markup: academicTypesKeyboard() });
    }

    if (data.startsWith('acad_type:')) {
      session.data.type = data.split(':')[1];
      session.step = 'academic_topic';
      return ctx.reply('✍️ Mavzuni kiriting:', { reply_markup: backCancelKeyboard() });
    }

    if (data === 'menu:presentation') {
      session.step = 'presentation_topic';
      return ctx.reply('🎨 Prezentatsiya mavzusini kiriting:', { reply_markup: backCancelKeyboard() });
    }

    if (data.startsWith('pres_style:')) {
      const style = data.split(':')[1];
      await ctx.reply(t(user.language, 'processing'));
      try {
        const res = await api.generatePresentation({
          topic: String(session.data.topic || 'Taqdimot'),
          slidesCount: Number(session.data.slides || 7),
          language: user.language,
          style,
        });
        await incrementUserStats(userId, 'aiRequests');
        session.step = 'idle';
        await ctx.reply(`✅ Prezentatsiya tayyor!\n\nMavzu: ${res.title || session.data.topic}\nSlaydlar: ${res.slides?.length || session.data.slides}`, {
          reply_markup: mainMenuKeyboard(),
        });
      } catch (err) {
        logger.error({ err }, 'Presentation generation failed');
        await ctx.reply(t(user.language, 'error_generic'), { reply_markup: mainMenuKeyboard() });
      }
      return;
    }

    if (data === 'menu:tutor') {
      session.step = 'tutor_chat';
      return ctx.reply('🧠 Savolingizni yozing (istalgan fan bo‘yicha):', { reply_markup: backCancelKeyboard() });
    }

    if (data === 'menu:notes') {
      session.step = 'notes_input';
      return ctx.reply('📝 Konspekt qilish uchun matn yuboring:', { reply_markup: backCancelKeyboard() });
    }

    if (data === 'menu:audio') {
      session.step = 'audio_input';
      return ctx.reply('🎧 Audio darslik uchun mavzu yoki matn yuboring:', { reply_markup: backCancelKeyboard() });
    }

    if (data === 'menu:translator') {
      session.step = 'translator_input';
      return ctx.reply('🌍 Tarjima qilish uchun matn yuboring:', { reply_markup: backCancelKeyboard() });
    }

    if (data === 'menu:research') {
      session.step = 'research_input';
      return ctx.reply('🔬 Tadqiqot mavzusini kiriting:', { reply_markup: backCancelKeyboard() });
    }

    if (data === 'menu:exam') {
      session.step = 'exam_subject';
      return ctx.reply('🎯 Qaysi fan bo‘yicha test tayyorlaymiz?', { reply_markup: backCancelKeyboard() });
    }

    if (data === 'menu:skills') {
      session.step = 'skills_topic';
      return ctx.reply('✨ Qaysi til yoki ko‘nikmani mashq qilamiz? (masalan: IELTS Writing)', {
        reply_markup: backCancelKeyboard(),
      });
    }

    if (data === 'menu:planner') {
      session.step = 'planner_add';
      return ctx.reply('📅 Yangi vazifa nomini yozing:', { reply_markup: backCancelKeyboard() });
    }

    if (data === 'menu:profile') {
      return ctx.reply(
        `👤 *Mening profilim*\n\nIsm: ${user.firstName}\nUsername: ${user.username ? '@' + user.username : 'yo‘q'}\nID: \`${user.telegramId}\`\nTil: ${user.language.toUpperCase()}\n📄 Hujjatlar: ${user.stats.documentsGenerated}\n🧠 AI so‘rovlar: ${user.stats.aiRequests}`,
        { parse_mode: 'Markdown', reply_markup: mainMenuKeyboard() }
      );
    }

    if (data === 'menu:history') {
      try {
        const docs = await api.listDocuments();
        const list = Array.isArray(docs) ? docs.slice(0, 5) : [];
        if (!list.length) {
          return ctx.reply('📂 Hozircha saqlangan hujjatlar yo‘q.', { reply_markup: mainMenuKeyboard() });
        }
        const text = list.map((d: { title?: string; type?: string }, i: number) => `${i + 1}. ${d.title || 'Hujjat'} (${d.type || 'doc'})`).join('\n');
        return ctx.reply(`📂 *Oxirgi hujjatlar:*\n\n${text}`, {
          parse_mode: 'Markdown',
          reply_markup: mainMenuKeyboard(),
        });
      } catch {
        return ctx.reply(t(user.language, 'error_generic'), { reply_markup: mainMenuKeyboard() });
      }
    }

    if (data === 'menu:settings') {
      return ctx.reply('⚙️ Tilni tanlang:', { reply_markup: languageKeyboard() });
    }

    if (data.startsWith('lang:')) {
      const lang = data.split(':')[1] as Language;
      await updateUserLanguage(userId, lang);
      return ctx.reply(t(lang, 'lang_updated'), { reply_markup: mainMenuKeyboard() });
    }

    if (data === 'menu:help') {
      return ctx.reply(
        '❓ *Yordam*\n\nEduMind AI — FazaF ta’lim platformasining rasmiy Telegram boti.\nBarcha funksiyalar menyu orqali ishlaydi. Savollar bo‘lsa /start bosing.',
        { parse_mode: 'Markdown', reply_markup: mainMenuKeyboard() }
      );
    }
  });

  bot.on('message:text', async (ctx: Context) => {
    const userId = ctx.from?.id;
    const text = ctx.message?.text;
    if (!userId || !text || text.startsWith('/')) return;

    const { user } = await getOrCreateUser({
      telegramId: userId,
      username: ctx.from?.username,
      firstName: ctx.from?.first_name || 'Talaba',
      defaultLanguage: env.DEFAULT_LANGUAGE,
    });
    const session = getSession(userId);

    if (session.step === 'admin_broadcast' && isAdmin(userId)) {
      const ids = await getAllUserIds();
      let sent = 0;
      for (const id of ids) {
        try {
          await bot.api.sendMessage(id, text);
          sent++;
        } catch {
          // Foydalanuvchi botni bloklagan bo'lishi mumkin
        }
      }
      session.step = 'idle';
      return ctx.reply(`✅ Xabar ${sent}/${ids.length} ta foydalanuvchiga yuborildi.`, {
        reply_markup: mainMenuKeyboard(),
      });
    }

    if (session.step === 'academic_topic') {
      session.data.topic = text;
      session.step = 'academic_subject';
      return ctx.reply('📖 Fan nomini kiriting:', { reply_markup: backCancelKeyboard() });
    }

    if (session.step === 'academic_subject') {
      session.data.subject = text;
      session.step = 'academic_pages';
      return ctx.reply('📄 Necha sahifa bo‘lsin? (masalan: 10):', { reply_markup: backCancelKeyboard() });
    }

    if (session.step === 'academic_pages') {
      const pages = Math.min(Math.max(Number(text) || 10, 3), 50);
      await ctx.reply(t(user.language, 'processing'));
      try {
        const doc = await api.generateDocument({
          type: String(session.data.type || 'referat'),
          topic: String(session.data.topic || 'Mavzu'),
          subject: String(session.data.subject || 'Umumiy'),
          language: user.language,
          pages,
        });
        await incrementUserStats(userId, 'documentsGenerated');
        await incrementUserStats(userId, 'aiRequests');
        session.step = 'idle';

        if (doc?._id) {
          const pdf = await api.exportDocumentBuffer(doc._id, 'pdf');
          await ctx.replyWithDocument(new InputFile(pdf, `${doc.title || 'document'}.pdf`), {
            caption: `✅ Tayyor: ${doc.title || session.data.topic}`,
            reply_markup: mainMenuKeyboard(),
          });
        } else {
          await ctx.reply(`✅ Hujjat tayyor: ${doc?.title || session.data.topic}`, {
            reply_markup: mainMenuKeyboard(),
          });
        }
      } catch (err) {
        logger.error({ err }, 'Academic document generation failed');
        await ctx.reply(t(user.language, 'error_generic'), { reply_markup: mainMenuKeyboard() });
      }
      return;
    }

    if (session.step === 'presentation_topic') {
      session.data.topic = text;
      session.step = 'presentation_slides';
      return ctx.reply('🔢 Nechta slayd bo‘lsin? (masalan: 7):', { reply_markup: backCancelKeyboard() });
    }

    if (session.step === 'presentation_slides') {
      session.data.slides = Math.min(Math.max(Number(text) || 7, 3), 25);
      session.step = 'presentation_style';
      return ctx.reply('🎨 Uslubni tanlang:', { reply_markup: presentationStylesKeyboard() });
    }

    if (session.step === 'tutor_chat') {
      await ctx.reply(t(user.language, 'processing'));
      try {
        const res = await api.tutorChat({ message: text });
        await incrementUserStats(userId, 'aiRequests');
        return ctx.reply(res.reply || res.answer || 'Javob olindi.', { reply_markup: backCancelKeyboard() });
      } catch {
        return ctx.reply(t(user.language, 'error_generic'), { reply_markup: mainMenuKeyboard() });
      }
    }

    if (session.step === 'notes_input') {
      await ctx.reply(t(user.language, 'processing'));
      try {
        const res = await api.generateNotes({ text });
        await incrementUserStats(userId, 'aiRequests');
        session.step = 'idle';
        return ctx.reply(`📝 *Konspekt:*\n\n${res.summary || JSON.stringify(res)}`, {
          parse_mode: 'Markdown',
          reply_markup: mainMenuKeyboard(),
        });
      } catch {
        return ctx.reply(t(user.language, 'error_generic'), { reply_markup: mainMenuKeyboard() });
      }
    }

    if (session.step === 'translator_input') {
      await ctx.reply(t(user.language, 'processing'));
      try {
        const res = await api.translateText({ text, targetLang: user.language });
        await incrementUserStats(userId, 'aiRequests');
        session.step = 'idle';
        return ctx.reply(`🌍 *Tarjima:*\n\n${res.translatedText || res.result || text}`, {
          parse_mode: 'Markdown',
          reply_markup: mainMenuKeyboard(),
        });
      } catch {
        return ctx.reply(t(user.language, 'error_generic'), { reply_markup: mainMenuKeyboard() });
      }
    }

    if (session.step === 'exam_subject') {
      await ctx.reply(t(user.language, 'processing'));
      try {
        const res = await api.generateExam({ subject: text, count: 5 });
        await incrementUserStats(userId, 'aiRequests');
        session.step = 'idle';
        return ctx.reply(`🎯 *${text}* bo‘yicha testlar tayyor! (${res.totalQuestions || 5} ta savol)`, {
          parse_mode: 'Markdown',
          reply_markup: mainMenuKeyboard(),
        });
      } catch {
        return ctx.reply(t(user.language, 'error_generic'), { reply_markup: mainMenuKeyboard() });
      }
    }

    if (session.step === 'planner_add') {
      try {
        await api.createTask({ title: text });
        session.step = 'idle';
        return ctx.reply(`✅ Vazifa qo‘shildi: *${text}*`, {
          parse_mode: 'Markdown',
          reply_markup: mainMenuKeyboard(),
        });
      } catch {
        return ctx.reply(t(user.language, 'error_generic'), { reply_markup: mainMenuKeyboard() });
      }
    }

    return ctx.reply(t(user.language, 'main_menu'), { reply_markup: mainMenuKeyboard() });
  });

  bot.catch((err) => {
    logger.error({ err }, 'Telegram bot xatoligi');
  });

  return bot;
}
