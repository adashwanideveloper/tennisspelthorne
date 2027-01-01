import { ApiError, Refused } from '@/server/errors';
import { admin } from '@/server/http';
import { Token, User } from '@/server/models';
import { checkStaff, colleagueOf, showStaff, staffOf } from '@/server/team';

export const PUT = admin('full', async ({ account, id, body }) => {
  const user = await staffOf(id);
  const data = await checkStaff(body, user);
  if (id === account.user._id) {
    if (data.staff_role_id !== user.staff_role_id) throw new ApiError('yourself', 'You cannot change your own role. Ask another Admin.');
    if (data.password) throw new Refused({ password: 'Use "Change password" for your own login.' });
  }
  await User.updateOne({ _id: id }, data);
  if (data.password) await Token.deleteMany({ user_id: id });
  return showStaff(id);
});

export const DELETE = admin('full', async ({ account, id }) => {
  await colleagueOf(account, id);
  await Token.deleteMany({ user_id: id });
  await User.deleteOne({ _id: id });
  return { message: 'User deleted.' };
});
