import type { Metadata, Viewport } from 'next';
import {
  Caveat,
  Courier_Prime,
  Inter,
  Montserrat,
  Pacifico,
  Playfair_Display,
  Plus_Jakarta_Sans,
  Poppins,
  Space_Mono,
} from 'next/font/google';
import './globals.css';
import { Nav } from '@/components/Nav';
import { Footer } from '@/components/Footer';
import { resolveServerOrigin } from '@/lib/inviteUrl';

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-jakarta', display: 'swap' });
const playfair = Playfair_Display({ subsets: ['latin'], weight: ['400', '600', '700'], style: ['normal', 'italic'], variable: '--font-playfair', display: 'swap' });
const inter = Inter({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--font-inter', display: 'swap' });
const montserrat = Montserrat({ subsets: ['latin'], weight: ['700'], variable: '--font-montserrat', display: 'swap' });
const courierPrime = Courier_Prime({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-courier-prime', display: 'swap' });
const poppins = Poppins({ subsets: ['latin'], weight: ['400', '600', '800'], variable: '--font-poppins', display: 'swap' });
const spaceMono = Space_Mono({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-space-mono', display: 'swap' });
const pacifico = Pacifico({ subsets: ['latin'], weight: ['400'], variable: '--font-pacifico', display: 'swap' });
const caveat = Caveat({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-caveat', display: 'swap' });

const fontVars = [
  jakarta.variable,
  playfair.variable,
  inter.variable,
  montserrat.variable,
  courierPrime.variable,
  poppins.variable,
  spaceMono.variable,
  pacifico.variable,
  caveat.variable,
].join(' ');

const siteOrigin = resolveServerOrigin();
const title = 'Fun Shot — Capture Your Story, Frame by Frame';
const description =
  'A free, open-source dual-column 4-frame social photobooth for friends and long-distance duos. Custom PNG frames, pose-matching, email invites, and PNG/JPG/MP4 export.';

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title,
  description,
  openGraph: {
    type: 'website',
    siteName: 'Fun Shot',
    title,
    description,
    url: '/',
    images: [
      {
        url: '/og-preview.png',
        width: 1200,
        height: 630,
        type: 'image/png',
        alt: 'Fun Shot — Capture Your Story, Frame by Frame',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: ['/og-preview.png'],
  },
};

export const viewport: Viewport = { themeColor: '#FAF8F5', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVars}>
      <body className="min-h-screen font-sans">
        <Nav />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
