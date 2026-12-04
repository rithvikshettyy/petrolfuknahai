import { Barlow } from 'next/font/google';
import localFont from 'next/font/local';
import SiteFooter from '@/components/SiteFooter';
import { THEME_BOOT } from '@/lib/theme';
import './globals.css';
import './theme-light.css';

// Self-hosted at build time: no render-blocking request to Google Fonts.
// Prefectura (free for commercial use, see app/fonts/Prefectura-LICENSE.txt): one heavy weight, used for display type.
// The weight range stops the browser from synthesising bold on top of it.
const heading = localFont({ src: './fonts/Prefectura.woff2', weight: '100 900', style: 'normal', variable: '--font-heading', display: 'swap' });
const body = Barlow({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-body', display: 'swap' });

export const metadata = {
  title: 'PFH — Petrol Fukna Hai',
  description: 'PFH. Petrol Fukna Hai. A community for riders, good roads and better company. Discover rides and create your rider profile.',
  icons: { icon: { url: '/assets/mark.svg', type: 'image/svg+xml' } },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#111110',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${heading.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        {/* Applies the saved light/dark choice before the page paints. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body>
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
