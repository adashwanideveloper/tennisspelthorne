import { setPlayerActive } from '@/server/accounts';
import { admin } from '@/server/http';
import { check, isActive } from '@/server/rules';
import { playerOf, showPlayer } from '@/server/staff';

export const PATCH = admin('people', async ({ id, body }) => {
  const { is_active } = check(isActive, body);
  await setPlayerActive(await playerOf(id), is_active);
  return showPlayer(await playerOf(id));
});
