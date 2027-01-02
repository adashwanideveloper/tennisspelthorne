import { Schema } from 'mongoose';
import { BILLING_TYPES, GENDERS, ORDER_STATUSES, REQUEST_STATUSES, type BillingType, type Gender, type OrderStatus, type RequestStatus } from '@/shared/types';
import { model } from '../db';
import { codeOf, numbered, times } from './counter';

/* What people send with the two forms of the website. */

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

/** Someone who chose a membership on the website. */
export interface Order {
  _id: number;
  /** ORD-000001 */
  code: string;
  plan_id: number;
  /** The plan as it was on that day. Later changes in the Admin Panel do not touch it. */
  plan_name: string;
  price_pence: number;
  billing_type: BillingType;
  starts_on: string;
  /** The player. */
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: Gender;
  school_year?: string | null;
  /** Always there when the player is under 18. */
  guardian_name?: string | null;
  email: string;
  phone: string;
  home_phone?: string | null;
  emergency_name: string;
  emergency_phone: string;
  /** Nobody can read this in the database, see `lock` in crypto.ts. */
  medical: string;
  photo_consent: boolean;
  marketing_consent: boolean;
  lta_registration: boolean;
  terms_accepted_at: Date;
  terms_version?: Date | null;
  status: OrderStatus;
  paid_at?: Date | null;
  created_at: Date;
  updated_at: Date;
}

const needed = { type: String, required: true } as const;
const tick = { type: Boolean, default: false } as const;

const orders = new Schema<Order>(
  {
    _id: Number,
    code: String,
    plan_id: { type: Number, required: true },
    plan_name: needed,
    price_pence: { type: Number, required: true },
    billing_type: { ...needed, enum: BILLING_TYPES },
    starts_on: needed,
    first_name: needed,
    last_name: needed,
    date_of_birth: needed,
    gender: { ...needed, enum: GENDERS },
    school_year: String,
    guardian_name: String,
    email: needed,
    phone: needed,
    home_phone: String,
    emergency_name: needed,
    emergency_phone: needed,
    medical: needed,
    photo_consent: tick,
    marketing_consent: tick,
    lta_registration: tick,
    terms_accepted_at: { type: Date, required: true },
    terms_version: Date,
    status: { type: String, enum: Object.keys(ORDER_STATUSES), default: 'requested' },
    paid_at: Date,
  },
  { timestamps: times, versionKey: false },
)
  .index({ code: 1 }, { unique: true })
  .index({ status: 1 });

export const Order = model<Order>('Order', 'orders', numbered(orders, 'orders', ({ _id }) => codeOf('ORD', _id)));
