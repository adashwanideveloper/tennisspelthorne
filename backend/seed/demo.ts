import { today, yearsBefore } from '@/shared/format';
import type { RoleAccess } from '@/shared/sections';
import type { Gender, OrderStatus, RequestStatus } from '@/shared/types';
import { termsVersion } from '@/server/accounts';
import { hashPassword } from '@/server/crypto';
import { Location, Order, Plan, Player, SessionRequest, Sport, StaffRole, User } from '@/server/models';
import { fullRole } from './club';

/**
 * Made-up people for developing and for showing the project. They are never added on the live server.
 * Who is missing is added, and who is already there stays as he or she is.
 */

type Child = [name: string, ageInMonths: number, gender: Gender, location: number, experience: string | null];

const FAMILIES: [first: string, last: string, daysAgo: number, town: string, postcode: string, children: Child[]][] = [
  ['Alex', 'Morgan', 1, 'Staines-upon-Thames', 'TW18 0AA', [['Mia', 103, 'female', 0, 'School club for one year'], ['Leo', 139, 'male', 0, 'Plays with family at weekends']]],
  ['Jordan', 'Bennett', 3, 'Ashford', 'TW15 0AA', [['Ava', 88, 'female', 1, null], ['Noah', 112, 'male', 1, 'Summer camp']]],
  ['Robin', 'Carter', 5, 'Shepperton', 'TW17 0AA', [['Isla', 163, 'female', 2, 'Club player for three years']]],
  ['Casey', 'Doyle', 8, 'Sunbury-on-Thames', 'TW16 0AA', [['Finn', 122, 'male', 0, null], ['Ruby', 77, 'female', 0, null]]],
  ['Sam', 'Okafor', 11, 'Staines-upon-Thames', 'TW18 0AB', [['Zara', 97, 'female', 0, 'Some badminton'], ['Kofi', 70, 'male', 0, null]]],
  ['Priya', 'Shah', 15, 'Ashford', 'TW15 0AB', [['Anaya', 131, 'female', 1, 'School team'], ['Rohan', 95, 'male', 1, null]]],
  ['Taylor', 'Evans', 19, 'Stanwell', 'TW19 0AA', [['Harry', 109, 'male', 2, null]]],
  ['Morgan', 'Price', 24, 'Shepperton', 'TW17 0AB', [['Ella', 148, 'female', 2, 'Two years of group lessons'], ['Jack', 126, 'male', 2, null], ['Poppy', 74, 'female', 2, null]]],
  ['Jamie', 'Walsh', 31, 'Sunbury-on-Thames', 'TW16 0AB', [['Oscar', 171, 'male', 0, 'County trials']]],
  ['Lena', 'Kowalski', 38, 'Ashford', 'TW15 0AC', [['Hanna', 100, 'female', 1, null], ['Jan', 82, 'male', 1, null]]],
  ['Chris', 'Nguyen', 46, 'Staines-upon-Thames', 'TW18 0AC', [['Lily', 117, 'female', 0, 'Mini tennis']]],
  ['Dana', 'Hughes', 55, 'Stanwell', 'TW19 0AB', [['Dana', 446, 'female', 2, 'Returning after ten years'], ['Theo', 90, 'male', 2, null]]],
];

/** Two roles for the Admin Panel, each with one user. */
const TEAM: [role: string, access: RoleAccess, first: string, last: string][] = [
  ['Front desk', { people: 'change', coaches: 'see', orders: 'change', requests: 'change' }, 'Nina', 'Hart'],
  ['Website editor', { requests: 'see', content: 'change' }, 'Tom', 'Blake'],
];

const COACHES = [
  ['Rachel', 'Stone', 'Level 4 senior club coach', 'Leads the junior programme and the beginner sessions.'],
  ['Marcus', 'Bell', 'Level 3 coach', 'Works with players aged 10 and over.'],
  ['Yuki', 'Tanaka', 'Level 2 coach', 'Mini tennis and first-time players.'],
  ['Owen', 'Fraser', 'Level 2 coach', 'Weekend groups and holiday camps.'],
];

const REQUESTS: [first: string, last: string, programme: string, experience: string, days: string, message: string | null, status: RequestStatus, daysAgo: number][] = [
  ['Imani', 'Cole', 'Junior tennis', 'None', 'Saturdays', 'For my son, he is 8.', 'booked', 9],
  ['Theo', 'Marsh', 'Pickleball', 'None', 'Fridays', null, 'contacted', 4],
  ['Erin', 'Lane', 'Adult tennis', 'Some', 'Mondays, Wednesdays', 'I played at school and would like to start again.', 'new', 1],
];

/** Memberships from the form on the website. */
const ORDERS: [first: string, last: string, guardian: string | null, age: number, gender: Gender, plan: string, medical: string, status: OrderStatus, daysAgo: number][] = [
  ['Maya', 'Lindqvist', null, 34, 'female', 'pickleball-plan', 'None', 'active', 6],
  ['Eli', 'Barnes', 'Karen Barnes', 9, 'male', 'junior-tots-plan', 'Asthma, carries an inhaler.', 'requested', 2],
];

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const emailOf = (first: string, last: string) => `${first}.${last}@example.com`.toLowerCase();
/** Mobile numbers that Ofcom keeps free for films and demos: 07700 900000 to 900999. */
const mobile = (number: number) => `+447700900${String(number).padStart(3, '0')}`;

