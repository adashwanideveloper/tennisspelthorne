import { connection } from 'next/server';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { accountOf, ADMIN_COOKIE, isUsable } from './auth';
import { pageOf } from './club';
import { connect } from './db';
import type { PageSlug } from './models';

/* For the pages of the website and the Admin Panel. Routes of the API use http.ts. */

/** Every page that reads from the database starts with this. It is then made for each visit, so `npm run build` needs no database. */
export async function openDatabase() {
  await connection();
  await connect();
}

/** A text that is edited in the Admin Panel. The title and the page both ask for it, and it is read once. */
export const textPage = cache(async (slug: PageSlug) => {
  await openDatabase();
  return (await pageOf(slug)) ?? notFound();
});

/** The user of the Admin Panel whose browser asks for a page, or null. */
export async function adminWhoIsHere() {
  const secret = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!secret) return null;
  await connect();
  const account = await accountOf(secret);
  return account?.role === 'admin' && isUsable(account) ? account : null;
}
