import { contact, pageOf } from '@/server/club';
import { open } from '@/server/http';
import { notFound } from '@/server/errors';

/** The texts in the app: terms, privacy, refunds, about, contact and coaching. */
export const GET = open(async ({ params: { slug } }) => {
  const page = await pageOf(slug);
  if (!page) throw notFound();
  return { data: { slug, title: page.title, body: page.body, ...(slug === 'contact' ? { contact: await contact() } : {}) } };
});
