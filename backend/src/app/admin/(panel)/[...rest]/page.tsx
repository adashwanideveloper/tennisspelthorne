import { redirect } from 'next/navigation';

/** An address that does not exist. */
export default function Page() {
  redirect('/admin');
}
