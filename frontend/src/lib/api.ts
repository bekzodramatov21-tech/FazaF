export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options?.headers || {}),
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Server bilan bog‘lanishda xatolik');
  }

  return (await res.json()) as T;
}

export interface HealthInfo {
  status: string;
  database: 'mongodb' | 'local-fallback';
  ai: { provider: string; model: string };
}

export interface DashboardCounts {
  documents: number;
  presentations: number;
  exams: number;
  notes: number;
  tasks: number;
  pendingTasks: number;
  chats: number;
  audio: number;
  translations: number;
  research: number;
  skills: number;
}
