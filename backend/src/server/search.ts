import type { Model, QueryFilter, SortOrder } from 'mongoose';
import type { Paged } from '@/shared/types';
import { Refused } from './errors';

/** Every word typed must be somewhere in the record, so "mia morgan" finds Mia Morgan. `find` says where one word may be. */
export async function searchFor<T>(typed: string | null, find: (word: RegExp) => QueryFilter<T>[] | Promise<QueryFilter<T>[]>) {
  const words = (typed ?? '').trim().slice(0, 100).split(/\s+/).filter(Boolean);
  const matches = await Promise.all(
    words.map(async (word) => {
      // 07700 is stored as +447700.
      const text = /^0\d{2,}$/.test(word) ? word.slice(1) : word;
      return { $or: await find(new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')) };
    }),
  );
  return (matches.length > 0 ? { $and: matches } : {}) as QueryFilter<T>;
}

/** One page of a list, with the numbers for "21 to 40 of 63". */
export async function onePage<T, V>(model: Model<T>, filter: QueryFilter<T>, sort: Record<string, SortOrder>, query: URLSearchParams, view: (rows: T[]) => V[] | Promise<V[]>): Promise<Paged<V>> {
  const page = wholeNumber(query, 'page', 1, 1_000_000) ?? 1;
  const size = wholeNumber(query, 'per_page', 1, 100) ?? 20;
  const [total, rows] = await Promise.all([model.countDocuments(filter), model.find(filter).sort(sort).skip((page - 1) * size).limit(size).lean<T[]>()]);

  const first = (page - 1) * size;
  const isEmpty = rows.length === 0;
  return { data: await view(rows), meta: { current_page: page, last_page: Math.max(1, Math.ceil(total / size)), total, from: isEmpty ? null : first + 1, to: isEmpty ? null : first + rows.length } };
}

export function wholeNumber(query: URLSearchParams, name: string, min: number, max: number) {
  const text = query.get(name);
  if (!text) return undefined;
  const value = Number(text);
  if (!Number.isInteger(value) || value < min || value > max) throw new Refused({ [name]: `Enter a number from ${min} to ${max}.` });
  return value;
}

export function oneOf<T extends string>(query: URLSearchParams, name: string, choices: readonly T[]) {
  const value = query.get(name);
  if (!value) return undefined;
  if (!choices.includes(value as T)) throw new Refused({ [name]: 'Please choose something from the list.' });
  return value as T;
}

/** How many documents belong to each ID: the players of every parent, or the users of every role. */
export async function countBy<T>(model: Model<T>, field: keyof T & string, filter: QueryFilter<T> = {}) {
  const groups = await model.aggregate<{ _id: number; total: number }>([{ $match: filter }, { $group: { _id: `$${field}`, total: { $sum: 1 } } }]);
  const totals = new Map(groups.map(({ _id, total }) => [_id, total]));
  return (id: number) => totals.get(id) ?? 0;
}
