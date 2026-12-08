import type { Metadata } from 'next';
import { Instrument_Serif, Plus_Jakarta_Sans, Caveat } from 'next/font/google';
import './globals.css';

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: ['400'],
  style: ['normal', 'italic'],
  variable: '--font-editorial',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-body',
  display: 'swap',
});

const caveat = Caveat({
  subsets: ['latin'],
  weight: ['500', '600'],
  variable: '--font-script',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Tutor Archive — Botanical ESL Folio',
  description: 'A living archive of ESL lesson decks, warm-up games, and margin notes.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${jakarta.variable} ${caveat.variable}`}
    >
      <body
        style={{ fontFamily: 'var(--font-body), sans-serif' }}
        className="bg-[#E6E4DC] text-[#231F1B] antialiased selection:bg-[#4A5D46] selection:text-[#F6F3EC]"
      >
        {children}
      </body>
    </html>
  );
}
