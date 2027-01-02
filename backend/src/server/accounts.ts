import { CLUB } from '@/brand';
import { today } from '@/shared/format';
import type { z } from 'zod';
import { hashPassword } from './crypto';
import { forgetCodes } from './codes';
import { Refused } from './errors';
import { appLink, sendMail, tryToSendMail } from './mail';
import { Location, Order, Page, Photo, Player, SessionRequest, Sport, Token, User } from './models';
import type { person, player } from './rules';

/** Making accounts, switching them on and off, and deleting them. Used by the app, the Admin Panel and the website. */

type Person = z.output<z.ZodObject<typeof person>>;

/** Nobody else may have this email or mobile. */
export async function refuseTaken({ email, mobile }: { email: string; mobile?: string }, except?: number) {
  const others = await User.find({ _id: { $ne: except }, $or: [{ email }, ...(mobile ? [{ mobile }] : [])] }, 'email mobile').lean();
  const fields: Record<string, string> = {};
  if (others.some((other) => other.email === email)) fields.email = 'This email address already has an account.';
  if (mobile && others.some((other) => other.mobile === mobile)) fields.mobile = 'This mobile number already has an account.';
  if (Object.keys(fields).length > 0) throw new Refused(fields);
}

/** When the terms were last changed. Saved with each acceptance, so the club knows which text a parent agreed to. */
export async function termsVersion() {
  const page = await Page.findOne({ _id: { $in: ['terms', 'privacy'] } }, 'updated_at').sort({ updated_at: -1 }).lean();
  return page?.updated_at ?? null;
}

/** Sign-ups with this email or mobile that were never finished: no code entered, no login, no children. */
async function abandonedSignUps(email: string, mobile: string) {
  const users = await User.find({ role: 'parent', email_verified_at: null, last_login_at: null, password: { $ne: null }, $or: [{ email }, { mobile }] }, '_id').lean();
  const ids = users.map(({ _id }) => _id);
  const withChildren = new Set(await Player.distinct('parent_id', { parent_id: { $in: ids } }));
  return ids.filter((id) => !withChildren.has(id));
}

/** A parent signing up in the app. The account cannot be used until the code from the email is entered. */
export async function registerParent(data: Person & { password: string }) {
  // A mistyped or abandoned try must not block an email or a mobile for good.
  const abandoned = await abandonedSignUps(data.email, data.mobile);
  if (abandoned.length > 0) await User.deleteMany({ _id: { $in: abandoned } });
  await refuseTaken(data);

  const password = await hashPassword(data.password);
  return (await User.create({ ...data, role: 'parent', password, terms_accepted_at: new Date(), terms_version: await termsVersion() })).toObject();
}

/** A parent or coach the club adds in the Admin Panel. They have no password and log in with a code from an email. */
export async function addPerson(role: 'parent' | 'coach', data: Person & Partial<User>, sendInvite: boolean) {
  await refuseTaken(data);
  const user = (await User.create({ ...data, role })).toObject();
  if (sendInvite) await invite(user);
  return user;
}

/** How to log in for the first time. */
export async function invite({ _id, email, first_name }: Pick<User, '_id' | 'email' | 'first_name'>) {
  await sendMail({
    to: email,
    subject: `Your ${CLUB} account is ready`,
    parts: [
      `Hello ${first_name},`,
      'We have set up an account for you. To start using it:',
      { steps: [`Open the ${CLUB} app and tap Log in.`, 'Choose "Log in with a code" and enter this email address.', 'Type the code we send you. You need no password.'] },
      { link: ['Get the app', appLink()] },
    ],
  });
  await User.updateOne({ _id }, { invited_at: new Date() });
}

/** Switching a person off logs them out everywhere. For a parent, that includes the children. */
export async function setActive(user: Pick<User, '_id'>, is_active: boolean) {
  await User.updateOne({ _id: user._id }, { is_active });
  if (!is_active) await Token.deleteMany({ user_id: user._id });
}

export async function setPlayerActive(child: Pick<Player, '_id'>, is_active: boolean) {
  await Player.updateOne({ _id: child._id }, { is_active });
  if (!is_active) await Token.deleteMany({ player_id: child._id });
}

/** Checks what the form itself cannot know: that the sport and the location exist, and that the child is not there twice. */
export async function checkPlayer(data: z.output<typeof player>, parentId: number, current?: Player) {
  // A sport or location that is switched off may stay with a player who already has it.
  const exists = (list: typeof Sport, id: number, own?: number) => list.exists({ _id: id, ...(id === own ? {} : { is_active: true }) });
  const [sport, location, brothersAndSisters] = await Promise.all([
    exists(Sport, data.sport_id, current?.sport_id),
    exists(Location, data.location_id, current?.location_id),
    Player.find({ parent_id: parentId, date_of_birth: data.date_of_birth, _id: { $ne: current?._id } }, 'first_name last_name').lean(),
  ]);
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

  const fields: Record<string, string> = {};
  if (!sport) fields.sport_id = 'Please choose a sport.';
  if (!location) fields.location_id = 'Please choose a location.';
  if (brothersAndSisters.some((other) => same(other.first_name, data.first_name) && same(other.last_name, data.last_name))) fields.first_name = 'This child is already on the account.';
  if (Object.keys(fields).length > 0) throw new Refused(fields);
}

export const addPlayer = async (data: z.output<typeof player>, parentId: number) => (await Player.create({ ...data, parent_id: parentId, joined_on: today() })).toObject();

/** The family with this email or mobile. They use the app, the form on the website is for new players. */
export async function registeredFamily(email: string, mobile: string) {
  const abandoned = await abandonedSignUps(email, mobile);
  return User.findOne({ role: 'parent', _id: { $nin: abandoned }, $or: [{ email }, { mobile }] }).lean();
}

/** Deletes a family for good: the parent, the children and everything about them. */
export async function deleteFamily(parent: Pick<User, '_id' | 'email' | 'pending_email' | 'first_name'>) {
  const children = await Player.distinct('_id', { parent_id: parent._id });
  await Photo.deleteMany({ _id: { $in: children } });
  await SessionRequest.deleteMany({ email: parent.email });
  await Order.deleteMany({ email: parent.email });
  await forgetCodes([parent.email, parent.pending_email].filter((email) => typeof email === 'string'));
  await Player.deleteMany({ parent_id: parent._id });
  await User.deleteOne({ _id: parent._id });
  // The login goes last. If something fails before this, the parent is still logged in and can try again.
  await Token.deleteMany({ user_id: parent._id });

  await tryToSendMail({
    to: parent.email,
    subject: 'Your account is deleted',
    parts: [`Hello ${parent.first_name},`, 'Your account and everything we saved about your family is deleted. If you did not ask for this, please contact us.'],
  });
}
