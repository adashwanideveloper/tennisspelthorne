import { z } from 'zod';
import { open } from '@/server/http';
import { sendCodeTo } from '@/server/login';
import { check, text } from '@/server/rules';

/** A code instead of a password. */
export const POST = open(
  async ({ body }) => {
    const { login } = check(z.object({ login: text('email or mobile', 255) }), body);
    // The same answer with and without an account, so nobody can find out who has one.
    return { data: { resend_in: await sendCodeTo(login, 'login'), message: 'If there is an account, we have sent a code to its email address.' } };
  },
  { limit: 'codes' },
);
