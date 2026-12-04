import type { Metadata } from 'next';
import './globals.css';
import AppShell from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'FazaF — Talabalar uchun AI Ta’lim Platformasi',
  description: '10 ta AI modulini o‘z ichiga olgan zamonaviy talabalar ekotizimi',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
