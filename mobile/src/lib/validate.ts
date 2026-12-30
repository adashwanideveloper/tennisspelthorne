import { age } from './format';

/** Checks one answer. Returns what is wrong, or undefined when it is fine. The server has the same rules (backend/app/Rules). */
export type Check = (value: string, all: Record<string, string>) => string | undefined;

/** Adds a check to a field that may stay empty. */
export const optional = (check: Check): Check => (value, all) => (value.trim() ? check(value, all) : undefined);

export const filled = (message: string): Check => (value) => (value.trim() ? undefined : message);

const NAME = /^\p{L}[\p{L}\p{M} '’.-]*$/u;
export const name = (what: string): Check => (value) => {
  const text = value.trim();
  if (!text) return `Please fill in the ${what}.`;
  return NAME.test(text) ? undefined : 'Use letters only, for example Anna-Marie.';
};

export const isEmail = (value: string) => /^[^@\s]+@[^@\s]+\.[^@\s.]{2,}$/.test(value.trim());
export const email: Check = (value) =>
  !value.trim() ? 'Please fill in your email.' : isEmail(value) ? undefined : 'Enter a valid email, for example name@example.com.';

/** UK numbers have ten digits after the 0, and mobiles start with 07. Other countries need + and their code. */
function isPhone(value: string, mobile: boolean) {
  const text = value.trim();
  if (!/^\+?[0-9 ()-]{7,30}$/.test(text)) return false;
  const digits = text.replace(/[^0-9+]/g, '').replace(/^(\+|00)440/, '+44').replace(/^00/, '+').replace(/^0/, '+44');
  if (digits.startsWith('+44')) return (mobile ? /^\+447\d{9}$/ : /^\+44[1-9]\d{9}$/).test(digits);
  return /^\+[1-9]\d{7,14}$/.test(digits);
}
export const mobile: Check = (value) =>
  !value.trim() ? 'Please fill in your mobile number.' : isPhone(value, true) ? undefined : 'Enter a valid mobile number, for example 07700 900123.';
export const phoneNumber: Check = (value) =>
  !value.trim() ? 'Please fill in the phone number.' : isPhone(value, false) ? undefined : 'Enter a valid phone number, for example 07700 900123.';

export const postcode: Check = (value) => (/^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i.test(value.trim()) ? undefined : 'For example TW15 3SJ.');

export const newPassword: Check = (value) => (!value ? 'Please choose a password.' : value.length < 8 ? `Use at least 8 characters. You have ${value.length}.` : undefined);

export const birthday: Check = (value) => (!value ? 'Please fill in the date of birth.' : age(value) === null ? 'Enter a valid date in the past, for example 14 / 05 / 2018.' : undefined);
