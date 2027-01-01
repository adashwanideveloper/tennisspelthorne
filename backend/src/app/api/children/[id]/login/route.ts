import { z } from 'zod';
import { childOf, saveChild } from '@/server/children';
import { hashPassword } from '@/server/crypto';
import { app } from '@/server/http';
import { Token } from '@/server/models';
import { check, newPassword } from '@/server/rules';

/** The child can log in with the Player ID and this password. Also used to change the password. */
export const PUT = app(['parent'], async ({ account, id, body }) => {
  const child = await childOf(account, id);
  const { password } = check(z.object({ password: newPassword() }), body);
  await Token.deleteMany({ player_id: child._id });
  return saveChild(child, { password: await hashPassword(password) });
});

export const DELETE = app(['parent'], async ({ account, id }) => {
  const child = await childOf(account, id);
  await Token.deleteMany({ player_id: child._id });
  return saveChild(child, { password: null });
});
