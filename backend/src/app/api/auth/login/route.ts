import { z } from 'zod';
import { sendCode } from '@/server/codes';
import { passwordFits } from '@/server/crypto';
import { ApiError, Refused } from '@/server/errors';
import { open } from '@/server/http';
import { findLogin, logInToApp, refuseSwitchedOff } from '@/server/login';
import { check, text } from '@/server/rules';

const rules = z.object({ login: text('email or Player ID', 255), password: text('password', 200) });

/** `login` is an email address for parents and coaches, and a Player ID for children. */
export const POST = open(
  async ({ body }) => {
    const data = check(rules, body);
    const found = await findLogin(data.login);
    if (!(await passwordFits(data.password, (found?.player ?? found?.user)?.password)) || !found) {
      throw new Refused({ login: 'These details do not match an account. Check them and try again.' });
    }
    refuseSwitchedOff(found);

    const { user, player } = found;
    if (!player && user.role === 'parent' && !user.email_verified_at) {
      await sendCode('register', user);
      throw new ApiError('email_not_verified', 'Please verify your email address first. We have sent you a code.', 403);
    }
    return logInToApp(user, {}, player);
  },
  { limit: 'login' },
);
