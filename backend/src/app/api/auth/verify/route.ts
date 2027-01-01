import { z } from 'zod';
import { redeemCode } from '@/server/codes';
import { Refused } from '@/server/errors';
import { open } from '@/server/http';
import { logInToApp } from '@/server/login';
import { User } from '@/server/models';
import { check, email, sixDigits } from '@/server/rules';

/** The code from the email finishes the sign-up, and the parent is logged in. */
export const POST = open(
  async ({ body }) => {
    const data = check(z.object({ email, code: sixDigits() }), body);
    const user = await User.findOne({ email: data.email, role: 'parent' }).lean();
    if (!user || !(await redeemCode('register', data.email, data.code))) {
      throw new Refused({ code: 'That code is not right or has expired. Check the latest email or ask for a new code.' });
    }
    return logInToApp(user, { email_verified_at: new Date() });
  },
  { limit: 'login' },
);
