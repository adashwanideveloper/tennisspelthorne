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

export type Paged<T> = { data: T[]; meta: { current_page: number; last_page: number; total: number; from: number | null; to: number | null } };

export type Gender = 'female' | 'male' | 'other' | 'not_said';
export type BillingType = 'one_time' | 'monthly' | 'quarterly' | 'yearly';
export type ValidityUnit = 'day' | 'week' | 'month' | 'year';
