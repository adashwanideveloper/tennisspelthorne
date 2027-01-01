import { REQUEST_STATUSES } from '@/shared/types';
import { admin } from '@/server/http';
import { SessionRequest } from '@/server/models';
import { oneOf, onePage, searchFor } from '@/server/search';
import { requestView } from '@/server/views';

/** Who asked for a free session on the website, the newest first. */
export const GET = admin('requests', async ({ query }) => {
  const status = oneOf(query, 'status', REQUEST_STATUSES);
  const search = await searchFor<SessionRequest>(query.get('search'), (word) => [{ code: word }, { first_name: word }, { last_name: word }, { email: word }, { phone: word }, { programme: word }]);
  return onePage(SessionRequest, { ...(status && { status }), ...search }, { _id: -1 }, query, (entries) => entries.map(requestView));
});
