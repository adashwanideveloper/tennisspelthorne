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
  status: string;
  has_login: boolean;
};

export type ParentUser = {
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
  terms_accepted: boolean;
  status: string;
};

/** A child who uses their own login. */
export type PlayerUser = { role: 'player'; first_name: string; last_name: string; name: string; player: Player };

export type User = ParentUser | PlayerUser;

export type Options = { sports: Named[]; locations: (Named & { address: string | null })[] };

export type Page = {
  slug: string;
  title: string;
  body: string;
  contact?: { email: string | null; phone: string | null; address: string | null };
};

/** A membership on sale. `path` is its page on the website. */
export type Plan = { id: number; name: string; price: string; period: string; features: string[]; path: string };
