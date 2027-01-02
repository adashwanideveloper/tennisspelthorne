/* What the API answers. The Admin Panel reads these, and the server checks that it sends them (src/server/views.ts). */

import type { RoleAccess, Section } from './sections';

export type Named = { id: number; name: string };

export const GENDERS = ['female', 'male', 'other', 'not_said'] as const;
export type Gender = (typeof GENDERS)[number];

export const BILLING_TYPES = ['one_time', 'monthly', 'quarterly', 'yearly'] as const;
export type BillingType = (typeof BILLING_TYPES)[number];

export const VALIDITY_UNITS = ['day', 'week', 'month', 'year'] as const;
export type ValidityUnit = (typeof VALIDITY_UNITS)[number];

/** The choices in the form for a free session on the website. */
export const PROGRAMMES = ['Adult tennis', 'Pickleball', 'Junior tennis', 'Tots tennis'] as const;
export const EXPERIENCE = ['None', 'Some', 'Lots'] as const;
export const DAYS = ['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'] as const;

export const REQUEST_STATUSES = ['new', 'contacted', 'booked', 'closed'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

/** The club takes the payment for a membership from the website itself. Online payment comes with Milestone 3. */
export const ORDER_STATUSES = { requested: 'Payment to arrange', active: 'Paid', cancelled: 'Cancelled' } as const;
export type OrderStatus = keyof typeof ORDER_STATUSES;

/** The steps from registration to membership. Milestone 1 has the first one. */
export const STAGES = { registered: 'Player Registered' } as const;
export type Stage = keyof typeof STAGES;

export type Player = {
  id: number;
  code: string;
  first_name: string;
  last_name: string;
  name: string;
  date_of_birth: string;
  age: number;
  gender: Gender;
  sport: Named | null;
  location: Named | null;
  experience: string | null;
  emergency_name: string;
  emergency_relationship: string | null;
  emergency_phone: string;
  photo_url: string | null;
  joined_on: string;
  is_active: boolean;
  stage: Stage;
  status: string;
  has_login: boolean;
};

/** The player as the club sees it: with the parent and the fields families do not see. */
export type AdminPlayer = Player & {
  school_year: string | null;
  legacy_membership_number: string | null;
  notes: string | null;
  parent: { id: number; code: string; name: string; mobile: string; email: string };
};

export type Parent = {
  id: number;
  code: string;
  first_name: string;
  last_name: string;
  name: string;
  email: string;
  mobile: string;
  telephone: string | null;
  address_line_1: string | null;
  address_line_2: string | null;
  town: string | null;
  county: string | null;
  postcode: string | null;
  notes: string | null;
  is_active: boolean;
  status: string;
  joined_on: string;
  last_login_at: string | null;
  players_count: number;
  /** Only when one parent is opened. */
  players?: Player[];
};

export type Coach = {
  id: number;
  code: string;
  first_name: string;
  last_name: string;
  name: string;
  email: string;
  mobile: string;
  qualification: string | null;
  bio: string | null;
  is_active: boolean;
  status: string;
  joined_on: string;
};

export type Plan = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  /** One on each line. */
  features: string | null;
  price_pence: number;
  billing_type: BillingType;
  validity_count: number;
  validity_unit: ValidityUnit;
  session_limit: number | null;
  is_active: boolean;
};

export type ListItem = { id: number; name: string; address?: string | null; is_active: boolean; players_count: number };

export type Page = { slug: string; title: string; body: string; updated_at: string };
export type Contact = { email: string | null; phone: string | null; address: string | null };
/** The links to the app in the two stores. */
export type AppLinks = { ios: string | null; android: string | null };

/** Someone who asked for a free session on the website. */
export type SessionRequest = {
  id: number;
  code: string;
  name: string;
  email: string;
  phone: string;
  programme: string;
  experience: string;
  days: string;
  message: string | null;
  heard_from: string | null;
  status: RequestStatus;
  notes: string | null;
  created_at: string;
};

/** A membership from the form on the website. */
export type Order = {
  id: number;
  code: string;
  name: string;
  email: string;
  phone: string;
  plan_name: string;
  price_pence: number;
  billing_type: BillingType;
  starts_on: string;
  status: OrderStatus;
  created_at: string;
};
/** Everything that was filled in. Only sent when one is opened. */
export type OrderDetail = Order & {
  date_of_birth: string;
  gender: Gender;
  school_year: string | null;
  guardian_name: string | null;
  home_phone: string | null;
  emergency_name: string;
  emergency_phone: string;
  medical: string;
  photo_consent: boolean;
  marketing_consent: boolean;
  lta_registration: boolean;
};

/** A user of the Admin Panel. */
export type StaffMember = {
  id: number;
  first_name: string;
  last_name: string;
  name: string;
  email: string;
  is_active: boolean;
  staff_role_id: number | null;
  role: string;
  is_full: boolean;
  last_login_at: string | null;
};
export type Role = { id: number; name: string; is_full: boolean; users_count: number; access: RoleAccess };
/** One part of the Admin Panel, with what "see" and "change" include there. null: that level makes no sense. */
export type Part = { key: Section; group: string; label: string; see: string | null; change: string | null };

/** The numbers of the dashboard. null means that the role of this user does not include them. */
export type Dashboard = {
  people: {
    parents: { active: number; new_this_month: number };
    players: { active: number; new_this_month: number };
    age_groups: { label: string; count: number }[];
    newest: AdminPlayer[];
  } | null;
  coaches: { active: number; inactive: number } | null;
  plans: { active: number; inactive: number } | null;
  new_requests: number | null;
  orders_to_pay: number | null;
};

export type Paged<T> = { data: T[]; meta: { current_page: number; last_page: number; total: number; from: number | null; to: number | null } };
