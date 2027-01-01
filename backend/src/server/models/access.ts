import { Schema } from 'mongoose';
import { model } from '../db';

/* MongoDB deletes the documents of these three collections by itself when `expires_at` has passed. */
const expires = { expires_at: 1 } as const;
const atOnce = { expireAfterSeconds: 0 };

/** A login on one phone or in one browser. Only a fingerprint is stored, so nobody can log in with a copy of the database. */
export interface Token {
  _id: string;
  /** The parent, coach or user of the Admin Panel. For a child: the parent. */
  user_id: number;
  /** Only when a child has logged in with the Player ID. */
  player_id?: number | null;
  expires_at: Date;
  created_at: Date;
}

export const Token = model<Token>(
  'Token',
  'tokens',
  new Schema<Token>({ _id: String, user_id: { type: Number, required: true }, player_id: Number, expires_at: { type: Date, required: true } }, { timestamps: { createdAt: 'created_at', updatedAt: false }, versionKey: false })
    .index(expires, atOnce)
    .index({ user_id: 1 }),
);

/** The six numbers that are sent by email. Only one code for each address and purpose is valid at a time. */
export interface Code {
  /** "login alex.morgan@example.com" */
  _id: string;
  hash: string;
  tries: number;
  sent_at: Date;
  expires_at: Date;
}

export const Code = model<Code>(
  'Code',
  'codes',
  new Schema<Code>({ _id: String, hash: { type: String, required: true }, tries: { type: Number, default: 0 }, sent_at: { type: Date, required: true }, expires_at: { type: Date, required: true } }, { versionKey: false }).index(expires, atOnce),
);

/** How often something was tried, see src/server/limits.ts. */
export interface Tries {
  _id: string;
  count: number;
  expires_at: Date;
}

export const Tries = model<Tries>('Tries', 'tries', new Schema<Tries>({ _id: String, count: Number, expires_at: Date }, { versionKey: false }).index(expires, atOnce));
