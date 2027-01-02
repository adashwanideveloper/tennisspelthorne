import Link from 'next/link';
import { CLUB } from '@/brand';
import type { Contact } from '@/shared/types';
import { COMPANY, COURTS, FREE_SESSION, OUR_APP, SOCIAL } from './facts';
import { Email, Phone } from './parts';

export const Footer = ({ contact }: { contact: Contact }) => (
  <footer className="bottom">
    <div className="wide">
      <div className="columns">
        <div className="about">
          <p className="name">{CLUB}</p>
          <p>The centre is run by {COMPANY}. Coaching is provided by Tennis Focus Academy.</p>
          <p><Link className="button lime" href={FREE_SESSION}>Book a free session</Link></p>
        </div>
        <nav aria-labelledby="foot-play">
          <h2 id="foot-play">Play</h2>
          <ul>
            <li><Link href={FREE_SESSION}>Free sessions</Link></li>
            <li><Link href="/group-coaching">Group coaching</Link></li>
            <li><Link href="/membership">Membership</Link></li>
            <li><a href={COURTS}>Book a court</a></li>
          </ul>
        </nav>
        <nav aria-labelledby="foot-club">
          <h2 id="foot-club">Club</h2>
          <ul>
            <li><Link href="/about">About us</Link></li>
            <li><Link href="/contact">Contact</Link></li>
            <li><Link href={OUR_APP}>Our app</Link></li>
            {SOCIAL.map(([name, link]) => <li key={name}><a href={link}>{name}</a></li>)}
          </ul>
        </nav>
        <div>
          <h2>Find us</h2>
          {contact.address && <address>{contact.address}</address>}
          <p>
            {contact.phone && <><Phone number={contact.phone} /><br /></>}
            {contact.email && <Email address={contact.email} />}
          </p>
        </div>
      </div>
      <div className="legal">
        <p>&copy; {new Date().getFullYear()} {COMPANY}</p>
        <ul>
          <li><Link href="/terms">Terms and conditions</Link></li>
          <li><Link href="/privacy-policy">Privacy policy</Link></li>
          <li><Link href="/refund-policy">Refunds and cancellation</Link></li>
          <li><Link href="/delete-account">Delete your account</Link></li>
        </ul>
      </div>
    </div>
  </footer>
);
