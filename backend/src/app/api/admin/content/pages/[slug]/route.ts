import { z } from 'zod';
import { pageOf } from '@/server/club';
import { notFound } from '@/server/errors';
import { admin } from '@/server/http';
import { Page } from '@/server/models';
import { check, text } from '@/server/rules';

export const PUT = admin('content', async ({ params: { slug }, body }) => {
  const page = await pageOf(slug);
  if (!page) throw notFound();
  const data = check(z.object({ title: text('title', 120), body: text('text', 60_000) }), body);
  const { title, body: words, updated_at } = await Page.findByIdAndUpdate(page._id, data, { returnDocument: 'after' }).orFail().lean();
  return { data: { slug, title, body: words, updated_at } };
});
