import { ageOn, today } from '@/shared/format';
import { STAGES, type AdminPlayer, type Coach, type ListItem, type Named, type Order as OrderAnswer, type OrderDetail, type Parent, type Plan as PlanAnswer, type Player as PlayerAnswer, type Role, type SessionRequest as RequestAnswer, type StaffMember } from '@/shared/types';
import { accessOf, type Account } from './auth';
import { unlock } from './crypto';
import { Location, Sport, User, type ListEntry, type Order, type Plan, type Player, type SessionRequest, type StaffRole } from './models';
import { nameOf } from './people';
import { photoLink } from './photos';

/* How the documents of the database are sent to the app and the Admin Panel. Nothing else of a document leaves the server. */

const day = (moment: Date) => moment.toLocaleDateString('en-CA', { timeZone: 'Europe/London' });

/** The names of the sports and locations, by their ID. */
async function names() {
  const [sports, locations] = await Promise.all([Sport.find({}, 'name').lean(), Location.find({}, 'name').lean()]);
  const byId = (list: Pick<ListEntry, '_id' | 'name'>[]) => new Map(list.map(({ _id, name }): [number, Named] => [_id, { id: _id, name }]));
  return { sports: byId(sports), locations: byId(locations) };
}

export async function playerViews(players: Player[]): Promise<PlayerAnswer[]> {
  const { sports, locations } = await names();
  const now = today();
  return players.map((player) => ({
    id: player._id,
    code: player.code,
    first_name: player.first_name,
    last_name: player.last_name,
    name: nameOf(player),
    date_of_birth: player.date_of_birth,
    age: ageOn(now, player.date_of_birth),
    gender: player.gender,
    sport: sports.get(player.sport_id) ?? null,
    location: locations.get(player.location_id) ?? null,
    experience: player.experience ?? null,
    emergency_name: player.emergency_name,
    emergency_relationship: player.emergency_relationship ?? null,
    emergency_phone: player.emergency_phone,
    photo_url: photoLink(player),
    joined_on: player.joined_on,
    is_active: player.is_active,
    stage: player.stage,
    status: player.is_active ? STAGES[player.stage] : 'Deactivated',
    has_login: !!player.password,
  }));
}

export const playerView = async (player: Player) => (await playerViews([player]))[0];

export async function adminPlayerViews(players: Player[]): Promise<AdminPlayer[]> {
  const [views, parents] = await Promise.all([playerViews(players), User.find({ _id: { $in: players.map((player) => player.parent_id) } }).lean()]);
  const byId = new Map(parents.map((parent) => [parent._id, parent]));
  return players.map((player, index) => {
    const parent = byId.get(player.parent_id);
    return {
      ...views[index],
      school_year: player.school_year ?? null,
      legacy_membership_number: player.legacy_membership_number ?? null,
      notes: player.notes ?? null,
      parent: { id: player.parent_id, code: parent?.code ?? '', name: parent ? nameOf(parent) : '', mobile: parent?.mobile ?? '', email: parent?.email ?? '' },
    };
  });
}

export const adminPlayerView = async (player: Player) => (await adminPlayerViews([player]))[0];

const addressOf = (user: User) => ({
  telephone: user.telephone ?? null,
  address_line_1: user.address_line_1 ?? null,
  address_line_2: user.address_line_2 ?? null,
  town: user.town ?? null,
  county: user.county ?? null,
  postcode: user.postcode ?? null,
});

export const parentView = (user: User, players_count: number): Parent => ({
  id: user._id,
  code: user.code ?? '',
  first_name: user.first_name,
  last_name: user.last_name,
  name: nameOf(user),
  email: user.email,
  mobile: user.mobile ?? '',
  ...addressOf(user),
  notes: user.notes ?? null,
  is_active: user.is_active,
  status: !user.is_active ? 'Deactivated' : user.email_verified_at ? 'Account Active' : 'Not verified',
  joined_on: day(user.created_at),
  last_login_at: user.last_login_at?.toISOString() ?? null,
  players_count,
});

