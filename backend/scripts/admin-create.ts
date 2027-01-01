import { z } from 'zod';
import { fullRole } from '@/../seed/club';
import { hashPassword } from '@/server/crypto';
import { Refused } from '@/server/errors';
import { User } from '@/server/models';
import { check, email, newPassword, personName } from '@/server/rules';
import { ask, run, Stop } from './tools';

/** Makes a login for the Admin Panel with access to everything, for example the first one on the live server. */
await run(async () => {
  const typed = {
    first_name: await ask('First name: '),
    last_name: await ask('Last name: '),
    email: await ask('Email: '),
    password: await ask('Password (at least 12 characters, not shown while you type): ', true),
  };
  try {
    const { password, ...person } = check(z.object({ first_name: personName('first name'), last_name: personName('last name'), email, password: newPassword(12) }), typed);
    if (await User.exists({ email: person.email })) throw new Stop('This email address already has an account.');
    await User.create({ ...person, role: 'admin', staff_role_id: (await fullRole())._id, password: await hashPassword(password), email_verified_at: new Date() });
    console.log(`\n${person.email} can log in to the Admin Panel now.`);
  } catch (error) {
    throw error instanceof Refused ? new Stop(Object.values(error.fields).join('\n')) : error;
  }
});
