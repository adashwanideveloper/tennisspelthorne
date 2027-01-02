import { ORDER_STATUSES, type OrderStatus } from '@/shared/types';
import { admin } from '@/server/http';
import { Order } from '@/server/models';
import { oneOf, onePage, searchFor } from '@/server/search';
import { orderView } from '@/server/views';

/** Memberships from the form on the website, the newest first. */
export const GET = admin('orders', async ({ query }) => {
  const status = oneOf(query, 'status', Object.keys(ORDER_STATUSES) as OrderStatus[]);
  const search = await searchFor<Order>(query.get('search'), (word) => [{ code: word }, { plan_name: word }, { first_name: word }, { last_name: word }, { guardian_name: word }, { email: word }, { phone: word }]);
  return onePage(Order, { ...(status && { status }), ...search }, { _id: -1 }, query, (orders) => orders.map(orderView));
});
