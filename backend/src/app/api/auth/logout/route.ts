import { app } from '@/server/http';
import { Token } from '@/server/models';

export const POST = app(
  ['parent', 'coach', 'player'],
  async ({ account }) => {
    await Token.deleteOne({ _id: account.token });
    return { message: 'Logged out.' };
  },
  { beforeTerms: true },
);
