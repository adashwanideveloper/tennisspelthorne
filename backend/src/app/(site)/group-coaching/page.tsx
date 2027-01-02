import type { Metadata } from 'next';
import Link from 'next/link';
import { contact } from '@/server/club';
import { textPage } from '@/server/pages';
import { DAYS, EXPERIENCE, PROGRAMMES } from '@/shared/types';
import { askForSession } from '@/site/actions';
import { FREE_SESSION } from '@/site/facts';
import { Choices, Form, Input } from '@/site/Form';
import { Head, Phone, StoreLinks } from '@/site/parts';
import { Blocks, Lines, splitText } from '@/site/text';

export const generateMetadata = async (): Promise<Metadata> => ({ title: (await textPage('coaching')).title });

/** The answer itself is the text on the button. */
const same = (answers: readonly string[]) => answers.map((answer) => [answer, answer] as const);

export default async function Page({ searchParams }: PageProps<'/group-coaching'>) {
  const [{ programme }, { title, body }, club] = await Promise.all([searchParams, textPage('coaching'), contact()]);
  const { intro, blocks } = splitText(body);
  // The groups on the home page open this page with their name.
  const chosen = PROGRAMMES.find((name) => name === programme) ?? PROGRAMMES[0];

  return (
    <>
      <Head title={title} picture="juniors" />
      <div className="wide space coaching">
        <div className="text intro"><Lines lines={intro} /></div>
        <Blocks parts={blocks} />
        <p className="buttons"><Link className="button" href={FREE_SESSION}>Book a free session</Link><Link className="button line" href="/membership">See memberships</Link></p>
      </div>

      <div className="tint">
        <div className="wide space ask" id="free-session">
          <div className="text">
            <h2>Ask for a free session</h2>
            <p>Are you new? Tell us what you would like to try and which days suit you. We find a session and contact you.</p>
            <p>You need no account and no app.{club.phone && <> If you would rather talk to us, call <Phone number={club.phone} />.</>}</p>
          </div>
          <section className="card">
            <Form
              key={chosen}
              action={askForSession}
              page={FREE_SESSION}
              button="Send my request"
              note={<>We use these details to arrange your session. See our <a href="/privacy-policy" target="_blank">privacy policy</a>.</>}
              thanks={<><strong>Thank you, we have your request.</strong> We will contact you to agree a day and time.</>}
              registered={<StoreLinks />}
            >
              <div className="part">
                <Choices name="programme" label="What would you like to try?" options={same(PROGRAMMES)} value={chosen} />
                <Choices name="experience" label="Your experience" options={same(EXPERIENCE)} />
                <Choices name="days" label="Most convenient days" options={same(DAYS)} needed="Please choose at least one day." short />
              </div>
              <div className="part">
                <div className="pair names">
                  <Input name="first_name" label="First name" placeholder="Anna" autoComplete="given-name" maxLength={80} />
                  <Input name="last_name" label="Last name" placeholder="Smith" autoComplete="family-name" maxLength={80} />
                </div>
                <div className="pair">
                  <Input name="email" label="Email" type="email" placeholder="name@example.com" autoComplete="email" maxLength={255} />
                  <Input name="mobile" label="Mobile phone" type="tel" placeholder="07700 900123" autoComplete="tel" maxLength={30} />
                </div>
                <Input name="message" label="Any other relevant information?" type="textarea" placeholder="For example: the age of your child, or an injury we should know about" maxLength={1000} optional />
                <Input name="heard_from" label="How did you hear about us?" placeholder="For example: a friend, Google, school" maxLength={255} optional />
              </div>
            </Form>
          </section>
        </div>
      </div>
    </>
  );
}
