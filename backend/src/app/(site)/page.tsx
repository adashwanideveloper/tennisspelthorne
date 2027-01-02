import { ArrowRight, Award, ChevronRight, Coffee, IdCard, Phone, ShieldCheck, Smile, Users } from 'lucide-react';
import Link from 'next/link';
import { openLocations, plansOnSale } from '@/server/club';
import { openDatabase } from '@/server/pages';
import { money, period } from '@/shared/format';
import type { PROGRAMMES } from '@/shared/types';
import { FREE_SESSION } from '@/site/facts';
import { Places, StoreLinks } from '@/site/parts';

const GROUPS: [name: (typeof PROGRAMMES)[number], picture: string, who: string, text: string][] = [
  ['Tots tennis', 'tots', 'Ages 3 and 4', 'First steps with a ball and a racket.'],
  ['Junior tennis', 'juniors', 'Ages 5 to 16', 'For all abilities, in term time and school holidays.'],
  ['Adult tennis', 'adults', 'Beginners to experienced', 'Reach your potential whilst having fun.'],
  ['Pickleball', 'pickleball', 'All ages and abilities', 'Easy to learn, fun to play and very social.'],
];

const STEPS = [
  ['Ask for a free session', 'New players fill in a short form on this website. You need no account and no app.'],
  ['Come and play', 'Meet the coach, try a session and hear which group suits you.'],
  ['Join us', 'Choose a membership and keep everything together in our app.'],
];

const QUOTES = [
  'Great coaching with inclusive atmosphere.',
  'Great place to come and relax while you watch your children play tennis. Friendly atmosphere.',
  'Nice place to play tennis, we are as beginners enjoying playing there.',
];

export default async function Page() {
  await openDatabase();
  const [plans, places] = await Promise.all([plansOnSale(), openLocations()]);

  return (
    <>
      <section className="hero">
        <div className="words">
          <h1>Tennis for everyone in Ashford and Staines</h1>
          <p>A fantastic way to have fun, get fit and meet new people. Lessons for every age and level with qualified LTA/PTR coaches.</p>
          <p className="buttons"><Link className="button lime" href={FREE_SESSION}>Book a free session</Link><Link className="button clear" href="/membership">Memberships</Link></p>
        </div>
        <img src="/site/img/hero-small.jpg" srcSet="/site/img/hero-small.jpg 1200w, /site/img/hero.jpg 2400w" sizes="(min-width: 1000px) 75vw, 100vw" alt="A smiling girl holding a racket and a tennis ball" width="2400" height="1600" fetchPriority="high" />
      </section>

      <section className="wide space">
        <h2>Find your group</h2>
        <ul className="groups">
          {GROUPS.map(([name, picture, who, text]) => (
            <li key={name}>
              <img src={`/site/img/${picture}.jpg`} alt="" loading="lazy" width="1200" height="800" />
              <div>
                <h3><Link href={`/group-coaching?programme=${encodeURIComponent(name)}#free-session`}>{name}</Link></h3>
                <p>{who}</p>
                <p className="quiet">{text}</p>
              </div>
              <ArrowRight className="icon" />
            </li>
          ))}
        </ul>
      </section>

      <section className="tint">
        <div className="wide space">
          <h2>How to start</h2>
          <ol className="steps">{STEPS.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ol>
        </div>
      </section>

      {plans.length > 0 && (
        <section className="wide space plans-short">
          <div>
            <h2>Monthly memberships</h2>
            <p className="lead">There is a plan to suit you, whether you&apos;ve played lots or not at all. Book the days that suit you each week.</p>
            <p><Link className="button line" href="/membership">Compare the plans</Link></p>
          </div>
          <ul className="price-list">
            {plans.map((plan) => (
              <li key={plan._id}>
                <div><h3><Link href={`/membership/${plan.slug}`}>{plan.name}</Link></h3><p>{plan.features[0]}</p></div>
                <p className="price"><strong>{money(plan.price_pence)}</strong> {period[plan.billing_type]}</p>
                <ChevronRight className="icon" />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="app" id="app">
        <div className="wide">
          <div className="words">
            <h2>Already a player? Everything is in our app</h2>
            <ul className="points">
              <li><Users className="icon" />One login for the whole family</li>
              <li><Smile className="icon" />A profile with a photo for each child</li>
              <li><Phone className="icon" />Your contact and emergency details, always up to date</li>
              <li><IdCard className="icon" />All memberships with their prices</li>
            </ul>
            <p>To log in, choose &quot;Log in with a code&quot; and enter the email or mobile you gave us. You need no password.</p>
            <StoreLinks look="lime" />
          </div>
          <div className="phone"><img src="/site/img/app.jpg" alt="The start page of the app with the children of a family" loading="lazy" width="780" height="1688" /></div>
        </div>
      </section>

      <section className="wide space split">
        <img src="/site/img/coaching.jpg" alt="A girl lying on court behind a row of tennis balls" loading="lazy" width="1900" height="1308" />
        <div className="text">
          <h2>About the club</h2>
          <p>We are a leading tennis centre and professional tennis coaching team based in Ashford near Staines, Middlesex. We believe tennis should be enjoyed by everyone, irrespective of age, ability and background. No silly all white rules, politics or committees.</p>
          <ul className="points">
            <li><Award className="icon" />Qualified LTA/PTR coaches from Tennis Focus Academy</li>
            <li><ShieldCheck className="icon" />All coaches are DBS checked</li>
            <li><Coffee className="icon" />A coffee shop overlooking the courts</li>
          </ul>
          <p><Link className="button line" href="/about">More about us</Link></p>
        </div>
      </section>

      {places.length > 0 && (
        <section className="wide">
          <h2>Where we play</h2>
          <Places places={places} />
        </section>
      )}

      <section className="wide space">
        <h2>What players say</h2>
        <div className="quotes">{QUOTES.map((quote) => <figure key={quote}><blockquote>{quote}</blockquote><figcaption>Google review</figcaption></figure>)}</div>
      </section>
    </>
  );
}
