import { SECTIONS, type Section } from '@/shared/sections';
import type { Part, Role } from '@/shared/types';
import { admin, created } from '@/server/http';
import { ANY_CASE, StaffRole, User } from '@/server/models';
import { countBy } from '@/server/search';
import { checkRole } from '@/server/team';
import { roleView } from '@/server/views';

/** The roles, and the sections a role can include. */
export const GET = admin('full', async () => {
  const [roles, users] = await Promise.all([StaffRole.find().sort({ is_full: -1, name: 1 }).collation(ANY_CASE).lean(), countBy(User, 'staff_role_id', { role: 'admin' })]);
  const data: { roles: Role[]; sections: Part[] } = {
    roles: roles.map((role) => roleView(role, users(role._id))),
    sections: Object.entries(SECTIONS).map(([key, facts]) => ({ key: key as Section, ...facts })),
  };
  return { data };
});

export const POST = admin('full', async ({ body }) => created({ data: roleView((await StaffRole.create(await checkRole(body))).toObject(), 0) }));
