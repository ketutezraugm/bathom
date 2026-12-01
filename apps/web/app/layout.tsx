import type { ReactNode } from 'react';
import { Atkinson_Hyperlegible_Next, Martian_Mono } from 'next/font/google';
import Footer from '../components/Footer';
import '../styles/tokens.css';
import ui from '../components/ui.module.css';

// Self-hosted at build time by next/font, so text never flashes in a fallback face.
const martian = Martian_Mono({ subsets: ['latin'], axes: ['wdth'], variable: '--font-martian' });
const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-atkinson',
});

export const metadata = {
  title: 'Bathom',
  description: 'Liquidity for HSKSwap, paid for by the block it was there.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${martian.variable} ${atkinson.variable}`}>
      <body>
        <a className={ui.skip} href="#main">
          Skip to content
        </a>
        {children}
        <Footer />
      </body>
    </html>
  );
}
