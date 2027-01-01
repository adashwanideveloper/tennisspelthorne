import { z } from 'zod';
import { registerParent } from '@/server/accounts';
import { sendCode } from '@/server/codes';
import { created, open } from '@/server/http';
import { check, newPassword, person } from '@/server/rules';

const rules = z.object({ ...person, password: newPassword(), accept_terms: z.literal(true, 'Please accept the terms and privacy policy.') });

/** A parent signs up. The account works after the code from the email is entered. */
export const POST = open(
  async ({ body }) => {
    const { accept_terms, ...data } = check(rules, body);
    const user = await registerParent(data);
    return created({ data: { email: user.email, resend_in: await sendCode('register', user) } });
  },
  { limit: 'codes' },
);
