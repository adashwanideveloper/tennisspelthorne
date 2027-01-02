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

/** Keeps the two halves of a postcode on the same line. */
export const wholePostcode = (address: string) => address.replace(/ (?=\d[A-Z]{2}\b)/g, '\u00a0');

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

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const utc = (iso: string) => new Date(`${iso}T12:00:00Z`);

/* Dates at the club, written as "2027-01-31". Read as UTC, so the phone's time zone cannot shift them. */
export const weekday = (iso: string) => DAYS[utc(iso).getUTCDay()];
export const month = (iso: string) => MONTHS[Number(iso.slice(5, 7)) - 1];
export const dayNumber = (iso: string) => Number(iso.slice(8, 10));
export const addDays = (iso: string, days: number) => new Date(utc(iso).getTime() + days * 86_400_000).toISOString().slice(0, 10);
/** "Monday 4 January" */
export const dayName = (iso: string) => `${weekday(iso)} ${dayNumber(iso)} ${month(iso)}`;
/** "30 Jan 2027" */
export const shortDate = (iso: string) => `${dayNumber(iso)} ${month(iso).slice(0, 3)} ${iso.slice(0, 4)}`;
/** "Mon 4 Jan" */
export const shortDay = (iso: string) => `${weekday(iso).slice(0, 3)} ${dayNumber(iso)} ${month(iso).slice(0, 3)}`;

/** "2 hours ago", for messages. */
export function ago(moment: string, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now - new Date(moment).getTime()) / 60_000));
  const show = (count: number, unit: string) => `${count} ${unit}${count === 1 ? '' : 's'} ago`;
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return show(minutes, 'minute');
  if (minutes < 1440) return show(Math.round(minutes / 60), 'hour');
  return minutes < 43_200 ? show(Math.round(minutes / 1440), 'day') : longDate(moment.slice(0, 10));
}

/** 24 becomes "1 day". */
export const hours = (count: number) => (count >= 24 && count % 24 === 0 ? (count === 24 ? '1 day' : `${count / 24} days`) : count === 1 ? '1 hour' : `${count} hours`);
