import { invite, refuseTaken } from '@/server/accounts';
import { admin } from '@/server/http';
import { User } from '@/server/models';
import { check } from '@/server/rules';
import { coachRules, personOf } from '@/server/staff';
import { coachView } from '@/server/views';

export const PUT = admin('coaches', async ({ id, body }) => {
  await personOf('coach', id);
  const { send_invite, ...data } = check(coachRules, body);
  await refuseTaken(data, id);
  const coach = await User.findByIdAndUpdate(id, data, { returnDocument: 'after' }).orFail().lean();
  if (send_invite) await invite(coach);
  return { data: coachView(coach) };
});
