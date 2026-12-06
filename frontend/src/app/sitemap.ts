import type { MetadataRoute } from 'next';

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://frontend-ecru-gamma-69.vercel.app';

const ROUTES = [
  '',
  '/audio',
  '/documents',
  '/exams',
  '/notes',
  '/planner',
  '/presentations',
  '/research',
  '/skills',
  '/translator',
  '/tutor',
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return ROUTES.map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified: now,
    changeFrequency: route === '' ? 'daily' : 'weekly',
    priority: route === '' ? 1 : 0.8,
  }));
}
