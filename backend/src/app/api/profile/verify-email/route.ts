import { z } from 'zod';
import { redeemCode } from '@/server/codes';
import { Refused } from '@/server/errors';
import { app } from '@/server/http';
import { User } from '@/server/models';
import { check, sixDigits } from '@/server/rules';
import { profileView } from '@/server/views';

/** The code proves that the new email address belongs to the parent. */
export const POST = app(
  ['parent'],
  async ({ account: { user, role }, body }) => {
    const { code } = check(z.object({ code: sixDigits() }), body);
    const email = user.pending_email;
    if (!email || !(await redeemCode('change_email', email, code))) {
      throw new Refused({ code: 'That code is not right or has expired. Save your new email again to get another code.' });
    }
    if (await User.exists({ email })) {
      await User.updateOne({ _id: user._id }, { pending_email: null });
      throw new Refused({ code: 'This email address already has an account.' });
    }
    const saved = await User.findByIdAndUpdate(user._id, { email, pending_email: null, email_verified_at: new Date() }, { returnDocument: 'after' }).orFail().lean();
    return { data: await profileView({ role, user: saved, player: null }) };
  },
  { limit: 'login' },
);
