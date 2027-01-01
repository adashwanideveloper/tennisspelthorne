import { setActive } from '@/server/accounts';
import { admin } from '@/server/http';
import { check, isActive } from '@/server/rules';
import { personOf, showParent } from '@/server/staff';

export const PATCH = admin('people', async ({ id, body }) => {
  const { is_active } = check(isActive, body);
  await setActive(await personOf('parent', id), is_active);
  return showParent(await personOf('parent', id));
});
