import { ApiError } from './errors';
import { Tries } from './models';

type Limit = { by: 'person' | 'address' | 'both'; times: number; seconds: number };

/** "person" is the email, mobile or Player ID that was typed, "address" the internet address it came from. */
const LIMITS = {
  /** Everything that checks a password or a code. */
  login: [{ by: 'both', times: 6, seconds: 60 }, { by: 'address', times: 60, seconds: 60 }, { by: 'person', times: 60, seconds: 3600 }],
  /** Everything that sends an email with a code. */
  codes: [{ by: 'address', times: 10, seconds: 60 }, { by: 'person', times: 20, seconds: 3600 }],
  /** The form on the website. */
  forms: [{ by: 'address', times: 6, seconds: 60 }],
} satisfies Record<string, Limit[]>;

export type LimitName = keyof typeof LIMITS;

const tooMany = () => new ApiError('too_many_tries', 'Too many tries. Please wait a minute and try again.', 429);

/** Counted in the database, so it also works when the site runs on more than one server. The time starts with the first try. */
export async function limitTries(name: LimitName, address: string, person = '') {
  for (const { by, times, seconds } of LIMITS[name] as Limit[]) {
    if (by !== 'address' && !person) continue;
    const who = { person, address, both: `${person} ${address}` }[by];
    const now = Date.now();
    // MongoDB adds one, or starts again at 1 when the time is over. It is one step, so tries at the same moment are all counted.
    const isRunning = { $gt: ['$expires_at', new Date(now)] };
    const { count } = await Tries.findByIdAndUpdate(
      `${name} ${by} ${who}`.slice(0, 500),
      [{ $set: { count: { $cond: [isRunning, { $add: ['$count', 1] }, 1] }, expires_at: { $cond: [isRunning, '$expires_at', new Date(now + seconds * 1000)] } } }],
      { upsert: true, returnDocument: 'after', updatePipeline: true },
    ).orFail().lean();
    if (count > times) throw tooMany();
  }
}

const requests = new Map<string, number>();
let minute = 0;

/** At most 180 requests a minute for each login, or for each address without a login. */
export function limitRequests(who: string) {
  const now = Math.floor(Date.now() / 60_000);
  if (now !== minute) {
    minute = now;
    requests.clear();
  }
  const count = (requests.get(who) ?? 0) + 1;
  requests.set(who, count);
  if (count > 180) throw tooMany();
}
