import { notFound } from 'next/navigation';

/** Every address that does not exist gets the "not found" page with the menu of the website. */
export default function Page() {
  notFound();
}
