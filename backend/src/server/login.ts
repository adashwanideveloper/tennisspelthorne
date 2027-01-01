import { z } from 'zod';
import { isEmail, storedPhone } from '@/shared/checks';
import { isUsable, startLogin, type Account } from './auth';
import { redeemCode, sendCode, WAIT_SECONDS, type Purpose } from './codes';
import { hashPassword, passwordFits } from './crypto';
import { ApiError, Refused } from './errors';
import { Player, Token, User } from './models';
import { check, newPassword } from './rules';
import { profileView } from './views';

/** Logging in to the app: parents and coaches with their email, children with their Player ID. */

type Found = Pick<Account, 'user' | 'player'>;

/** The account for what was typed. A child only has one after the parent has switched it on. */
export async function findLogin(typed: string): Promise<Found | null> {
  if (typed.includes('@')) {
    const user = await User.findOne({ email: typed.toLowerCase(), role: { $in: ['parent', 'coach'] } }).lean();
    return user && { user, player: null };
  }
  const player = await Player.findOne({ code: typed.toUpperCase(), password: { $ne: null } }).lean();
  const user = player && (await User.findById(player.parent_id).lean());
  return user ? { user, player } : null;
}

export function refuseSwitchedOff(found: Found) {
  if (!isUsable(found)) throw new ApiError('account_inactive', 'This account is switched off. Please contact the club.', 403);
}

/** Saves `changes` and the time of the login, and sends the secret of the login with the profile. */
export async function logInToApp(user: User, changes: Partial<User>, player: Player | null = null) {
  const now = { last_login_at: new Date() };
  if (player) await Player.updateOne({ _id: player._id }, now);
  else await User.updateOne({ _id: user._id }, { ...changes, ...now });

  const role = player ? 'player' : user.role;
  return { data: { token: await startLogin(user, player ?? undefined), user: await profileView({ role, user: { ...user, ...changes }, player }) } };
}

/** The parent or coach with this email or mobile. The code always goes to the email address. */
async function userFor(login: string) {
  const user = await User.findOne({ role: { $in: ['parent', 'coach'] }, ...(isEmail(login) ? { email: login.toLowerCase() } : { mobile: storedPhone(login) }) }).lean();
  return user?.is_active ? user : null;
}

export async function sendCodeTo(login: string, purpose: Purpose) {
  const user = await userFor(login);
  return user ? sendCode(purpose, user) : WAIT_SECONDS;
}

export async function userWithCode(login: string, code: string, purpose: Purpose) {
  const user = await userFor(login);
  return user && (await redeemCode(purpose, user.email, code)) ? user : null;
}

/** For everybody who is logged in. All other phones and browsers are logged out. */
export async function changePassword({ user, token }: Account, body: Record<string, unknown>) {
  const { password } = check(z.object({ password: newPassword(user.role === 'admin' ? 12 : 8) }), body);
  // People the club has added have no password yet.
  if (user.password) {
    if (!body.current_password) throw new Refused({ current_password: 'Please fill in your current password.' });
    if (!(await passwordFits(String(body.current_password), user.password))) throw new Refused({ current_password: 'Your current password is not right.' });
  }
  await User.updateOne({ _id: user._id }, { password: await hashPassword(password) });
  await Token.deleteMany({ user_id: user._id, player_id: null, _id: { $ne: token } });
  return { message: 'Password changed.' };
}
