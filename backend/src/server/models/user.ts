import { Schema } from 'mongoose';
import { model } from '../db';
import { codeOf, nextNumber, numbered, times } from './counter';

/** Parents, coaches and the people who work with the Admin Panel. Children are in `players`. */
export interface User {
  _id: number;
  role: 'parent' | 'coach' | 'admin';
  /** PAR-000001 for parents and COA-000001 for coaches. */
  code?: string;
  first_name: string;
  last_name: string;
  email: string;
  /** With the country code: +447700900123. Users of the Admin Panel have none. */
  mobile?: string;
  /** Empty for people the club has added. They log in with a code, or choose one with "Forgot password". */
  password?: string | null;
  is_active: boolean;
  email_verified_at?: Date | null;
  last_login_at?: Date | null;
  invited_at?: Date | null;
  created_at: Date;
  updated_at: Date;

  /* Parents */
  telephone?: string | null;
  address_line_1?: string | null;
  address_line_2?: string | null;
  town?: string | null;
  county?: string | null;
  postcode?: string | null;
  /** Only the club sees them. */
  notes?: string | null;
  /** A new address, until the code that was sent to it is entered. */
  pending_email?: string | null;
  terms_accepted_at?: Date | null;
  /** When the terms the parent agreed to were last changed. */
  terms_version?: Date | null;

  /* Coaches */
  qualification?: string | null;
  bio?: string | null;

  /* Users of the Admin Panel */
  staff_role_id?: number;
}

const schema = new Schema<User>(
  {
    _id: Number,
    role: { type: String, enum: ['parent', 'coach', 'admin'], required: true },
    code: String,
    first_name: { type: String, required: true },
    last_name: { type: String, required: true },
    email: { type: String, required: true },
    mobile: String,
    password: String,
    is_active: { type: Boolean, default: true },
    email_verified_at: Date,
    last_login_at: Date,
    invited_at: Date,

    telephone: String,
    address_line_1: String,
    address_line_2: String,
    town: String,
    county: String,
    postcode: String,
    notes: String,
    pending_email: String,
    terms_accepted_at: Date,
    terms_version: Date,

    qualification: String,
    bio: String,

    staff_role_id: Number,
  },
  { timestamps: times, versionKey: false },
);

schema.index({ email: 1 }, { unique: true });
schema.index({ mobile: 1 }, { unique: true, partialFilterExpression: { mobile: { $type: 'string' } } });
schema.index({ code: 1 }, { unique: true, partialFilterExpression: { code: { $type: 'string' } } });
schema.index({ role: 1, created_at: -1 });

const PREFIX = { parent: 'PAR', coach: 'COA', admin: null };

export const User = model<User>(
  'User',
  'users',
  numbered(schema, 'users', async ({ role }) => {
    const prefix = PREFIX[role];
    return prefix && codeOf(prefix, await nextNumber(`users ${prefix}`));
  }),
);
