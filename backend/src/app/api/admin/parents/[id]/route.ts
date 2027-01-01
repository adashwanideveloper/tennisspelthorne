import { deleteFamily, refuseTaken } from '@/server/accounts';
import { admin } from '@/server/http';
import { User } from '@/server/models';
import { check } from '@/server/rules';
import { parentRules, personOf, showParent } from '@/server/staff';

export const GET = admin('people', async ({ id }) => showParent(await personOf('parent', id)));

export const PUT = admin('people', async ({ id, body }) => {
  const parent = await personOf('parent', id);
  const data = check(parentRules, body);
  await refuseTaken(data, id);
  // A different address has to be verified again with the next login.
  const verified = data.email === parent.email ? {} : { email_verified_at: null };
  return showParent(await User.findByIdAndUpdate(id, { ...data, ...verified }, { returnDocument: 'after' }).orFail().lean());
});

/** For a family that asks the club to delete everything. */
export const DELETE = admin('full', async ({ id }) => {
  await deleteFamily(await personOf('parent', id));
  return { message: 'Deleted.' };
});
