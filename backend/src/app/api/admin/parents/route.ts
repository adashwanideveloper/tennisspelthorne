import { z } from 'zod';
import { addPerson } from '@/server/accounts';
import { admin, created } from '@/server/http';
import { Player, User } from '@/server/models';
import { check } from '@/server/rules';
import { countBy, oneOf, onePage, searchFor } from '@/server/search';
import { parentRules, showParent } from '@/server/staff';
import { parentView } from '@/server/views';

const STATUSES = { active: { is_active: true, email_verified_at: { $ne: null } }, inactive: { is_active: false }, unverified: { is_active: true, email_verified_at: null } };

export const GET = admin('people', async ({ query }) => {
  const status = oneOf(query, 'status', ['active', 'inactive', 'unverified']);
  const search = await searchFor<User>(query.get('search'), async (word) => [
    { code: word },
    { first_name: word },
    { last_name: word },
    { email: word },
    { mobile: word },
    { _id: { $in: await Player.distinct('parent_id', { first_name: word }) } },
  ]);
  return onePage(User, { role: 'parent', ...(status && STATUSES[status]), ...search }, { created_at: -1, _id: -1 }, query, async (parents) => {
    const players = await countBy(Player, 'parent_id', { parent_id: { $in: parents.map(({ _id }) => _id) } });
    return parents.map((parent) => parentView(parent, players(parent._id)));
  });
});

/** The parent logs in with a code from an email. With `send_invite` they get an email that explains it. */
export const POST = admin('people', async ({ body }) => {
  const { send_invite, ...data } = check(parentRules.extend({ send_invite: z.boolean().nullish() }), body);
  return created(await showParent(await addPerson('parent', data, !!send_invite)));
});
