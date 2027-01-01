import { z } from 'zod';
import { SECTIONS, type RoleAccess, type Section } from '@/shared/sections';
import type { Account } from './auth';
import { hashPassword } from './crypto';
import { ApiError, notFound, Refused } from './errors';
import { ANY_CASE, StaffRole, User } from './models';
import { check, email, newPassword, number, personName, text } from './rules';
import { staffView } from './views';

/** Who can log in to the Admin Panel, and what each role includes. */

const roleRules = z.object({ name: text('name', 60), access: z.partialRecord(z.enum(Object.keys(SECTIONS) as Section[]), z.enum(['see', 'change']).nullable(), 'Please choose what this role can see.') });

export async function checkRole(body: unknown, except?: number) {
  const { name, access } = check(roleRules, body);
  if (await StaffRole.exists({ name, _id: { $ne: except } }).collation(ANY_CASE)) throw new Refused({ name: 'There is already a role with this name.' });

  const chosen = Object.fromEntries(Object.entries(access).filter(([, level]) => level)) as RoleAccess;
  for (const [section, level] of Object.entries(chosen) as [Section, 'see' | 'change'][]) {
    if (SECTIONS[section][level] === null) throw new Refused({ access: `This is not possible for ${SECTIONS[section].label}.` });
  }
  return { name, access: chosen };
}

/** A role that may be changed. The one with access to everything always stays as it is. */
export async function roleOf(id: number) {
  const role = await StaffRole.findById(id).lean();
  if (!role) throw notFound();
  if (role.is_full) throw new ApiError('full_role', 'This role always has access to everything.');
  return role;
}

const userRules = z.object({ first_name: personName('first name'), last_name: personName('last name'), email, staff_role_id: number('role', 1, Number.MAX_SAFE_INTEGER), password: newPassword(12).nullish() });

/** The values for a user of the Admin Panel, ready to save. New users need a password. */
export async function checkStaff(body: unknown, current?: User) {
  const { password, ...data } = check(current ? userRules : userRules.extend({ password: newPassword(12) }), body);
  const fields: Record<string, string> = {};
  if (await User.exists({ email: data.email, _id: { $ne: current?._id } })) fields.email = 'This email address already has an account.';
  if (!(await StaffRole.exists({ _id: data.staff_role_id }))) fields.staff_role_id = 'Please choose a role.';
  if (Object.keys(fields).length > 0) throw new Refused(fields);
  return { ...data, ...(password && { password: await hashPassword(password) }) };
}

export async function staffOf(id: number) {
  const user = await User.findOne({ _id: id, role: 'admin' }).lean();
  if (!user) throw notFound();
  return user;
}

/** Nobody switches off or deletes their own login, so there is always an Admin who can get in. */
export async function colleagueOf(account: Account, id: number) {
  const user = await staffOf(id);
  if (user._id === account.user._id) throw new ApiError('yourself', 'You cannot do this with your own login. Ask another Admin.');
  return user;
}

export async function showStaff(id: number) {
  const user = await staffOf(id);
  return { data: staffView(user, (await StaffRole.findById(user.staff_role_id).lean()) ?? undefined) };
}
