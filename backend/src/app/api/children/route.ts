import { addPlayer, checkPlayer } from '@/server/accounts';
import { app, created } from '@/server/http';
import { Player } from '@/server/models';
import { check, player } from '@/server/rules';
import { playerView, playerViews } from '@/server/views';

/** The children of the parent who is logged in. */
export const GET = app(['parent'], async ({ account: { user } }) => ({ data: await playerViews(await Player.find({ parent_id: user._id }).sort({ _id: 1 }).lean()) }));

export const POST = app(['parent'], async ({ account: { user }, body }) => {
  const data = check(player, body);
  await checkPlayer(data, user._id);
  return created({ data: await playerView(await addPlayer(data, user._id)) });
});
