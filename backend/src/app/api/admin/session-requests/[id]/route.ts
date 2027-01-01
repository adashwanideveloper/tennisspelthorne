import { z } from 'zod';
import { REQUEST_STATUSES } from '@/shared/types';
import { notFound } from '@/server/errors';
import { admin } from '@/server/http';
import { SessionRequest } from '@/server/models';
import { check, optional, text } from '@/server/rules';
import { requestView } from '@/server/views';

const rules = z.object({ status: z.enum(REQUEST_STATUSES, 'Please choose a status.'), notes: optional(text('notes', 2000)) });

export const PUT = admin('requests', async ({ id, body }) => {
  const entry = await SessionRequest.findByIdAndUpdate(id, check(rules, body), { returnDocument: 'after' }).lean();
  if (!entry) throw notFound();
  return { data: requestView(entry) };
});
