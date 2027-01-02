import type { Metadata } from 'next';
import Link from 'next/link';
import { plansOnSale } from '@/server/club';
import { openDatabase } from '@/server/pages';
import { money, period } from '@/shared/format';
import { FREE_SESSION } from '@/site/facts';
import { Head } from '@/site/parts';

export const metadata: Metadata = { title: 'Membership' };

/** The plans on sale. Each one has its own page with the form. */
export default async function Page() {
  await openDatabase();
  const plans = await plansOnSale();

  return (
    <>
      <Head title="Our monthly plans" lead="We want you to enjoy your tennis and play as much as you can! Flexible coaching programmes and court membership options to suit all players." picture="adults" />
      <div className="wide space">
        {plans.length === 0 ? <p className="notice">There are no plans on sale at the moment. Please <Link href="/contact">contact us</Link>.</p> : (
          <ul className="plans">
            {plans.map(({ _id, slug, name, price_pence, billing_type, features }) => (
              <li key={_id}>
                <h2><Link href={`/membership/${slug}`}>{name}</Link></h2>
                <p className="price"><strong>{money(price_pence)}</strong> {period[billing_type]}</p>
                <ul className="ticks">{features.map((point) => <li key={point}>{point}</li>)}</ul>
                {features.length > 4 && <p className="more">and {features.length - 3} more</p>}
                <span className="button line" aria-hidden="true">Choose this plan</span>
              </li>
            ))}
            <li className="first">
              <h2>Not sure yet?</h2>
              <p>Try a free session first. Meet the coach and see which plan suits you.</p>
              <Link className="button lime" href={FREE_SESSION}>Book a free session</Link>
            </li>
          </ul>
        )}
      </div>
    </>
  );
}
