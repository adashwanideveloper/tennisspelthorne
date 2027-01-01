import { ADMIN_COOKIE } from '@/server/auth';
import { admin } from '@/server/http';
import { Token } from '@/server/models';

export const POST = admin('everybody', async ({ account }) => {
  await Token.deleteOne({ _id: account.token });
  return Response.json({ message: 'Logged out.' }, { headers: { 'Set-Cookie': `${ADMIN_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax` } });
});
