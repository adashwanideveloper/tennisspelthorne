import { z } from 'zod';
import { contact, saveSettings } from '@/server/club';
import { admin } from '@/server/http';
import { check, email, optional, phone, text } from '@/server/rules';

const rules = z.object({ email: optional(email), phone: optional(phone('phone number')), address: optional(text('address', 500)) });

export const PUT = admin('content', async ({ body }) => {
  await saveSettings('contact_', check(rules, body));
  return { data: await contact() };
});
