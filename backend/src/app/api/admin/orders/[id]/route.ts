import { z } from 'zod';
import { ORDER_STATUSES, type OrderStatus } from '@/shared/types';
import { notFound } from '@/server/errors';
import { admin } from '@/server/http';
import { Order } from '@/server/models';
import { check } from '@/server/rules';
import { orderDetail } from '@/server/views';

export const GET = admin('orders', async ({ id }) => {
  const order = await Order.findById(id).lean();
  if (!order) throw notFound();
  return { data: orderDetail(order) };
});

const rules = z.object({ status: z.enum(Object.keys(ORDER_STATUSES) as OrderStatus[], 'Please choose a status.') });

export const PUT = admin('orders', async ({ id, body }) => {
  const { status } = check(rules, body);
  const order = await Order.findById(id);
  if (!order) throw notFound();
  order.set({ status, paid_at: status === 'active' ? (order.paid_at ?? new Date()) : null });
  return { data: orderDetail((await order.save()).toObject()) };
});
