import { ApiError } from '@/server/errors';
import { admin } from '@/server/http';
import { StaffRole, User } from '@/server/models';
import { checkRole, roleOf } from '@/server/team';
import { roleView } from '@/server/views';

/** Takes effect at once, also for people who are logged in. */
export const PUT = admin('full', async ({ id, body }) => {
  await roleOf(id);
  const role = await StaffRole.findByIdAndUpdate(id, await checkRole(body, id), { returnDocument: 'after' }).orFail().lean();
  return { data: roleView(role, await User.countDocuments({ staff_role_id: id })) };
});

export const DELETE = admin('full', async ({ id }) => {
  await roleOf(id);
  if (await User.exists({ staff_role_id: id })) throw new ApiError('in_use', 'Somebody still has this role. Give them another role first.');
  await StaffRole.deleteOne({ _id: id });
  return { message: 'Role deleted.' };
});
