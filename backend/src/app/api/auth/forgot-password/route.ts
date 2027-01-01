import { z } from 'zod';
import { open } from '@/server/http';
import { sendCodeTo } from '@/server/login';
import { check, email } from '@/server/rules';

export const POST = open(
  async ({ body }) => {
    const data = check(z.object({ email }), body);
    // The same answer with and without an account, so nobody can find out who has one.
    return { message: 'If this email has an account, we have sent a code to it.', data: { resend_in: await sendCodeTo(data.email, 'reset_password') } };
  },
  { limit: 'codes' },
);
