import { isDbConnected } from '../database/connection';
import { BotUserModel } from '../database/models/BotUser';
import { BotActivityModel } from '../database/models/BotActivity';
import type { BotUserProfile, Language } from '../types';

const memoryUsers = new Map<number, BotUserProfile>();

export async function getOrCreateUser(input: {
  telegramId: number;
  username?: string;
  firstName: string;
  defaultLanguage?: Language;
}): Promise<{ user: BotUserProfile; isNew: boolean }> {
  if (isDbConnected()) {
    const existing = await BotUserModel.findOne({ telegramId: input.telegramId }).lean();
    if (existing) {
      return { user: existing as unknown as BotUserProfile, isNew: false };
    }
    const created = await BotUserModel.create({
      telegramId: input.telegramId,
      username: input.username,
      firstName: input.firstName,
      language: input.defaultLanguage || 'uz',
    });
    return { user: created.toObject() as unknown as BotUserProfile, isNew: true };
  }

  const cached = memoryUsers.get(input.telegramId);
  if (cached) return { user: cached, isNew: false };

  const profile: BotUserProfile = {
    telegramId: input.telegramId,
    username: input.username,
    firstName: input.firstName,
    language: input.defaultLanguage || 'uz',
    createdAt: new Date(),
    stats: { documentsGenerated: 0, aiRequests: 0 },
    settings: { notificationsEnabled: true },
  };
  memoryUsers.set(input.telegramId, profile);
  return { user: profile, isNew: true };
}

export async function updateUserLanguage(telegramId: number, language: Language): Promise<void> {
  if (isDbConnected()) {
    await BotUserModel.updateOne({ telegramId }, { $set: { language } });
    return;
  }
  const user = memoryUsers.get(telegramId);
  if (user) user.language = language;
}

export async function incrementUserStats(
  telegramId: number,
  field: 'aiRequests' | 'documentsGenerated'
): Promise<void> {
  if (isDbConnected()) {
    await BotUserModel.updateOne({ telegramId }, { $inc: { [`stats.${field}`]: 1 } });
    return;
  }
  const user = memoryUsers.get(telegramId);
  if (user) user.stats[field] += 1;
}

export async function logActivity(
  telegramId: number,
  action: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  if (isDbConnected()) {
    await BotActivityModel.create({ telegramId, action, metadata });
  }
}

export async function getAllUsersCount(): Promise<number> {
  if (isDbConnected()) {
    return BotUserModel.countDocuments();
  }
  return memoryUsers.size;
}

export async function getAllUserIds(): Promise<number[]> {
  if (isDbConnected()) {
    const docs = await BotUserModel.find({}, { telegramId: 1 }).lean();
    return docs.map((d: { telegramId: number }) => d.telegramId);
  }
  return Array.from(memoryUsers.keys());
}
