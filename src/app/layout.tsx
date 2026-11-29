import type { Metadata, Viewport } from 'next';
import { DM_Serif_Display, Inter } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/theme-provider';
import { Navbar } from '@/components/navbar';
import { MobileHeader, MobileTabBar } from '@/components/mobile-nav';
import { Footer } from '@/components/footer';
import { StoreHydrator } from '@/components/store-hydrator';
import { Toaster } from '@/components/ui/toast';
import { PwaRegistrar } from '@/components/pwa-registrar';
import { AnalyticsTracker } from '@/components/analytics-tracker';
import { UpdateNotifier } from '@/components/update-notifier';
import { PageTransition } from '@/components/page-transition';
import { Suspense } from 'react';

const dmSerif = DM_Serif_Display({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-serif',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#071613',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'Promedia — Tu progreso académico bajo control',
  description:
    'Plataforma de seguimiento y proyección académica para estudiantes. Conoce tu promedio, estima qué necesitas y organiza tus metas.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Promedia',
  },
  icons: {
    icon: [
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" data-theme="editorial" suppressHydrationWarning className={`${dmSerif.variable} ${inter.variable} h-full`}>
      <body className="flex min-h-screen flex-col font-sans bg-[var(--color-bg)] text-[var(--color-text-primary)]">
        <ThemeProvider>
          <PwaRegistrar />
          <Suspense fallback={null}>
            <AnalyticsTracker />
          </Suspense>

          {/* Desktop Navigation */}
          <Suspense fallback={<header className="hidden h-16 w-full border-b border-[var(--color-border)] md:block" />}>
            <Navbar />
          </Suspense>

          {/* Mobile Header */}
          <Suspense fallback={<div className="h-14 border-b border-[var(--color-border)] md:hidden" />}>
            <MobileHeader />
          </Suspense>

          <UpdateNotifier />

          {/* Main Content Area */}
          <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-6 pb-24 md:py-10 md:pb-10">
            <StoreHydrator>
              <PageTransition>{children}</PageTransition>
            </StoreHydrator>
          </main>

          {/* Clean Footer */}
          <Footer />

          {/* Mobile Bottom Tab Bar */}
          <Suspense fallback={<div className="h-16 md:hidden" />}>
            <MobileTabBar />
          </Suspense>

          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
