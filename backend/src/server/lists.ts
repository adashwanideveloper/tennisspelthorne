import type { Model } from 'mongoose';
import { z } from 'zod';
import { notFound, Refused } from './errors';
import { admin, created } from './http';
import { ANY_CASE, Location, Player, Sport, type ListEntry } from './models';
import { check, optional, text } from './rules';
import { countBy } from './search';
import { listView } from './views';

/** Sports and locations work the same way: a list to see, add to and change. They can be switched off, but not deleted. */

const name = text('name', 80);
const is_active = z.boolean().optional();

const LISTS = {
  sports: { model: Sport, field: 'sport_id', rules: z.object({ name, is_active }) },
  locations: { model: Location, field: 'location_id', rules: z.object({ name, is_active, address: optional(text('address', 255)) }) },
} as const;

async function refuseSameName(list: Model<ListEntry>, text: string, except?: number) {
  if (await list.exists({ name: text, _id: { $ne: except } }).collation(ANY_CASE)) throw new Refused({ name: 'This name is already in the list.' });
}

export const showList = (list: keyof typeof LISTS) =>
  admin('lists', async () => {
    const { model, field } = LISTS[list];
    const [entries, players] = await Promise.all([model.find().sort({ name: 1 }).collation(ANY_CASE).lean(), countBy(Player, field)]);
    return { data: entries.map((entry) => listView(entry, players(entry._id))) };
  });

export const addToList = (list: keyof typeof LISTS) =>
  admin('lists', async ({ body }) => {
    const { model, rules } = LISTS[list];
    const data = check(rules, body);
    await refuseSameName(model, data.name);
    return created({ data: listView((await model.create(data)).toObject(), 0) });
  });

export const changeInList = (list: keyof typeof LISTS) =>
  admin('lists', async ({ id, body }) => {
    const { model, field, rules } = LISTS[list];
    const data = check(rules, body);
    await refuseSameName(model, data.name, id);
    const entry = await model.findByIdAndUpdate(id, data, { returnDocument: 'after' }).lean();
    if (!entry) throw notFound();
    return { data: listView(entry, await Player.countDocuments({ [field]: id })) };
  });
