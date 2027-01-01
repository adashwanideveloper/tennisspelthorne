import { addPerson } from '@/server/accounts';
import { admin, created } from '@/server/http';
import { User } from '@/server/models';
import { check } from '@/server/rules';
import { oneOf, onePage, searchFor } from '@/server/search';
import { coachRules } from '@/server/staff';
import { coachView } from '@/server/views';

export const GET = admin('coaches', async ({ query }) => {
  const status = oneOf(query, 'status', ['active', 'inactive']);
  const search = await searchFor<User>(query.get('search'), (word) => [{ code: word }, { first_name: word }, { last_name: word }, { email: word }, { mobile: word }, { qualification: word }]);
  return onePage(User, { role: 'coach', ...(status && { is_active: status === 'active' }), ...search }, { _id: 1 }, query, (coaches) => coaches.map(coachView));
});

export const POST = admin('coaches', async ({ body }) => {
  const { send_invite, ...data } = check(coachRules, body);
  return created({ data: coachView(await addPerson('coach', data, !!send_invite)) });
});
