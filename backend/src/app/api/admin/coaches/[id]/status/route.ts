import { setActive } from '@/server/accounts';
import { admin } from '@/server/http';
import { check, isActive } from '@/server/rules';
import { personOf } from '@/server/staff';
import { coachView } from '@/server/views';

export const PATCH = admin('coaches', async ({ id, body }) => {
  const { is_active } = check(isActive, body);
  await setActive(await personOf('coach', id), is_active);
  return { data: coachView(await personOf('coach', id)) };
});
