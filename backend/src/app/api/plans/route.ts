import { money, period } from '@/shared/format';
import { plansOnSale } from '@/server/club';
import { open } from '@/server/http';

/** The membership plans in the app. `path` is the page of the plan on the website. */
export const GET = open(async () => ({
  data: (await plansOnSale()).map((plan) => ({
    id: plan._id,
    name: plan.name,
    price: money(plan.price_pence),
    period: period[plan.billing_type],
    features: plan.features,
    path: `/membership/${plan.slug}`,
  })),
}));
