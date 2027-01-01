import { open } from '@/server/http';
import { notFound } from '@/server/errors';
import { openPhoto } from '@/server/photos';

/** The photo of a player. Only with a signed link, which is part of the player's data. */
export const GET = open(async ({ id, query }) => {
  const picture = await openPhoto(id, query);
  if (!picture) throw notFound();
  return new Response(new Uint8Array(picture), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=3600' } });
});
