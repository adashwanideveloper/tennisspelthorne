import { z } from 'zod';
import { refuseTaken } from '@/server/accounts';
import { sendCode } from '@/server/codes';
import { app } from '@/server/http';
import { User } from '@/server/models';
import { address, check, person } from '@/server/rules';
import { profileView } from '@/server/views';

export const GET = app(['parent', 'coach', 'player'], async ({ account }) => ({ data: await profileView(account) }), { beforeTerms: true });

/** A new email address is only used after the code that is sent to it is entered. */
export const PUT = app(
  ['parent'],
  async ({ account: { user, role }, body }) => {
    const { email, ...data } = check(z.object({ ...person, ...address }), body);
    await refuseTaken({ email, mobile: data.mobile }, user._id);

    const pending_email = email === user.email ? null : email;
    const saved = await User.findByIdAndUpdate(user._id, { ...data, pending_email }, { returnDocument: 'after' }).orFail().lean();
    if (pending_email) await sendCode('change_email', { email: pending_email, first_name: saved.first_name });
    return { data: await profileView({ role, user: saved, player: null }) };
  },
  { limit: 'codes' },
);
