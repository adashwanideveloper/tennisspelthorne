import { createHash, createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
import { env } from './env';

const COST = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

const stretch = (password: string, salt: string) =>
  new Promise<Buffer>((resolve, reject) => scrypt(password.normalize('NFKC'), salt, 32, COST, (error, key) => (error ? reject(error) : resolve(key))));

/** Passwords are never stored themselves, only this. */
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('base64url');
  return `scrypt.${salt}.${(await stretch(password, salt)).toString('base64url')}`;
}

/** Without a stored password this takes just as long, so nobody can measure which accounts exist. */
export async function passwordFits(password: string, stored: string | null | undefined) {
  const [, salt = 'none', hash = ''] = (stored ?? '').split('.');
  const key = await stretch(password, salt);
  return sameText(key.toString('base64url'), hash);
}

export const randomToken = () => randomBytes(32).toString('base64url');
export const sixNumbers = () => String(randomInt(100_000, 1_000_000));
export const fingerprint = (text: string) => createHash('sha256').update(text).digest('hex');

/** Nobody can make this without APP_SECRET. */
export const sign = (text: string) => createHmac('sha256', env.secret).update(text).digest('base64url');

/** Compares without giving away how many letters were right. */
export function sameText(a: string, b: string) {
  const [one, two] = [Buffer.from(a), Buffer.from(b)];
  return one.length === two.length && timingSafeEqual(one, two);
}
