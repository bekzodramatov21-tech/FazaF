import type { Metadata, Viewport } from 'next';
import './globals.css';
import AppShell from '@/components/AppShell';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://frontend-ecru-gamma-69.vercel.app';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0f172a',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'FazaF — Talabalar uchun AI Ta’lim Platformasi',
    template: '%s | FazaF AI',
  },
  description:
    '10 ta AI modulini o‘z ichiga olgan zamonaviy talabalar ekotizimi: hujjatlar, taqdimotlar, imtihonlar, konspektlar, tarjimon va AI repetitor.',
  keywords: [
    'FazaF',
    'AI ta’lim',
    'talabalar platformasi',
    'referat',
    'kurs ishi',
    'taqdimot',
    'AI repetitor',
    'O‘zbekiston',
  ],
  authors: [{ name: 'FazaF Team' }],
  creator: 'FazaF',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'uz_UZ',
    url: SITE_URL,
    siteName: 'FazaF',
    title: 'FazaF — Talabalar uchun AI Ta’lim Platformasi',
    description:
      '10 ta AI modulini o‘z ichiga olgan zamonaviy talabalar ekotizimi.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FazaF — Talabalar uchun AI Ta’lim Platformasi',
    description:
      '10 ta AI modulini o‘z ichiga olgan zamonaviy talabalar ekotizimi.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'FazaF',
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Web',
    url: SITE_URL,
    description:
      '10 ta AI modulini o‘z ichiga olgan zamonaviy talabalar ekotizimi: hujjatlar, taqdimotlar, imtihonlar, konspektlar, tarjimon va AI repetitor.',
    inLanguage: 'uz',
  };

  return (
    <html lang="uz">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
