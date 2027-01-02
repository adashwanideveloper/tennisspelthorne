import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';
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

const lockKey = () => createHash('sha256').update(`lock ${env.secret}`).digest();

/** For medical notes: they can only be read with APP_SECRET, not by opening the database. */
export function lock(text: string) {
  const start = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', lockKey(), start);
  const parts = [start, cipher.update(text, 'utf8'), cipher.final()];
  return ['locked', ...[parts[0], cipher.getAuthTag(), Buffer.concat(parts.slice(1))].map((part) => part.toString('base64url'))].join('.');
}

export function unlock(stored: string) {
  const [mark, start, proof, text] = stored.split('.');
  // Demo data is not locked, because every computer has its own APP_SECRET.
  if (mark !== 'locked' || text === undefined) return stored;
  try {
    const decipher = createDecipheriv('aes-256-gcm', lockKey(), Buffer.from(start, 'base64url')).setAuthTag(Buffer.from(proof, 'base64url'));
    return decipher.update(text, 'base64url', 'utf8') + decipher.final('utf8');
  } catch {
    return 'Not readable: this server has a different APP_SECRET than the one that saved it.';
  }
}
