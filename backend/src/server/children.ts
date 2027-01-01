import type { Account } from './auth';
import { notFound } from './errors';
import { Player } from './models';
import { playerView } from './views';

/** A child of the parent who is logged in. Other families are out of reach. */
export async function childOf({ user }: Account, id: number) {
  const child = await Player.findOne({ _id: id, parent_id: user._id }).lean();
  if (!child) throw notFound();
  return child;
}

export async function saveChild({ _id }: Pick<Player, '_id'>, changes: Partial<Player>) {
  return { data: await playerView(await Player.findByIdAndUpdate(_id, changes, { returnDocument: 'after' }).orFail().lean()) };
}

export const showChild = async ({ _id }: Pick<Player, '_id'>) => ({ data: await playerView(await Player.findById(_id).orFail().lean()) });
