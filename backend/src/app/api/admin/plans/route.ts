import { addPlan, planRules } from '@/server/plans';
import { admin, created } from '@/server/http';
import { Plan } from '@/server/models';
import { check } from '@/server/rules';
import { planView } from '@/server/views';

export const GET = admin('plans', async () => ({ data: (await Plan.find().sort({ is_active: -1, position: 1, price_pence: 1 }).lean()).map(planView) }));

export const POST = admin('plans', async ({ body }) => created({ data: planView(await addPlan(check(planRules, body))) }));
