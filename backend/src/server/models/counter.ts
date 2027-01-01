import { Schema, type HydratedDocument } from 'mongoose';
import { model } from '../db';

/** The last number that was given out, for each list: players 21, parents 13. */
export interface Counter {
  _id: string;
  value: number;
}

export const Counter = model<Counter>('Counter', 'counters', new Schema<Counter>({ _id: String, value: { type: Number, default: 0 } }, { versionKey: false }));

/** The next number of a list. MongoDB counts, so two people who save at the same moment never get the same one. */
export async function nextNumber(list: string) {
  const { value } = await Counter.findByIdAndUpdate(list, { $inc: { value: 1 } }, { upsert: true, returnDocument: 'after' }).orFail().lean();
  return value;
}

/** 20 becomes "PLY-000020". */
export const codeOf = (prefix: string, number: number) => `${prefix}-${String(number).padStart(6, '0')}`;

/** Every new document gets a short number as its ID. `code` may add the ID people see, such as PLY-000020. */
export function numbered<T extends { _id: number }>(schema: Schema<T>, list: string, code?: (document: T) => string | null | Promise<string | null>) {
  schema.pre('validate', async function (this: HydratedDocument<T>) {
    if (!this.isNew || this._id) return;
    this.set('_id', await nextNumber(list));
    const text = await code?.(this);
    if (text) this.set('code', text);
  });
  return schema;
}

export const times = { createdAt: 'created_at', updatedAt: 'updated_at' } as const;
