import { checkPlayer } from '@/server/accounts';
import { childOf, saveChild } from '@/server/children';
import { app } from '@/server/http';
import { check, player } from '@/server/rules';
import { playerView } from '@/server/views';

export const GET = app(['parent'], async ({ account, id }) => ({ data: await playerView(await childOf(account, id)) }));

export const PUT = app(['parent'], async ({ account, id, body }) => {
  const child = await childOf(account, id);
  const data = check(player, body);
  await checkPlayer(data, account.user._id, child);
  return saveChild(child, data);
});
