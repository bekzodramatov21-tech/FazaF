import { NextResponse } from 'next/server';

const MAX_IMAGES_PER_WINDOW = 3;
const WINDOW_MS = 3 * 60 * 60 * 1000;

export async function GET() {
  const model = process.env.AI_MODEL_ASSISTANT || 'gemini-3-pro';
  const resetAt = new Date(Date.now() + WINDOW_MS).toISOString();

  return NextResponse.json({
    maxImages: MAX_IMAGES_PER_WINDOW,
    imagesUsed: 0,
    remainingImages: MAX_IMAGES_PER_WINDOW,
    windowResetAt: resetAt,
    remainingSeconds: Math.floor(WINDOW_MS / 1000),
    model,
  });
}
