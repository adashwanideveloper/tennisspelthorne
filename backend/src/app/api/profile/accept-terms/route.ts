import { z } from 'zod';
import { termsVersion } from '@/server/accounts';
import { app } from '@/server/http';
import { User } from '@/server/models';
import { check } from '@/server/rules';
import { profileView } from '@/server/views';

/** Parents the club has added itself accept the terms when they log in for the first time. */
export const POST = app(
  ['parent'],
  async ({ account: { user, role }, body }) => {
    check(z.object({ accept_terms: z.literal(true, 'Please accept the terms and privacy policy.') }), body);
    const saved = await User.findByIdAndUpdate(user._id, { terms_accepted_at: new Date(), terms_version: await termsVersion() }, { returnDocument: 'after' }).orFail().lean();
    return { data: await profileView({ role, user: saved, player: null }) };
  },
  { beforeTerms: true },
);
