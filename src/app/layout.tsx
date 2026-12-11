import type { Metadata, Viewport } from 'next';
import { getBrandName } from '@/lib/config';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
};

export function generateMetadata(): Metadata {
  const brand = getBrandName();
  return {
    title: `${brand} — Equipment & Crew Rentals`,
    description:
      'Browse daily equipment and crew rental rates and request a quick callback.',
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 font-sans text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
