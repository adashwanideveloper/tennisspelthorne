import { MapPin, Phone as PhoneIcon, Smartphone } from 'lucide-react';
import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { preload } from 'react-dom';
import { CLUB } from '@/brand';
import { contact } from '@/server/club';
import { env } from '@/server/env';
import { openDatabase } from '@/server/pages';
import { phone } from '@/shared/format';
import { OUR_APP } from '@/site/facts';
import { Footer } from '@/site/Footer';
import { Header } from '@/site/Header';
import './site.css';

export const generateMetadata = (): Metadata => ({
  metadataBase: new URL(env.url),
  title: { default: `${CLUB}, Ashford and Staines`, template: `%s | ${CLUB}` },
  description: 'Tennis and pickleball in Ashford and Staines for tots, juniors and adults. Book a free session or choose a monthly membership.',
  alternates: { canonical: './' },
  openGraph: { images: '/site/img/hero.jpg' },
  icons: { icon: '/brand/favicon.png', apple: '/brand/touch-icon.png' },
});

export const viewport: Viewport = { themeColor: '#0069A8' };

/** Without JavaScript the menu is always open. */
const OPEN_MENU = '.menu { display: grid !important; position: static !important; } .menu-button { display: none !important; }';

export default async function Layout({ children }: LayoutProps<'/'>) {
  preload('/site/archivo.woff2', { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  await openDatabase();
  const club = await contact();

  return (
    <html lang="en-GB" data-scroll-behavior="smooth">
      <head>
        <noscript><style>{OPEN_MENU}</style></noscript>
      </head>
      <body>
        <a className="skip" href="#main">Skip to the content</a>
        <div className="bar" role="region" aria-label="Contact">
          <div className="wide">
            <Link href="/contact"><MapPin className="icon" />Ashford and Staines-upon-Thames</Link>
            {club.phone && <a href={`tel:${club.phone}`}><PhoneIcon className="icon" />{phone(club.phone)}</a>}
            <Link className="end" href={OUR_APP}><Smartphone className="icon" />Already a player? Log in to our app</Link>
          </div>
        </div>
        <Header />
        <main id="main">{children}</main>
        <Footer contact={club} />
      </body>
    </html>
  );
}
