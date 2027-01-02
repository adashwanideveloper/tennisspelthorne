import { CLUB } from '@/brand';
import { sameText, sign, sixNumbers } from './crypto';
import { sendMail } from './mail';
import { Code } from './models';

/** What the code is for, and the sentence above it in the email. */
const PURPOSES = {
  register: 'Enter this code in the app to finish setting up your account.',
  reset_password: 'Enter this code in the app to choose a new password.',
  change_email: 'Enter this code in the app to confirm your new email address.',
  /** Instead of a password. */
  login: 'Enter this code in the app to log in.',
};
export type Purpose = keyof typeof PURPOSES;

const MINUTES = 10;
const MAX_TRIES = 5;
/** So long the app waits before it offers another code. */
export const WAIT_SECONDS = 60;

const idOf = (purpose: Purpose, email: string) => `${purpose} ${email}`;
const hashOf = (purpose: Purpose, email: string, code: string) => sign(`code ${idOf(purpose, email)} ${code}`);

/** Sends a new code, unless one was sent moments ago. Returns the seconds until another one may be asked for. */
export async function sendCode(purpose: Purpose, to: { email: string; first_name: string }) {
  const _id = idOf(purpose, to.email);
  const last = await Code.findById(_id).lean();
  const seconds = last ? Math.floor((Date.now() - last.sent_at.getTime()) / 1000) : WAIT_SECONDS;
  if (seconds < WAIT_SECONDS) return WAIT_SECONDS - seconds;

  const code = sixNumbers();
  await Code.replaceOne({ _id }, { hash: hashOf(purpose, to.email, code), tries: 0, sent_at: new Date(), expires_at: new Date(Date.now() + MINUTES * 60_000) }, { upsert: true });
  await sendMail({
    to: to.email,
    subject: `${code} is your ${CLUB} code`,
    parts: [`Hello ${to.first_name},`, PURPOSES[purpose], { code }, { small: `The code works for ${MINUTES} minutes. If you did not ask for it, you can ignore this email.` }],
  }).catch(async (error) => {
    // Nobody has this code, so the next try may send a new one at once.
    await Code.deleteOne({ _id });
    throw error;
  });

  return WAIT_SECONDS;
}

/** Checks a code and uses it up when it is right. */
export async function redeemCode(purpose: Purpose, email: string, code: string) {
  // The try is counted before the check, so many guesses at the same moment cannot get past the limit.
  const found = await Code.findOneAndUpdate({ _id: idOf(purpose, email), expires_at: { $gt: new Date() }, tries: { $lt: MAX_TRIES } }, { $inc: { tries: 1 } }).lean();
  if (!found || !sameText(found.hash, hashOf(purpose, email, code))) return false;

  return (await Code.deleteOne({ _id: found._id, hash: found.hash })).deletedCount === 1;
}

/** For accounts that are deleted. */
export const forgetCodes = (emails: string[]) => Code.deleteMany({ _id: { $in: emails.flatMap((email) => (Object.keys(PURPOSES) as Purpose[]).map((purpose) => idOf(purpose, email))) } });
