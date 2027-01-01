import { admin, created } from '@/server/http';
import { ANY_CASE, StaffRole, User } from '@/server/models';
import { checkStaff, showStaff } from '@/server/team';
import { staffView } from '@/server/views';

export const GET = admin('full', async () => {
  const [users, roles] = await Promise.all([User.find({ role: 'admin' }).sort({ is_active: -1, first_name: 1, _id: 1 }).collation(ANY_CASE).lean(), StaffRole.find().lean()]);
  return { data: users.map((user) => staffView(user, roles.find((role) => role._id === user.staff_role_id))) };
});

export const POST = admin('full', async ({ body }) => {
  const user = await User.create({ ...(await checkStaff(body)), role: 'admin', email_verified_at: new Date() });
  return created(await showStaff(user._id));
});
