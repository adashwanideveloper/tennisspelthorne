import { admin } from '@/server/http';
import { savePlan } from '@/server/plans';
import { check, isActive } from '@/server/rules';

/** A plan that is switched off is no longer on the website and in the app. */
export const PATCH = admin('plans', ({ id, body }) => savePlan(id, check(isActive, body)));
