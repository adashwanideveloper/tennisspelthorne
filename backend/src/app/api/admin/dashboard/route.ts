import type { Model, QueryFilter } from 'mongoose';
import { ageOn, startOfDay, today } from '@/shared/format';
import type { Section } from '@/shared/sections';
import type { Dashboard } from '@/shared/types';
import { may } from '@/server/auth';
import { admin } from '@/server/http';
import { Order, Plan, Player, SessionRequest, User } from '@/server/models';
import { adminPlayerViews } from '@/server/views';

const AGES: [label: string, from: number, to: number][] = [['Under 7', 0, 6], ['7 to 9', 7, 9], ['10 to 12', 10, 12], ['13 to 17', 13, 17], ['18 and over', 18, 200]];

/** The numbers of the club today. Every part needs its own section, so null means: not for this role. */
export const GET = admin('everybody', async ({ account }) => {
  const only = <T>(section: Section, facts: () => Promise<T>) => (may(account, section) ? facts() : null);
  const [people, coaches, plans, new_requests, orders_to_pay] = await Promise.all([
    only('people', peopleNumbers),
    only('coaches', () => onAndOff(User, { role: 'coach' })),
    only('plans', () => onAndOff(Plan, {})),
    only('requests', () => SessionRequest.countDocuments({ status: 'new' })),
    only('orders', () => Order.countDocuments({ status: 'requested' })),
  ]);
  const data: Dashboard = { people, coaches, plans, new_requests, orders_to_pay };
  return { data };
});

async function peopleNumbers() {
  const now = today();
  const thisMonth = { created_at: { $gte: startOfDay(`${now.slice(0, 7)}-01`) } };
  const [parents, newParents, players, newPlayers, newest] = await Promise.all([
    User.countDocuments({ role: 'parent', is_active: true }),
    User.countDocuments({ role: 'parent', ...thisMonth }),
    Player.find({ is_active: true }, 'date_of_birth').lean(),
    Player.countDocuments(thisMonth),
    Player.find().sort({ created_at: -1, _id: -1 }).limit(6).lean(),
  ]);
  const ages = players.map((player) => ageOn(now, player.date_of_birth));
  return {
    parents: { active: parents, new_this_month: newParents },
    players: { active: players.length, new_this_month: newPlayers },
    age_groups: AGES.map(([label, from, to]) => ({ label, count: ages.filter((age) => age >= from && age <= to).length })),
    newest: await adminPlayerViews(newest),
  };
}

async function onAndOff<T>(model: Model<T>, filter: QueryFilter<T>) {
  const [active, inactive] = await Promise.all([model.countDocuments({ ...filter, is_active: true }), model.countDocuments({ ...filter, is_active: false })]);
  return { active, inactive };
}
