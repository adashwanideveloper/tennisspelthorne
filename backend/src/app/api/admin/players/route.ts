import { z } from 'zod';
import { today, yearsBefore } from '@/shared/format';
import { addPlayer, checkPlayer } from '@/server/accounts';
import { Refused } from '@/server/errors';
import { admin, created } from '@/server/http';
import { Player, User } from '@/server/models';
import { adminPlayer, check, number } from '@/server/rules';
import { oneOf, onePage, searchFor, wholeNumber } from '@/server/search';
import { adminPlayerView, adminPlayerViews } from '@/server/views';

export const GET = admin('people', async ({ query }) => {
  const status = oneOf(query, 'status', ['active', 'inactive']);
  const location = wholeNumber(query, 'location_id', 1, 1_000_000);
  const sport = wholeNumber(query, 'sport_id', 1, 1_000_000);
  const from = wholeNumber(query, 'age_min', 0, 120);
  const to = wholeNumber(query, 'age_max', 0, 120);
  const search = await searchFor<Player>(query.get('search'), async (word) => [
    { code: word },
    { first_name: word },
    { last_name: word },
    { parent_id: { $in: await User.distinct('_id', { role: 'parent', $or: [{ first_name: word }, { last_name: word }] }) } },
  ]);
  // Somebody is 7 from the 7th birthday until the day before the 8th.
  const born = { ...(from !== undefined && { $lte: yearsBefore(today(), from) }), ...(to !== undefined && { $gt: yearsBefore(today(), to + 1) }) };
  const filter = {
    ...(status && { is_active: status === 'active' }),
    ...(location && { location_id: location }),
    ...(sport && { sport_id: sport }),
    ...(Object.keys(born).length > 0 && { date_of_birth: born }),
    ...search,
  };
  return onePage(Player, filter, { created_at: -1, _id: -1 }, query, adminPlayerViews);
});

export const POST = admin('people', async ({ body }) => {
  const { parent_id } = check(z.object({ parent_id: number('parent', 1, Number.MAX_SAFE_INTEGER) }), body);
  if (!(await User.exists({ _id: parent_id, role: 'parent' }))) throw new Refused({ parent_id: 'Please choose a parent.' });
  const data = check(adminPlayer, body);
  await checkPlayer(data, parent_id);
  return created({ data: await adminPlayerView(await addPlayer(data, parent_id)) });
});
