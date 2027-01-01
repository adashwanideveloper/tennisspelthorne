import { admin } from '@/server/http';
import { planRules, refuseSameName, savePlan } from '@/server/plans';
import { check } from '@/server/rules';

export const PUT = admin('plans', async ({ id, body }) => {
  const data = check(planRules, body);
  await refuseSameName(data.name, id);
  return savePlan(id, data);
});
