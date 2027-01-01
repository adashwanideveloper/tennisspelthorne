import { z } from 'zod';
import { ADMIN_COOKIE, ADMIN_HOURS, startLogin } from '@/server/auth';
import { passwordFits } from '@/server/crypto';
import { Refused } from '@/server/errors';
import { open } from '@/server/http';
import { User } from '@/server/models';
import { check, email, text } from '@/server/rules';

/** Only for users of the Admin Panel. The login is a cookie that scripts on the page cannot read. */
export const POST = open(
  async ({ request, body }) => {
    const data = check(z.object({ email, password: text('password', 200) }), body);
    const user = await User.findOne({ email: data.email, role: 'admin' }).lean();
    if (!(await passwordFits(data.password, user?.password)) || !user?.is_active) {
      throw new Refused({ email: 'The email or the password is not right. Families and coaches log in to the app.' });
    }

    await User.updateOne({ _id: user._id }, { last_login_at: new Date() });
    return Response.json({ message: 'Logged in.' }, { headers: { 'Set-Cookie': cookie(request.headers, await startLogin(user), ADMIN_HOURS * 3600) } });
  },
  { limit: 'login' },
);

function cookie(headers: Headers, value: string, seconds: number) {
  const secure = headers.get('x-forwarded-proto')?.startsWith('https') ? '; Secure' : '';
  return `${ADMIN_COOKIE}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; SameSite=Lax${secure}`;
}
