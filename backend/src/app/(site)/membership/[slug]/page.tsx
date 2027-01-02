import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { Plan } from '@/server/models';
import { openDatabase } from '@/server/pages';
import { startDays } from '@/server/website';
import { money, period } from '@/shared/format';
import { signUp } from '@/site/actions';
import { Choices, Form, Input, Tick } from '@/site/Form';
import { Head } from '@/site/parts';

const planAt = cache(async (slug: string) => {
  await openDatabase();
  return (await Plan.findOne({ slug, is_active: true }).lean()) ?? notFound();
});

export async function generateMetadata({ params }: PageProps<'/membership/[slug]'>): Promise<Metadata> {
  const { name, description } = await planAt((await params).slug);
  return { title: name, description };
}

const GENDERS = [['male', 'Male'], ['female', 'Female'], ['other', 'Other'], ['not_said', 'Prefer not to say']] as const;

export default async function Page({ params }: PageProps<'/membership/[slug]'>) {
  const plan = await planAt((await params).slug);
  const { first, last } = startDays();

  return (
    <>
      <Head title={plan.name} lead={plan.description} back={{ href: '/membership', label: 'All plans' }} />
      <div className="wide space with-side form-first">
        <aside>
          <section className="summary">
            <p className="price big"><strong>{money(plan.price_pence)}</strong> {period[plan.billing_type]}</p>
            <ul className="ticks">{plan.features.map((point) => <li key={point}>{point}</li>)}</ul>
            {plan.billing_type !== 'one_time' && (
              <p className="hint">A rolling membership. You pay in advance and can cancel with one full calendar month&apos;s notice. See <a href="/refund-policy" target="_blank">refunds and cancellation</a>.</p>
            )}
          </section>
        </aside>

        <section className="card" id="form">
          <h2>Sign up</h2>
          <Form
            action={signUp}
            page={`/membership/${plan.slug}#form`}
            button="Sign up"
            note="Nothing is charged now. We will contact you to arrange the payment."
            thanks={<><strong>Thank you, we have your form.</strong> We will contact you to arrange the payment. Nothing has been charged yet.</>}
          >
            <input type="hidden" name="plan" value={plan.slug} />
            <div className="part">
              <h3>The player</h3>
              <div className="pair names">
                <Input name="first_name" label="First name" placeholder="Anna" maxLength={80} />
                <Input name="last_name" label="Last name" placeholder="Smith" maxLength={80} />
              </div>
              <div className="pair">
                <Input name="date_of_birth" label="Date of birth" type="date" min="1920-01-01" max={first} wrong="Enter a valid date in the past." />
                <Input name="school_year" label="School year" placeholder="Year 4" maxLength={40} optional />
              </div>
              <Choices name="gender" label="Gender" options={GENDERS} />
              <Input name="medical" label="Any medical conditions" type="textarea" placeholder="For example: asthma, carries an inhaler" hint="If there are no conditions, please enter none." maxLength={1000} />
            </div>
            <div className="part">
              <h3>Contact</h3>
              <Input name="guardian_name" label="Parent or guardian" placeholder="Full name" hint="Needed if the player is under 18." maxLength={120} optional />
              <Input name="email" label="Email" type="email" placeholder="name@example.com" autoComplete="email" maxLength={255} />
              <div className="pair">
                <Input name="mobile" label="Mobile phone" type="tel" placeholder="07700 900123" autoComplete="tel" maxLength={30} />
                <Input name="home_phone" label="Home phone" type="tel" placeholder="01784 555123" maxLength={30} optional />
              </div>
            </div>
            <div className="part">
              <h3>In an emergency</h3>
              <div className="pair">
                <Input name="emergency_name" label="Who should we call?" placeholder="Full name" maxLength={120} />
                <Input name="emergency_phone" label="Their phone" type="tel" placeholder="07700 900456" maxLength={30} />
              </div>
            </div>
            <div className="part">
              <h3>Start and agreement</h3>
              <Input name="starts_on" label="Start date" type="date" defaultValue={first} min={first} max={last} wrong="Please choose a day from today up to two months ahead." hint="From today up to two months ahead." />
              <Tick name="photo_consent">Photos of the player may be used in publicity or advertising for Tennis Focus Academy. (optional)</Tick>
              <Tick name="marketing_consent">Send me information about events and offers. (optional)</Tick>
              <Tick name="lta_registration">Register the player for the free LTA British Tennis Membership. (optional)</Tick>
              <Tick name="terms" required>
                I am over 18, or I am the player&apos;s parent or legal guardian. I agree to basic first aid and to the player being taken to hospital in an emergency. I agree to the <a href="/terms" target="_blank">terms and conditions</a>, the <a href="/refund-policy" target="_blank">refund policy</a> and the <a href="/privacy-policy" target="_blank">privacy policy</a>.
              </Tick>
            </div>
          </Form>
        </section>
      </div>
    </>
  );
}
