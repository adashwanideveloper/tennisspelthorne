export type Named = { id: number; name: string };
export type Gender = 'female' | 'male' | 'other' | 'not_said';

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

/** The parts of the app that depend on the server, see lib/useFeatures.ts. */
export type Feature = 'bookings' | 'messages' | 'memberships';
type Login = { features?: Feature[] };

export type ParentUser = Login & {
  role: 'parent';
  first_name: string;
  last_name: string;
  name: string;
  code: string;
  email: string;
  pending_email: string | null;
  mobile: string;
  telephone: string | null;
  address_line_1: string | null;
  address_line_2: string | null;
  town: string | null;
  county: string | null;
  postcode: string | null;
  has_password: boolean;
  terms_accepted: boolean;
  status: string;
};

/** A child who uses their own login. */
export type PlayerUser = Login & { role: 'player'; first_name: string; last_name: string; name: string; player: Player };

/** A coach sees their own sessions, takes attendance and writes trial results. */
export type CoachUser = Login & { role: 'coach'; first_name: string; last_name: string; name: string; code: string; email: string; mobile: string; has_password: boolean; qualification: string | null };

export type User = ParentUser | PlayerUser | CoachUser;

export type Options = { sports: Named[]; locations: (Named & { address: string | null })[]; login?: { google: boolean; apple: boolean; mobile_code: boolean }; pays_online?: boolean };

export type Page = {
  slug: string;
  title: string;
  body: string;
  contact?: { email: string | null; phone: string | null; address: string | null };
};

/** A membership on sale. `path` is its page on the website. */
export type Plan = { id: number; name: string; price: string; period: string; features: string[]; path: string };

export type Stage = 'registered' | 'provisional' | 'offered' | 'closed' | 'member' | 'lapsed';
export type Kind = 'trial' | 'class';
export type Attendance = 'present' | 'absent' | 'cancelled';

/** One date of a class or trial. Date and times are local at the club. */
export type Session = {
  id: number;
  kind: Kind;
  name: string;
  description: string | null;
  sport: Named;
  location: Named & { address: string | null };
  coach: string | null;
  level: string;
  ages: string;
  weekly: boolean;
  /** "2027-01-04" */
  date: string;
  /** "16:00 to 16:45" */
  times: string;
  capacity: number;
  seats_taken: number;
  seats_left: number;
  free_left: number | null;
  price_pence: number;
  price: string;
  cancel_hours: number;
  cancelled: boolean;
  is_over: boolean;
  can_mark: boolean;
};

/** A session with what it means for the chosen child. */
export type OpenSession = Session & { state: 'open' | 'full' | 'booked' | 'closed' | 'cancelled'; reason: string | null };

export type Booking = {
  id: number;
  code: string;
  player: { id: number; code: string; name: string; first_name: string; age: number; photo_url: string | null };
  session: Session;
  status: string;
  attendance: Attendance | null;
  is_live: boolean;
  is_weekly: boolean;
  is_upcoming: boolean;
  can_change: boolean;
  price: string;
  owes_payment: boolean;
  has_result: boolean;
};

export type Mark = 'fitness' | 'skill' | 'coordination' | 'stamina' | 'discipline' | 'learning';
export type AssessmentFile = { id: number; name: string; mime: string; size: number; url: string };
export type Assessment = Record<Mark, number> & {
  id: number;
  approved: boolean;
  result: string;
  marks: { label: string; points: number }[];
  level: string | null;
  level_name: string | null;
  remarks: string;
  coach: string | null;
  date: string;
  files?: AssessmentFile[];
};

export type RosterBooking = Booking & {
  player: Booking['player'] & { experience: string | null; emergency_name: string | null; emergency_relationship: string | null; emergency_phone: string | null; parent: { name: string; mobile: string | null } };
  assessment: Assessment | null;
};
export type Roster = { session: Session; bookings: RosterBooking[] };

export type Journey = {
  player: { id: number; first_name: string; name: string };
  stage: Stage;
  status: string;
  trial: Booking | null;
  assessment: Assessment | null;
  offer: {
    code: string;
    level: string;
    expires_on: string | null;
    has_expired: boolean;
    plans: { id: number; name: string; price: string; period: string; path: string }[];
    classes: { id: number; name: string; days: string; times: string; location: string; coach: string | null }[];
  } | null;
};

export type ClassFacts = { id: number; name: string; level: string; days: string; times: string; location: string; coach: string | null };

/** The permanent membership of one player. Dates are written "2027-01-31". */
export type Membership = {
  id: number;
  code: string;
  player: { id: number; code: string; name: string; first_name: string };
  plan_id: number;
  plan: string;
  price: string;
  period: string;
  state: 'upcoming' | 'active' | 'due' | 'overdue' | 'expired' | 'cancelled';
  status: string;
  is_running: boolean;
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
  amount: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded' | 'cancelled';
  status_label: string;
  is_open: boolean;
  method_label: string | null;
  for: 'booking' | 'membership';
  booking_id: number | null;
  period_from: string | null;
  period_to: string | null;
  paid_at: string | null;
  refunded_at: string | null;
  created_at: string;
  /** The receipt on the website. */
  path: string;
};

/** What a family can do with the plan of one child. */
export type ChildMembership = {
  player: { id: number; code: string; name: string; first_name: string };
  stage: Stage;
  status: string;
  membership: Membership | null;
  last_day_if_cancelled: string | null;
  offer: { level: string; expires_on: string | null } | null;
  /** Why no plan can be bought right now. */
  problem: string | null;
  pays_online: boolean;
  earliest_start: string;
  plans: (Plan & { renews: boolean; session_limit: number | null })[];
  classes: ClassFacts[];
  payments: Payment[];
};

/** A class or trial a coach runs every week. */
export type WeeklyClass = { id: number; kind: Kind; name: string; days: string; times: string; location: string; level: string; players_count: number };

export type Overview = { next: Booking[]; unread: number; offers: { player_id: number; name: string; level: string; expires_on: string | null }[]; banners: Banner[]; memberships: Membership[]; to_pay: number };

/** A picture the club puts on the home screen. */
export type Banner = { id: number; title: string; text: string | null; link: string | null; image_url: string | null };

export type Notice = { id: number; kind: string; title: string; body: string; link: string | null; read_at: string | null; created_at: string };
