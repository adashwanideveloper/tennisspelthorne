import { checkPlayer } from '@/server/accounts';
import { admin } from '@/server/http';
import { Player } from '@/server/models';
import { adminPlayer, check } from '@/server/rules';
import { playerOf, showPlayer } from '@/server/staff';

export const GET = admin('people', async ({ id }) => showPlayer(await playerOf(id)));

export const PUT = admin('people', async ({ id, body }) => {
  const player = await playerOf(id);
  const data = check(adminPlayer, body);
  await checkPlayer(data, player.parent_id, player);
  return showPlayer(await Player.findByIdAndUpdate(id, data, { returnDocument: 'after' }).orFail().lean());
});
