export type Named = { id: number; name: string };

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
  emergency_name: string | null;
  emergency_relationship: string | null;
  emergency_phone: string | null;
  photo_url: string | null;
  joined_on: string;
  is_active: boolean;
  stage: Stage;
  status: string;
  has_login: boolean;
};

export type AdminPlayer = Player & {
  school_year: string | null;
  legacy_membership_number: string | null;
  notes: string | null;
  parent: { id: number; code: string; name: string; mobile: string | null; email: string | null };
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
  players: Player[];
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
  description: string | null;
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

export type Paged<T> = { data: T[]; meta: { current_page: number; last_page: number; total: number; from: number | null; to: number | null } };

export type Gender = 'female' | 'male' | 'other' | 'not_said';
export type BillingType = 'one_time' | 'monthly' | 'quarterly' | 'yearly';
export type ValidityUnit = 'day' | 'week' | 'month' | 'year';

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
  status: 'new' | 'contacted' | 'booked' | 'closed';
  notes: string | null;
  source: string | null;
  created_at: string;
};

/** A membership bought on the website. */
export type Order = {
  id: number;
  code: string;
  plan_name: string;
  price_pence: number;
  billing_type: BillingType;
  name: string;
  email: string;
  phone: string;
  status: 'pending' | 'requested' | 'active' | 'payment_failed' | 'cancelled';
  status_label: string;
  paid_online: boolean;
  player_id: number | null;
  source: string | null;
  starts_on: string | null;
  created_at: string;
};

/** Everything the form on the website asked for. */
export type OrderDetail = Order & {
  gender: Gender;
  date_of_birth: string;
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

export type Kind = 'trial' | 'class';
export type Stage = 'registered' | 'provisional' | 'offered' | 'closed' | 'member' | 'lapsed';
export type Attendance = 'present' | 'absent' | 'cancelled';

/** A class or trial, once or every week. */
export type Programme = {
  id: number;
  kind: Kind;
  name: string;
  description: string | null;
  sport_id: number;
  location_id: number;
  coach_id: number | null;
  level: string;
  age_min: number;
  age_max: number;
  capacity: number;
  weekly: boolean;
  starts_on: string;
  ends_on: string | null;
  start_time: string;
  duration_minutes: number;
  open_to: 'all' | 'members';
  free_places: number | null;
  price_pence: number;
  booking_hours: number;
  cancel_hours: number;
  is_active: boolean;
  sport: string;
  location: string;
  coach: string | null;
  level_name: string;
  ages: string;
  days: string;
  times: string;
  status: string;
  players_count: number;
  coming_count: number;
};

export type ProgrammeDetail = Programme & {
  /** null: the role of this user does not include bookings. */
  players: { id: number; code: string; name: string; age: number; status: string }[] | null;
  sessions: { id: number; date: string; times: string; seats_taken: number; capacity: number }[];
};

/** One date of a class or trial. */
export type Session = {
  id: number;
  programme_id: number;
  kind: Kind;
  name: string;
  location: { id: number; name: string; address: string | null };
  coach: string | null;
  coach_id: number | null;
  level: string;
  date: string;
  times: string;
  starts_at: string;
  capacity: number;
  seats_taken: number;
  seats_left: number;
  cancelled: boolean;
  cancel_reason: string | null;
  is_over: boolean;
  can_mark: boolean;
};

export type Assessment = {
  id: number;
  approved: boolean;
  result: string;
  marks: { label: string; points: number }[];
  fitness: number;
  skill: number;
  coordination: number;
  stamina: number;
  discipline: number;
  learning: number;
  level: string | null;
  level_name: string | null;
  remarks: string;
  coach: string | null;
  date: string;
  files: { id: number; name: string; mime: string; size: number; url: string }[];
};

export type Booking = {
  id: number;
  code: string;
  session: Session;
  status: string;
  attendance: Attendance | null;
  is_live: boolean;
  price: string;
  owes_payment: boolean;
};

export type RosterBooking = Booking & {
  player: { id: number; code: string; name: string; first_name: string; age: number; photo_url: string | null; parent: { name: string; mobile: string | null; email: string } };
  assessment: Assessment | null;
};

export type Journey = {
  trial: Booking | null;
  assessment: Assessment | null;
  offer: { id: number; code: string; level: string; expires_on: string; has_expired: boolean } | null;
};

export type MembershipState = 'upcoming' | 'active' | 'due' | 'overdue' | 'expired' | 'cancelled';
export type ClassFacts = { id: number; name: string; level: string; days: string; times: string; location: string; coach: string | null };

/** The permanent membership of a player. */
export type Membership = {
  id: number;
  code: string;
  player: { id: number; code: string; name: string; first_name: string };
  plan_id: number;
  plan: string;
  price: string;
  period: string;
  state: MembershipState;
  status: string;
  is_running: boolean;
  level: string | null;
  level_name: string | null;
  starts_on: string;
  ends_on: string;
  auto_renews: boolean;
  cancelled: boolean;
  last_day: string | null;
  next_plan: string | null;
  session_limit: number | null;
  sessions_used: number | null;
  classes: ClassFacts[];
};

export type Payment = {
  id: number;
  code: string;
  description: string;
  player: { id: number; code: string; name: string } | null;
  payer: string;
  email: string | null;
  amount_pence: number;
  amount: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded' | 'cancelled';
  status_label: string;
  is_open: boolean;
  method: string | null;
  method_label: string | null;
  reference: string | null;
  period_from: string | null;
  period_to: string | null;
  paid_at: string | null;
  refunded_at: string | null;
  created_at: string;
  path: string;
};

/** Plan, payments and bookings of one player. What the role of this user does not include is null. */
export type PlayerMembership = {
  membership: Membership | null;
  last_day_if_cancelled: string | null;
  offer: { level: string; expires_on: string | null } | null;
  pays_online: boolean;
  plans: { id: number; name: string; price: string; period: string }[];
  classes: ClassFacts[];
  payments: Payment[] | null;
  bookings: Booking[] | null;
  attendance: { present: number; absent: number } | null;
};
