import { SECTIONS, type Level, type Me, type RoleAccess, type Section } from '@/shared/sections';
import { fingerprint, randomToken } from './crypto';
import { nameOf } from './people';
import { Token, type Player, type StaffRole, type User } from './models';

/** Who is logged in. For a child `user` is the parent and `player` the child. */
export type Account = { token: string; role: User['role'] | 'player'; user: User; player: Player | null; staffRole: StaffRole | null };

export const ADMIN_COOKIE = 'spelthorne_admin';
/** The Admin Panel asks for the password again after this time, the app after half a year. */
export const ADMIN_HOURS = 12;
const APP_DAYS = 180;

/** Starts a login and returns its secret, which is only shown this once. */
export async function startLogin(user: Pick<User, '_id' | 'role'>, player?: Pick<Player, '_id'>) {
  const secret = randomToken();
  const hours = user.role === 'admin' ? ADMIN_HOURS : APP_DAYS * 24;
  await Token.create({ _id: fingerprint(secret), user_id: user._id, player_id: player?._id ?? null, expires_at: new Date(Date.now() + hours * 3_600_000) });
  return secret;
}

/** The account of a login, with everything about it in one question to the database. */
export async function accountOf(secret: string | undefined | null): Promise<Account | null> {
  if (!secret) return null;
  const join = (from: string, localField: string, as: string) => ({ $lookup: { from, localField, foreignField: '_id', as } });
  const [found] = await Token.aggregate<Token & { user: User[]; player: Player[]; staff_role: StaffRole[] }>([
    { $match: { _id: fingerprint(secret), expires_at: { $gt: new Date() } } },
    join('users', 'user_id', 'user'),
    join('players', 'player_id', 'player'),
    join('staff_roles', 'user.staff_role_id', 'staff_role'),
  ]);
  const user = found?.user[0];
  const player = found?.player[0] ?? null;
  if (!user || (found.player_id && !player)) return null;

  return { token: found._id, role: player ? 'player' : user.role, user, player, staffRole: found.staff_role[0] ?? null };
}

/** A child can only log in while the child and the parent are both switched on. */
export const isUsable = ({ user, player }: Pick<Account, 'user' | 'player'>) => user.is_active && (player ? player.is_active && !!player.password : true);

export const accessOf = (role: StaffRole | null): RoleAccess =>
  role?.is_full ? (Object.fromEntries(Object.keys(SECTIONS).map((section) => [section, 'change'])) as RoleAccess) : (role?.access ?? {});

/** Whether a user of the Admin Panel can see a part of it, or also change it. */
export function may(account: Account, section: Section, level: Level = 'see') {
  const allowed = accessOf(account.staffRole)[section];
  return level === 'change' ? allowed === 'change' : !!allowed;
}

/** What the Admin Panel knows about the person who is logged in. The menu and the buttons follow it, and every route checks it again. */
export const meOf = ({ user, staffRole }: Account): Me => ({
  id: user._id,
  name: nameOf(user),
  email: user.email,
  role: staffRole?.name ?? 'No role',
  is_full: !!staffRole?.is_full,
  access: accessOf(staffRole),
});