export const coachView = (user: User): Coach => ({
  id: user._id,
  code: user.code ?? '',
  first_name: user.first_name,
  last_name: user.last_name,
  name: nameOf(user),
  email: user.email,
  mobile: user.mobile ?? '',
  qualification: user.qualification ?? null,
  bio: user.bio ?? null,
  is_active: user.is_active,
  status: user.is_active ? 'Active' : 'Deactivated',
  joined_on: day(user.created_at),
});

/**
 * What this server can do beyond accounts, children and plans. The app leaves out the screens of everything that is missing.
 * The next milestones add their names here: "bookings", "memberships" and "messages".
 */
const FEATURES: string[] = [];

/** The person who is logged in, as the app needs it. */
export async function profileView({ role, user, player }: Pick<Account, 'role' | 'user' | 'player'>) {
  const person = player ?? user;
  const profile = { role, first_name: person.first_name, last_name: person.last_name, name: nameOf(person), features: FEATURES };
  if (player) return { ...profile, player: await playerView(player) };

  const login = { code: user.code, email: user.email, mobile: user.mobile ?? null, has_password: !!user.password };
  if (role === 'coach') return { ...profile, ...login, qualification: user.qualification ?? null };
  return { ...profile, ...login, pending_email: user.pending_email ?? null, ...addressOf(user), terms_accepted: !!user.terms_accepted_at, status: 'Account Active' };
}

export const planView = (plan: Plan): PlanAnswer => ({
  id: plan._id,
  name: plan.name,
  slug: plan.slug,
  description: plan.description ?? null,
  features: plan.features.join('\n') || null,
  price_pence: plan.price_pence,
  billing_type: plan.billing_type,
  validity_count: plan.validity_count,
  validity_unit: plan.validity_unit,
  session_limit: plan.session_limit ?? null,
  is_active: plan.is_active,
});

export const listView = (entry: ListEntry, players_count: number): ListItem => ({ id: entry._id, name: entry.name, address: entry.address ?? null, is_active: entry.is_active, players_count });

export const requestView = (entry: SessionRequest): RequestAnswer => ({
  id: entry._id,
  code: entry.code,
  name: nameOf(entry),
  email: entry.email,
  phone: entry.phone,
  programme: entry.programme,
  experience: entry.experience,
  days: entry.days,
  message: entry.message ?? null,
  heard_from: entry.heard_from ?? null,
  status: entry.status,
  notes: entry.notes ?? null,
  created_at: entry.created_at.toISOString(),
});

export const orderView = (order: Order): OrderAnswer => ({
  id: order._id,
  code: order.code,
  name: nameOf(order),
  email: order.email,
  phone: order.phone,
  plan_name: order.plan_name,
  price_pence: order.price_pence,
  billing_type: order.billing_type,
  starts_on: order.starts_on,
  status: order.status,
  created_at: order.created_at.toISOString(),
});

export const orderDetail = (order: Order): OrderDetail => ({
  ...orderView(order),
  date_of_birth: order.date_of_birth,
  gender: order.gender,
  school_year: order.school_year ?? null,
  guardian_name: order.guardian_name ?? null,
  home_phone: order.home_phone ?? null,
  emergency_name: order.emergency_name,
  emergency_phone: order.emergency_phone,
  medical: unlock(order.medical),
  photo_consent: order.photo_consent,
  marketing_consent: order.marketing_consent,
  lta_registration: order.lta_registration,
});

/** A user of the Admin Panel in the list "Team and roles". */
export const staffView = (user: User, role: StaffRole | undefined): StaffMember => ({
  id: user._id,
  first_name: user.first_name,
  last_name: user.last_name,
  name: nameOf(user),
  email: user.email,
  is_active: user.is_active,
  staff_role_id: user.staff_role_id ?? null,
  role: role?.name ?? 'No role',
  is_full: !!role?.is_full,
  last_login_at: user.last_login_at?.toISOString() ?? null,
});

export const roleView = (role: StaffRole, users_count: number): Role => ({ id: role._id, name: role.name, is_full: role.is_full, users_count, access: accessOf(role) });
