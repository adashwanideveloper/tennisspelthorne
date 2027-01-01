import { z } from 'zod';
import { Refused } from '@/server/errors';
import { open } from '@/server/http';
import { logInToApp, userWithCode } from '@/server/login';
import { check, sixDigits, text } from '@/server/rules';

export const POST = open(
  async ({ body }) => {
    const { login, code } = check(z.object({ login: text('email or mobile', 255), code: sixDigits() }), body);
    const user = await userWithCode(login, code, 'login');
    if (!user) throw new Refused({ code: 'That code is not right or has expired. Check the latest message or ask for a new code.' });
    return logInToApp(user, { email_verified_at: user.email_verified_at ?? new Date() });
  },
  { limit: 'login' },
);
