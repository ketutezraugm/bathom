import type { ReactNode } from 'react';
import Footer from '../components/Footer';
import '../styles/tokens.css';

export const metadata = { title: 'Bathom' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Footer />
      </body>
    </html>
  );
}
