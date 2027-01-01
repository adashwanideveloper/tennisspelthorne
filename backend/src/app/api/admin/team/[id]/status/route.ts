import { setActive } from '@/server/accounts';
import { admin } from '@/server/http';
import { check, isActive } from '@/server/rules';
import { colleagueOf, showStaff } from '@/server/team';

export const PATCH = admin('full', async ({ account, id, body }) => {
  const { is_active } = check(isActive, body);
  await setActive(await colleagueOf(account, id), is_active);
  return showStaff(id);
});
