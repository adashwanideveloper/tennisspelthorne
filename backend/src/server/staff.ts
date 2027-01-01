import { z } from 'zod';
import { notFound } from './errors';
import { Player, User } from './models';
import { address, optional, person, text } from './rules';
import { adminPlayerView, parentView, playerViews } from './views';

/** What the pages of the Admin Panel share: the forms of parents and coaches, and finding one record. */

const send_invite = z.boolean().nullish();
export const parentRules = z.object({ ...person, ...address, notes: optional(text('notes', 2000)) });
export const coachRules = z.object({ ...person, qualification: optional(text('qualification', 120)), bio: optional(text('text', 1000)), send_invite });

export async function personOf(role: User['role'], id: number) {
  const user = await User.findOne({ _id: id, role }).lean();
  if (!user) throw notFound();
  return user;
}

export async function playerOf(id: number) {
  const player = await Player.findById(id).lean();
  if (!player) throw notFound();
  return player;
}

export async function showParent(parent: User) {
  const players = await Player.find({ parent_id: parent._id }).sort({ _id: 1 }).lean();
  return { data: { ...parentView(parent, players.length), players: await playerViews(players) } };
}

export const showPlayer = async (player: Player) => ({ data: await adminPlayerView(player) });
