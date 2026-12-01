import type { Metadata, Viewport } from 'next';
import '@fontsource/titillium-web/300.css';
import '@fontsource/titillium-web/400.css';
import '@fontsource/titillium-web/600.css';
import '@fontsource/titillium-web/700.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'ÖRT Etikai Asszisztens',
  description: 'Forrásmegjelölt válaszok a Magyar Reklámetikai Kódexről és a reklámjogról.',
  icons: { icon: '/favicon.png' },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hu">
      <body>{children}</body>
    </html>
  );
}
