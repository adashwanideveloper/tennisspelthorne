import { z } from 'zod';
import { fullRole } from '@/../seed/club';
import { hashPassword } from '@/server/crypto';
import { StaffRole, Token, User } from '@/server/models';
import { check, email, newPassword, personName } from '@/server/rules';
import { agree, ask, run, Stop } from './tools';

/** Makes a login for the Admin Panel with access to everything, or sets a new password for one that exists. */
await run(async () => {
  const { address } = check(z.object({ address: email }), { address: await ask('Email: ') });
  const known = await User.findOne({ email: address }).lean();
  if (known && known.role !== 'admin') throw new Stop('This email address belongs to a family or a coach. Please use another one.');

  const name = `${known?.first_name} ${known?.last_name}`;
  if (known && !(await agree(`${name} already has a login. Set a new password?`))) throw new Stop('Nothing was changed.');

  const names = known ? {} : check(z.object({ first_name: personName('first name'), last_name: personName('last name') }), { first_name: await ask('First name: '), last_name: await ask('Last name: ') });
  const typed = check(z.object({ password: newPassword(12) }), { password: await ask('Password (at least 12 characters, not shown while you type): ', true) });
  const password = await hashPassword(typed.password);

  if (!known) {
    await User.create({ ...names, email: address, role: 'admin', staff_role_id: (await fullRole())._id, password, email_verified_at: new Date() });
    return console.log(`\n${address} can log in to the Admin Panel now.`);
  }

  // The way back in when nobody with full access is left.
  const role = await StaffRole.findById(known.staff_role_id).lean();
  const full = role?.is_full || (await agree(`${name} has the role "${role?.name ?? 'No role'}". Give full access?`));
  await User.updateOne({ _id: known._id }, { password, is_active: true, ...(full && { staff_role_id: (await fullRole())._id }) });
  await Token.deleteMany({ user_id: known._id });
  console.log(`\n${address} has a new password.`);
});