export async function seedDemo() {
  const { DEMO_PASSWORD = 'password', DEMO_ADMIN_EMAIL = 'dev.ashwanitiwari@gmail.com', DEMO_ADMIN_PASSWORD = '123456789' } = process.env;
  const password = await hashPassword(DEMO_PASSWORD);
  const now = new Date();
  const people = new Map((await User.find({}, 'email').lean()).map(({ _id, email }) => [email, _id]));
  const missing = (email: string) => !people.has(email);

  if (missing(DEMO_ADMIN_EMAIL.toLowerCase())) {
    await User.create({ role: 'admin', staff_role_id: (await fullRole())._id, first_name: 'Demo', last_name: 'Admin', email: DEMO_ADMIN_EMAIL.toLowerCase(), password: await hashPassword(DEMO_ADMIN_PASSWORD), email_verified_at: now });
  }

  for (const [name, access, first_name, last_name] of TEAM) {
    const role = (await StaffRole.findOne({ name }).lean()) ?? (await StaffRole.create({ name, access }));
    const email = emailOf(first_name, last_name);
    if (missing(email)) await User.create({ role: 'admin', staff_role_id: role._id, first_name, last_name, email, password, email_verified_at: now });
  }

  for (const [index, [first_name, last_name, qualification, bio]] of COACHES.entries()) {
    const email = emailOf(first_name, last_name);
    if (missing(email)) await User.create({ role: 'coach', first_name, last_name, email, mobile: mobile(800 + index), qualification, bio, password, email_verified_at: now });
  }

  const [sports, locations, terms_version, players] = await Promise.all([Sport.find().sort({ _id: 1 }).lean(), Location.find().sort({ _id: 1 }).lean(), termsVersion(), Player.find({}, 'parent_id first_name').lean()]);

  // The oldest family first, so the ID numbers follow the joining dates.
  for (const [index, [first_name, last_name, daysAgo, town, postcode, children]] of [...FAMILIES.entries()].reverse()) {
    const email = emailOf(first_name, last_name);
    const created_at = new Date(now.getTime() - daysAgo * DAY);
    created_at.setUTCHours(8 + index, 12, 0, 0);

    const parent_id =
      people.get(email) ??
      (
        await User.create({
          role: 'parent', first_name, last_name, email, mobile: mobile(100 + index), password, created_at,
          email_verified_at: created_at, terms_accepted_at: created_at, terms_version,
          address_line_1: `${index + 10} Example Street`, town, county: 'Surrey', postcode,
          is_active: last_name !== 'Walsh',
        })
      )._id;

    for (const [position, [name, months, gender, location, experience]] of children.entries()) {
      if (players.some((player) => player.parent_id === parent_id && player.first_name === name)) continue;
      await Player.create({
        parent_id, first_name: name, last_name,
        date_of_birth: bornBefore(months, index), gender, experience,
        // Children under eight play mini tennis.
        sport_id: (sports[months < 96 ? 1 : 0] ?? sports[0])._id, location_id: (locations[location] ?? locations[0])._id,
        emergency_name: `Pat ${last_name}`, emergency_relationship: 'Grandparent', emergency_phone: mobile(300 + index),
        joined_on: created_at.toISOString().slice(0, 10), created_at: new Date(created_at.getTime() + (position + 5) * MINUTE),
        is_active: name !== 'Finn',
        // Mia has her own login.
        password: name === 'Mia' ? password : null,
      });
    }
  }

  // Added by the club and never logged in.
  if (missing('billie.ford@example.com')) {
    await User.create({ role: 'parent', first_name: 'Billie', last_name: 'Ford', email: 'billie.ford@example.com', mobile: mobile(150), town: 'Ashford' });
  }

  for (const [index, [first_name, last_name, programme, experience, days, message, status, daysAgo]] of REQUESTS.entries()) {
    const email = emailOf(first_name, last_name);
    if (await SessionRequest.exists({ email })) continue;
    await SessionRequest.create({ first_name, last_name, email, phone: mobile(400 + index), programme, experience, days, message, status, created_at: new Date(now.getTime() - daysAgo * DAY) });
  }

  for (const [index, [first_name, last_name, guardian_name, age, gender, slug, medical, status, daysAgo]] of ORDERS.entries()) {
    const email = emailOf(first_name, last_name);
    const plan = await Plan.findOne({ slug }).lean();
    if (!plan || (await Order.exists({ email }))) continue;
    const created_at = new Date(now.getTime() - daysAgo * DAY);
    await Order.create({
      plan_id: plan._id, plan_name: plan.name, price_pence: plan.price_pence, billing_type: plan.billing_type, starts_on: today(),
      first_name, last_name, guardian_name, date_of_birth: bornBefore(age * 12 + 4, index), gender, email, phone: mobile(500 + index),
      emergency_name: `Pat ${last_name}`, emergency_phone: mobile(510 + index), medical, photo_consent: true,
      terms_accepted_at: created_at, terms_version, status, paid_at: status === 'active' ? created_at : null, created_at,
    });
  }
}

/** The day of birth of somebody who is this old today. */
function bornBefore(months: number, days: number) {
  const date = new Date(`${yearsBefore(today(), Math.floor(months / 12)).replace(/-29$/, '-28')}T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() - (months % 12), date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}
