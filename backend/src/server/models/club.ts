import { Schema } from 'mongoose';
import { BILLING_TYPES, REQUEST_STATUSES, VALIDITY_UNITS, type BillingType, type RequestStatus, type ValidityUnit } from '@/shared/types';
import type { RoleAccess } from '@/shared/sections';
import { model } from '../db';
import { codeOf, numbered, times } from './counter';

/** "tennis" and "Tennis" count as the same name. */
export const ANY_CASE = { locale: 'en', strength: 2 } as const;
const uniqueName = { unique: true, collation: ANY_CASE };

/** Sports and locations: the choices in the form of a player. */
export interface ListEntry {
  _id: number;
  name: string;
  address?: string | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

const entry = { _id: Number, name: { type: String, required: true }, is_active: { type: Boolean, default: true } };
const sports = new Schema<ListEntry>(entry, { timestamps: times, versionKey: false }).index({ name: 1 }, uniqueName);
const locations = new Schema<ListEntry>({ ...entry, address: String }, { timestamps: times, versionKey: false }).index({ name: 1 }, uniqueName);

export const Sport = model<ListEntry>('Sport', 'sports', numbered(sports, 'sports'));
export const Location = model<ListEntry>('Location', 'locations', numbered(locations, 'locations'));

export interface Plan {
  _id: number;
  name: string;
  /** The address on the website, /membership/adult-plan. It stays the same when the name changes. */
  slug: string;
  description?: string | null;
  features: string[];
  price_pence: number;
  billing_type: BillingType;
  validity_count: number;
  validity_unit: ValidityUnit;
  /** Sessions a month. Empty = no limit. */
  session_limit?: number | null;
  /** Order on the website and in the app. */
  position: number;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

const plans = new Schema<Plan>(
  {
    _id: Number,
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    description: String,
    features: [String],
    price_pence: { type: Number, required: true },
    billing_type: { type: String, enum: BILLING_TYPES, required: true },
    validity_count: { type: Number, required: true },
    validity_unit: { type: String, enum: VALIDITY_UNITS, required: true },
    session_limit: Number,
    position: { type: Number, default: 0 },
    is_active: { type: Boolean, default: true },
  },
  { timestamps: times, versionKey: false },
).index({ name: 1 }, uniqueName);

export const Plan = model<Plan>('Plan', 'plans', numbered(plans, 'plans'));

/** The texts of the website and the app. */
export const PAGE_SLUGS = ['terms', 'privacy', 'refunds', 'about', 'contact', 'coaching'] as const;
export type PageSlug = (typeof PAGE_SLUGS)[number];

export interface Page {
  _id: PageSlug;
  title: string;
  body: string;
  created_at: Date;
  updated_at: Date;
}

export const Page = model<Page>(
  'Page',
  'pages',
  new Schema<Page>({ _id: { type: String, enum: PAGE_SLUGS }, title: { type: String, required: true }, body: { type: String, required: true } }, { timestamps: times, versionKey: false }),
);

/** Contact details and the links to the app: contact_email, contact_phone, contact_address, app_ios, app_android. */
export interface Setting {
  _id: string;
  value: string | null;
}

export const Setting = model<Setting>('Setting', 'settings', new Schema<Setting>({ _id: String, value: String }, { versionKey: false }));

/** What the users of the Admin Panel may see and change. */
export interface StaffRole {
  _id: number;
  name: string;
  /** The one role with access to everything. It cannot be changed or deleted. */
  is_full: boolean;
  access: RoleAccess;
  created_at: Date;
  updated_at: Date;
}

const roles = new Schema<StaffRole>(
  { _id: Number, name: { type: String, required: true }, is_full: { type: Boolean, default: false }, access: { type: Schema.Types.Mixed, default: {} } },
  { timestamps: times, versionKey: false, minimize: false },
).index({ name: 1 }, uniqueName);

export const StaffRole = model<StaffRole>('StaffRole', 'staff_roles', numbered(roles, 'staff_roles'));

/** Someone who asked for a free session on the website. */
export interface SessionRequest {
  _id: number;
  /** FRE-000001 */
  code: string;
  programme: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  experience: string;
  /** "Mondays, Fridays" */
  days: string;
  message?: string | null;
  heard_from?: string | null;
  status: RequestStatus;
  notes?: string | null;
  created_at: Date;
  updated_at: Date;
}

const requests = new Schema<SessionRequest>(
  {
    _id: Number,
    code: String,
    programme: { type: String, required: true },
    first_name: { type: String, required: true },
    last_name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    experience: { type: String, required: true },
    days: { type: String, required: true },
    message: String,
    heard_from: String,
    status: { type: String, enum: REQUEST_STATUSES, default: 'new' },
    notes: String,
  },
  { timestamps: times, versionKey: false },
)
  .index({ code: 1 }, { unique: true })
  .index({ status: 1 });

export const SessionRequest = model<SessionRequest>('SessionRequest', 'session_requests', numbered(requests, 'session_requests', ({ _id }) => codeOf('FRE', _id)));
