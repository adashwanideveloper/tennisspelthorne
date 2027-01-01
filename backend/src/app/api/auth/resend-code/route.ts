import { z } from 'zod';
import { sendCode, WAIT_SECONDS } from '@/server/codes';
import { open } from '@/server/http';
import { User } from '@/server/models';
import { check, email } from '@/server/rules';

/** Another code for a sign-up that is not finished. */
export const POST = open(
  async ({ body }) => {
    const data = check(z.object({ email }), body);
    const user = await User.findOne({ email: data.email, role: 'parent', email_verified_at: null }).lean();
    return { data: { resend_in: user ? await sendCode('register', user) : WAIT_SECONDS } };
  },
  { limit: 'codes' },
);
