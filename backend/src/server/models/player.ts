import { Schema } from 'mongoose';
import { GENDERS, STAGES, type Gender, type Stage } from '@/shared/types';
import { model } from '../db';
import { codeOf, numbered, times } from './counter';

/** A child, or an adult who plays. Everybody belongs to the account of a parent. */
export interface Player {
  _id: number;
  /** PLY-000001. Also the login name of a child. */
  code: string;
  parent_id: number;
  first_name: string;
  last_name: string;
  /** 2018-05-31. A day without a time, so it is the same in every time zone. */
  date_of_birth: string;
  gender: Gender;
  sport_id: number;
  location_id: number;
  experience?: string | null;
  emergency_name: string;
  emergency_relationship?: string | null;
  emergency_phone: string;
  school_year?: string | null;
  legacy_membership_number?: string | null;
  /** Only the club sees them. */
  notes?: string | null;
  /** Changes with every new photo, so phones load the new one. Empty without a photo. The picture is in `photos`. */
  photo?: string | null;
  stage: Stage;
  is_active: boolean;
  joined_on: string;
  /** Set when the parent has switched on a login for the child. */
  password?: string | null;
  last_login_at?: Date | null;
  created_at: Date;
  updated_at: Date;
}

const schema = new Schema<Player>(
  {
    _id: Number,
    code: String,
    parent_id: { type: Number, required: true },
    first_name: { type: String, required: true },
    last_name: { type: String, required: true },
    date_of_birth: { type: String, required: true },
    gender: { type: String, enum: GENDERS, required: true },
    sport_id: { type: Number, required: true },
    location_id: { type: Number, required: true },
    experience: String,
    emergency_name: { type: String, required: true },
    emergency_relationship: String,
    emergency_phone: { type: String, required: true },
    school_year: String,
    legacy_membership_number: String,
    notes: String,
    photo: String,
    stage: { type: String, enum: Object.keys(STAGES), default: 'registered' },
    is_active: { type: Boolean, default: true },
    joined_on: { type: String, required: true },
    password: String,
    last_login_at: Date,
  },
  { timestamps: times, versionKey: false },
);

schema.index({ parent_id: 1 });
schema.index({ code: 1 }, { unique: true });
schema.index({ created_at: -1 });

export const Player = model<Player>('Player', 'players', numbered(schema, 'players', ({ _id }) => codeOf('PLY', _id)));

/** The photos of the players, 640 by 640. They are in the database, so every copy of it is complete. */
export interface Photo {
  /** The ID of the player. */
  _id: number;
  picture: Buffer;
  updated_at: Date;
}

export const Photo = model<Photo>('Photo', 'photos', new Schema<Photo>({ _id: Number, picture: { type: Buffer, required: true } }, { timestamps: { createdAt: false, updatedAt: 'updated_at' }, versionKey: false }));
