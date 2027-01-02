import { readFile } from 'node:fs/promises';
import { Location, Page, PAGE_SLUGS, Plan, Setting, Sport, StaffRole, type PageSlug } from '@/server/models';
import { addPlan } from '@/server/plans';

/**
 * What the club needs on every server, also on the live one: texts, contact details, lists and plans.
 * It only fills in what is missing, so changes from the Admin Panel stay.
 */

const PAGES: Record<PageSlug, string> = {
  terms: 'Terms and conditions',
  privacy: 'Privacy policy',
  refunds: 'Refunds and cancellation',
  about: 'About us',
  contact: 'Contact us',
  coaching: 'Group coaching',
};

const SETTINGS = {
  contact_email: 'tennisspelthorne@gmail.com',
  contact_phone: '+447956493529',
  contact_address: 'Fordbridge Park\nAshford\nTW15 3SJ',
};

const SPORTS = ['Tennis', 'Mini tennis', 'Pickleball'];

const LOCATIONS = [
  ['Fordbridge Park', 'Kingston Road, Ashford, TW15 3SJ'],
  ['Staines Leisure Centre', 'Knowle Green, Staines-upon-Thames, TW18 1AJ'],
  ['Staines Prep', '3-5 Gresham Road, Staines-upon-Thames, TW18 2BT'],
];

const COURT = ['Booking access to our courts (floodlights payable)', 'Access outside coaching sessions', 'Year-round usage'];
const COACHING = ['Up to 5 coaching sessions a month (£25)', 'Flexible attendance across the week', 'Structured coaching environment', 'Court membership (£19)', ...COURT];
const SEPARATE = 'Coaching sessions are available without court membership. A £10 guest court fee applies per session. Coaching services and court membership are provided separately.';

/** The names give the same addresses as the shop on the old website. */
const PLANS: [name: string, pence: number, sessions: number | null, description: string, features: string[]][] = [
  ['Junior Tots Plan', 4400, 5, SEPARATE, COACHING],
  ['Adult Plan', 4400, 5, SEPARATE, COACHING],
  ['Junior Performance Plan', 8500, null, SEPARATE, ['Coaching programme (£66)', 'Players are invited to up to 2 Performance training sessions a week', 'Structured coaching environment', 'Court membership (£19)', ...COURT]],
  ['Pickleball Plan', 2300, 4, 'Just over £5 a week! Really flexible, allowing you to attend any day in the week. This programme is open to everyone.', ['Up to 4 organised pickleball sessions a month', 'Any day of the week, all year round', 'Pickleball court booking (floodlight fee payable)']],
  ['Court Membership', 1900, null, 'Book our courts and play when it suits you.', COURT],
];

export async function seedClub() {
  await Promise.all([...PAGE_SLUGS.map(addPage), ...Object.entries(SETTINGS).map(([name, value]) => addSetting(name, value)), addLists(), addPlans(), fullRole()]);
}

async function addPage(slug: PageSlug) {
  if (await Page.exists({ _id: slug })) return;
  const body = await readFile(new URL(`../content/${slug}.txt`, import.meta.url), 'utf8');
  await Page.create({ _id: slug, title: PAGES[slug], body: body.trim() });
}

const addSetting = (_id: string, value: string) => Setting.updateOne({ _id }, { $setOnInsert: { value } }, { upsert: true });

async function addLists() {
  if (!(await Sport.exists({}))) for (const name of SPORTS) await Sport.create({ name });
  if (!(await Location.exists({}))) for (const [name, address] of LOCATIONS) await Location.create({ name, address });
}

async function addPlans() {
  if (await Plan.exists({})) return;
  for (const [name, price_pence, session_limit, description, features] of PLANS) {
    await addPlan({ name, price_pence, session_limit, description, features, billing_type: 'monthly', validity_count: 1, validity_unit: 'month' });
  }
}

/** The one role of the Admin Panel with access to everything. */
export async function fullRole() {
  return (await StaffRole.findOne({ is_full: true }).lean()) ?? (await StaffRole.create({ name: 'Admin', is_full: true })).toObject();
}
