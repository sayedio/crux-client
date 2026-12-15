import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { Atkinson_Hyperlegible_Next } from 'next/font/google';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { ThemeProvider } from 'next-themes';
import { ConnectionNotice } from '@/components/feedback/connection-notice';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { DensityApplier } from '@/lib/density';
import { QueryProvider } from '@/lib/query/query-provider';
import './globals.css';

const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ['latin', 'latin-ext'],
  weight: 'variable',
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-atkinson',
});

export const metadata: Metadata = {
  title: { template: '%s | Crux Doctor Tracker', default: 'Crux Doctor Tracker' },
  description:
    'Crux Doctor Tracker is a secure admin portal for managing doctors and the patients they care for.',
  applicationName: 'Crux Doctor Tracker',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F3F5F8' },
    { media: '(prefers-color-scheme: dark)', color: '#0F141B' },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // The proxy issues a CSP nonce per request. The inline theme script needs it to run.
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <html lang="en" className={atkinson.variable} suppressHydrationWarning>
      <body>
        <a
          href="#main"
          className="fixed left-3 top-3 z-[100] -translate-y-24 rounded-control bg-ink px-4 py-2.5 text-label text-canvas focus:translate-y-0"
        >
          Skip to content
        </a>
        <ThemeProvider
          attribute="data-theme"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
          nonce={nonce}
        >
          <QueryProvider>
            <NuqsAdapter>
              <TooltipProvider>{children}</TooltipProvider>
              <Toaster />
              <DensityApplier />
              <ConnectionNotice />
            </NuqsAdapter>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
