import type { Metadata, Viewport } from 'next';
import { Atkinson_Hyperlegible, Red_Hat_Mono } from 'next/font/google';

import './globals.css';

// Atkinson Hyperlegible: feita para leitura de relance, à distância de braço (iPad na maca).
const sans = Atkinson_Hyperlegible({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-sans', display: 'swap' });
// Red Hat Mono só para horas e medidas.
const mono = Red_Hat_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-mono', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Fisio', template: '%s · Fisio' },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${sans.variable} ${mono.variable} min-h-dvh bg-background font-sans text-[15px] antialiased`}>{children}</body>
    </html>
  );
}
