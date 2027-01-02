import type { BillingType, Gender, Plan } from './types';

const TIMEZONE = 'Europe/London';

/* Moments, shown in the time of the club. */
export const date = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TIMEZONE });
/** A day with its time: "1 Jan 2027, 14:05". */
export const moment = (iso: string) => `${date(iso)}, ${new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TIMEZONE })}`;

/* Days without a time, written as 2027-01-31. */
/** Today at the club, wherever this computer or server is. */
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: TIMEZONE });
/** The same day some years earlier. */
export const yearsBefore = (day: string, years: number) => `${String(Number(day.slice(0, 4)) - years).padStart(4, '0')}${day.slice(4)}`;
/** The same day some months later, or the last day of a shorter month. */
export function monthsAfter(day: string, months: number) {
  const [year, month, date] = day.split('-').map(Number);
  const last = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + months, Math.min(date, last))).toISOString().slice(0, 10);
}
export const ageOn = (day: string, birth: string) => Number(day.slice(0, 4)) - Number(birth.slice(0, 4)) - (day.slice(5) < birth.slice(5) ? 1 : 0);

/** The moment when a day starts at the club, in summer and in winter time. */
export function startOfDay(day: string) {
  const midnight = new Date(`${day}T00:00:00Z`);
  const hours = Number(midnight.toLocaleTimeString('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: TIMEZONE }));
  return new Date(midnight.getTime() - hours * 3_600_000);
}

/** Numbers are stored as +447700900123 and shown the way people in the UK write them. */
export const phone = (number: string | null) =>
  number?.startsWith('+44') ? `0${number.slice(3)}`.replace(/^(\d{5})(\d+)$/, '$1 $2') : (number ?? '');

/** Keeps the two halves of a postcode on the same line. */
export const wholePostcode = (address: string) => address.replace(/ (?=\d[A-Z]{2}\b)/g, '\u00a0');

/** 4400 becomes "£44", 4450 becomes "£44.50". */
export const money = (pence: number) =>
  (pence / 100).toLocaleString('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: pence % 100 === 0 ? 0 : 2 });

/** What comes after the price: "£44 a month". */
export const period: Record<BillingType, string> = { one_time: 'one payment', monthly: 'a month', quarterly: 'every 3 months', yearly: 'a year' };
export const billing: Record<BillingType, string> = { one_time: 'One-time payment', monthly: 'Every month', quarterly: 'Every 3 months', yearly: 'Every year' };
export const validity = (plan: Pick<Plan, 'validity_count' | 'validity_unit'>) => `${plan.validity_count} ${plan.validity_unit}${plan.validity_count === 1 ? '' : 's'}`;

export const genders: Record<Gender, string> = { female: 'Girl or woman', male: 'Boy or man', other: 'Other', not_said: 'Prefer not to say' };

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((word) => word[0])
    .filter((_, index, all) => index === 0 || index === all.length - 1)
    .join('')
    .toUpperCase();
