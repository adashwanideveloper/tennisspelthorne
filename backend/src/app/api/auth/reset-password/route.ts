import { z } from 'zod';
import { hashPassword } from '@/server/crypto';
import { Refused } from '@/server/errors';
import { open } from '@/server/http';
import { logInToApp, userWithCode } from '@/server/login';
import { Token } from '@/server/models';
import { check, email, newPassword, sixDigits } from '@/server/rules';

/** A new password with the code from the email. All other phones are logged out. */
export const POST = open(
  async ({ body }) => {
    const data = check(z.object({ email, code: sixDigits(), password: newPassword() }), body);
    const user = await userWithCode(data.email, data.code, 'reset_password');
    if (!user) throw new Refused({ code: 'That code is not right or has expired. Check the latest email or ask for a new code.' });

    await Token.deleteMany({ user_id: user._id, player_id: null });
    return logInToApp(user, { password: await hashPassword(data.password), email_verified_at: user.email_verified_at ?? new Date() });
  },
  { limit: 'login' },
);
