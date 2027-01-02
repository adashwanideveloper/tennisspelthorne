import type { Metadata } from 'next';
import { contact } from '@/server/club';
import { openDatabase } from '@/server/pages';
import { Email, Head } from '@/site/parts';

export const metadata: Metadata = { title: 'Delete your account' };

/** Google Play asks for this page: how to delete an account without the app. */
export default async function Page() {
  await openDatabase();
  const { email } = await contact();

  return (
    <>
      <Head title="Delete your account" lead="You can do it yourself in the app, or ask us." />
      <div className="wide space">
        <div className="parts two">
          <section><h2>In the app</h2><p>Open <strong>Account</strong>, choose <strong>Delete account</strong>, and confirm. It happens straight away.</p></section>
          <section><h2>Without the app</h2><p>Write to {email ? <Email address={email} subject="Delete my account" /> : 'us'} from the email address of your account. We delete it within 30 days and confirm by email.</p></section>
          <section><h2>What is deleted</h2><p>Your details, your children&apos;s profiles and photos, and the forms you sent us on this website. This cannot be undone.</p></section>
          <section><h2>What stays</h2><p>Our own accounts of the payments we received, with your name, the amount and the date. Tax law asks us to keep them.</p></section>
        </div>
      </div>
    </>
  );
}
