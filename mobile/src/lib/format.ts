import type { Gender } from '../types';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2018-05-14" becomes "14 May 2018". Done by hand so the phone's time zone cannot shift a birthday. */
export function longDate(iso: string) {
  const [year, month, day] = iso.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** Numbers are stored as +447700900123 and shown the way people in the UK write them. */
export const phone = (number: string | null) =>
  number?.startsWith('+44') ? `0${number.slice(3)}`.replace(/^(\d{5})(\d+)$/, '$1 $2') : (number ?? '');

export const genders: Record<Gender, string> = { female: 'Girl or woman', male: 'Boy or man', other: 'Other', not_said: 'Prefer not to say' };

export function greeting(hour = new Date().getHours()) {
  if (hour < 12) return 'Good morning';
  return hour < 18 ? 'Good afternoon' : 'Good evening';
}

export const initials = (first: string, last: string) => `${first[0] ?? ''}${last[0] ?? ''}`.toUpperCase();

/** Whole years since a birthday, or null when the date does not exist or is not in the past. */
export function age(iso: string, today = new Date()) {
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  if (year < 1900 || date.getMonth() !== month - 1 || date.getDate() !== day || date > today) return null;
  const hadBirthday = today.getMonth() > month - 1 || (today.getMonth() === month - 1 && today.getDate() >= day);
  return today.getFullYear() - year - (hadBirthday ? 0 : 1);
}
