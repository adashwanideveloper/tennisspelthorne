import { deleteFamily } from '@/server/accounts';
import { passwordFits } from '@/server/crypto';
import { Refused } from '@/server/errors';
import { app } from '@/server/http';

/** Apple and Google ask for this in every app where people can make an account. */
export const POST = app(
  ['parent'],
  async ({ account: { user }, body }) => {
    // Parents who log in with a code have no password.
    if (user.password && !(await passwordFits(String(body.password ?? ''), user.password))) throw new Refused({ password: 'This password is not right.' });
    await deleteFamily(user);
    return { data: null, message: 'Your account is deleted.' };
  },
  { limit: 'login', beforeTerms: true },
);
