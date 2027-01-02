import { ArrowLeft, MapPin, Smartphone } from 'lucide-react';
import Link from 'next/link';
import { appLinks, contact } from '@/server/club';
import type { ListEntry } from '@/server/models';
import { phone, wholePostcode } from '@/shared/format';
import { mapsLink } from './facts';

/** The top of every page below the home page. */
export function Head({ title, lead, picture, back }: { title: string; lead?: string | null; picture?: string; back?: { href: string; label: string } }) {
  return (
    <div className={picture ? 'head has-picture' : 'head'}>
      <div className="wide">
        {back && <Link className="back" href={back.href}><ArrowLeft className="icon" />{back.label}</Link>}
        <h1>{title}</h1>
        {lead && <p>{lead}</p>}
      </div>
      {picture && <img src={`/site/img/${picture}.jpg`} alt="" width="1200" height="800" />}
    </div>
  );
}

export const Phone = ({ number }: { number: string }) => <a href={`tel:${number}`}>{phone(number)}</a>;

/** A long address breaks before the @ and never inside a word. */
export function Email({ address, subject }: { address: string; subject?: string }) {
  const [name, domain] = address.split('@');
  return <a href={`mailto:${address}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`}>{name}<wbr />@{domain}</a>;
}

/** The links are saved in the Admin Panel under "Website and app texts". */
export async function StoreLinks({ look = '' }: { look?: 'lime' | 'line' | '' }) {
  const [{ ios, android }, { phone: number }] = await Promise.all([appLinks(), contact()]);
  if (!ios && !android) return <p className="soon">Coming soon to the App Store and Google Play.{number && <> Until then, please call <Phone number={number} />.</>}</p>;
  return (
    <p className="buttons">
      {ios && <a className={`button ${look}`} href={ios}>App for iPhone</a>}
      {android && <a className={`button ${look}`} href={android}>App for Android</a>}
    </p>
  );
}

/** Registered families use the app, not the website. */
export const Players = () => (
  <section className="side">
    <Smartphone className="icon" />
    <h2>Already a player?</h2>
    <p>Your details, your children and all memberships are in our app. Choose &quot;Log in with a code&quot;. You need no password.</p>
    <StoreLinks look="line" />
  </section>
);

/** The locations from the Admin Panel, each with a map. */
export const Places = ({ places }: { places: ListEntry[] }) => (
  <ul className="places">
    {places.map(({ _id, name, address }) => (
      <li key={_id}>
        <MapPin className="icon" />
        <div>
          <h3><a href={mapsLink(`${name} ${address ?? ''}`)}>{name}</a></h3>
          {address && <p>{wholePostcode(address)}</p>}
          <p className="go">Open in Google Maps</p>
        </div>
      </li>
    ))}
  </ul>
);
