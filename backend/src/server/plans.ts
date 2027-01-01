import { z } from 'zod';
import { BILLING_TYPES, VALIDITY_UNITS } from '@/shared/types';
import { notFound, Refused } from './errors';
import { ANY_CASE, Plan } from './models';
import { number, optional, text } from './rules';
import { planView } from './views';

const lines = (value: string | null | undefined) => (value ?? '').split('\n').map((line) => line.trim()).filter(Boolean);

export const planRules = z.object({
  name: text('name', 120),
  description: optional(text('description', 1000)),
  /** One on each line. */
  features: optional(text('list', 2000)).transform(lines),
  price_pence: number('price', 0, 10_000_000),
  billing_type: z.enum(BILLING_TYPES, 'Please choose how it is paid.'),
  validity_count: number('validity', 1, 366),
  validity_unit: z.enum(VALIDITY_UNITS, 'Please choose a unit.'),
  session_limit: optional(number('session limit', 1, 1000)),
});

export async function refuseSameName(name: string, except?: number) {
  if (await Plan.exists({ name, _id: { $ne: except } }).collation(ANY_CASE)) throw new Refused({ name: 'There is already a plan with this name.' });
}

/** The last one on the list, with an address on the website made from its name. */
export async function addPlan(data: z.output<typeof planRules>) {
  await refuseSameName(data.name);
  const base = data.name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plan';
  const taken = await Plan.distinct('slug', { slug: new RegExp(`^${base}(-\\d+)?$`) });
  let slug = base;
  for (let next = 2; taken.includes(slug); next++) slug = `${base}-${next}`;

  const last = await Plan.findOne({}, 'position').sort({ position: -1 }).lean();
  return (await Plan.create({ ...data, slug, position: (last?.position ?? 0) + 1 })).toObject();
}

export async function savePlan(id: number, changes: Partial<Plan>) {
  const plan = await Plan.findByIdAndUpdate(id, changes, { returnDocument: 'after' }).lean();
  if (!plan) throw notFound();
  return { data: planView(plan) };
}
