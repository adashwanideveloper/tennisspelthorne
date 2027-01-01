import { admin } from '@/server/http';
import { savePhoto } from '@/server/photos';
import { playerOf, showPlayer } from '@/server/staff';

export const POST = admin('people', async ({ id, body }) => {
  await savePhoto(await playerOf(id), body.photo);
  return showPlayer(await playerOf(id));
});
