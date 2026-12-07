import { describe, it, expect } from 'vitest';
import { t } from '../src/utils/i18n';
import { getOrCreateUser, updateUserLanguage } from '../src/services/user.service';
import { isRateLimited } from '../src/bot/middlewares/rateLimit';

describe('EduMind AI Bot Core', () => {
  it('supports uz, ru, en translations', () => {
    expect(t('uz', 'welcome')).toContain('EduMind AI');
    expect(t('ru', 'welcome')).toContain('EduMind AI');
    expect(t('en', 'welcome')).toContain('EduMind AI');
  });

  it('registers new user without duplicates and updates language', async () => {
    const first = await getOrCreateUser({ telegramId: 1001, firstName: 'Sherzod', defaultLanguage: 'uz' });
    expect(first.isNew).toBe(true);

    const second = await getOrCreateUser({ telegramId: 1001, firstName: 'Sherzod', defaultLanguage: 'uz' });
    expect(second.isNew).toBe(false);

    await updateUserLanguage(1001, 'en');
    const updated = await getOrCreateUser({ telegramId: 1001, firstName: 'Sherzod' });
    expect(updated.user.language).toBe('en');
  });

  it('enforces rate limit within window', () => {
    expect(isRateLimited(9999, 1000)).toBe(false);
    expect(isRateLimited(9999, 1000)).toBe(true);
  });
});
