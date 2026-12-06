import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'FazaF — Talabalar uchun AI Ta’lim Platformasi',
    short_name: 'FazaF',
    description: '10 ta AI modulini o‘z ichiga olgan zamonaviy talabalar ekotizimi',
    start_url: '/',
    display: 'standalone',
    background_color: '#0f172a',
    theme_color: '#0f172a',
    lang: 'uz',
  };
}
