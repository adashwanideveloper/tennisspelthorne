import { cookies } from 'next/headers';
import { accountOf, ADMIN_COOKIE, isUsable } from './auth';
import { connect } from './db';

/** The user of the Admin Panel whose browser asks for a page, or null. */
export async function adminWhoIsHere() {
  const secret = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!secret) return null;
  await connect();
  const account = await accountOf(secret);
  return account?.role === 'admin' && isUsable(account) ? account : null;
}
