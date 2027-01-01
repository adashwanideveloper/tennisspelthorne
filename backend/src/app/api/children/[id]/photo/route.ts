import { childOf, showChild } from '@/server/children';
import { app } from '@/server/http';
import { removePhoto, savePhoto } from '@/server/photos';

export const POST = app(['parent'], async ({ account, id, body }) => {
  const child = await childOf(account, id);
  await savePhoto(child, body.photo);
  return showChild(child);
});

export const DELETE = app(['parent'], async ({ account, id }) => {
  const child = await childOf(account, id);
  await removePhoto(child);
  return showChild(child);
});
