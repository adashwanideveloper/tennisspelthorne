import { CircleAlert } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { FREE_SESSION } from '@/site/facts';

export const metadata: Metadata = { title: 'We cannot find that page' };

export default function NotFound() {
  return (
    <div className="result-page">
      <section className="result">
        <CircleAlert className="icon mark off" />
        <h1>We cannot find that page</h1>
        <p>The address may have changed. Try the menu above, or go back to the home page.</p>
        <p className="buttons"><Link className="button" href="/">Go to the home page</Link><Link className="button line" href={FREE_SESSION}>Book a free session</Link></p>
      </section>
    </div>
  );
}
