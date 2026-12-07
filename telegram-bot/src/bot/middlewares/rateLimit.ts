const lastRequest = new Map<number, number>();

export function isRateLimited(userId: number, windowMs = 1200): boolean {
  const now = Date.now();
  const prev = lastRequest.get(userId) || 0;
  if (now - prev < windowMs) return true;
  lastRequest.set(userId, now);
  return false;
}
