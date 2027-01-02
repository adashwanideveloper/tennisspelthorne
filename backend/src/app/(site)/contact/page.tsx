import { CalendarDays, Mail, MapPin, Phone as PhoneIcon } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CLUB } from '@/brand';
import { contact, openLocations } from '@/server/club';
import { textPage } from '@/server/pages';
import { FREE_SESSION, mapsLink } from '@/site/facts';
import { Email, Head, Phone, Places, Players } from '@/site/parts';
import { Text } from '@/site/text';

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await textPage('contact')).title });

export default async function Page() {
  const { title, body } = await textPage('contact');
  const [{ phone, email, address }, places] = await Promise.all([contact(), openLocations()]);

  return (
    <>
      <Head title={title} />
      <div className="wide space contact">
        <div className="text intro"><Text body={body} /></div>
        <ul className="ways">
          {phone && <li><PhoneIcon className="icon" /><div><h2>Call us</h2><p><Phone number={phone} /></p></div></li>}
          {email && <li><Mail className="icon" /><div><h2>Write to us</h2><p><Email address={email} /></p></div></li>}
          {address && <li><MapPin className="icon" /><div><h2>Visit us</h2><address>{address}</address><p><a href={mapsLink(`${CLUB} ${address}`)}>Open in Google Maps</a></p></div></li>}
        </ul>
        {places.length > 0 && <><h2>Where we play</h2><Places places={places} /></>}
        <div className="two-sides">
          <section className="side">
            <CalendarDays className="icon" />
            <h2>New here?</h2>
            <p>Your first session is free. Tell us which days suit you, and we find one for you.</p>
            <p><Link className="button line" href={FREE_SESSION}>Book a free session</Link></p>
          </section>
          <Players />
        </div>
      </div>
    </>
  );
}
