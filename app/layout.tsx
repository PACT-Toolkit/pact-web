import { Analytics } from '@vercel/analytics/next';
import { type Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import localFont from 'next/font/local';

import { SplashOverlay } from '@/src/framework/motion';
import { isSplashEnabled } from '@/src/framework/motion/splash_enabled';

import { Providers } from './Providers';

import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

const ndot = localFont({
  src: '../public/assets/fonts/Ndot55Caps-Regular.otf',
  variable: '--font-ndot',
  display: 'swap',
});

const spaceGrotesk = localFont({
  src: '../public/assets/fonts/SpaceGrotesk-Regular.otf',
  variable: '--font-space-grotesk',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'PACT',
  description: 'Prompt-Attack Countermeasure Toolkit',
  icons: {
    icon: [
      {
        url: '/assets/images/pact-favicon.png',
        type: 'image/png',
        sizes: '512x512',
      },
    ],
    apple: [
      {
        url: '/assets/images/pact-apple-icon.png',
        type: 'image/png',
        sizes: '180x180',
      },
    ],
  },
};

const RootLayout = ({ children }: { children: React.ReactNode }) => (
  <html
    lang="en"
    className={`${inter.variable} ${jetbrainsMono.variable} ${ndot.variable} ${spaceGrotesk.variable}`}
    suppressHydrationWarning
  >
    <body className="font-sans antialiased" suppressHydrationWarning>
      <Providers>
        <div id="page-content">{children}</div>
        <SplashOverlay enabled={isSplashEnabled()} />
      </Providers>
      <Analytics />
    </body>
  </html>
);

export default RootLayout;
