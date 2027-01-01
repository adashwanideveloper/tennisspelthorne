import type { BillingType, Gender, Plan } from './types';

export const date = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** A day with its time: "1 Jan 2027, 14:05". */
export const moment = (iso: string) => `${date(iso)}, ${new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;

/** Numbers are stored as +447700900123 and shown the way people in the UK write them. */
export const phone = (number: string | null) =>
  number?.startsWith('+44') ? `0${number.slice(3)}`.replace(/^(\d{5})(\d+)$/, '$1 $2') : (number ?? '');

export const money = (pence: number) =>
  (pence / 100).toLocaleString('en-GB', { style: 'currency', currency: 'GBP', minimumFractionDigits: pence % 100 === 0 ? 0 : 2 });

export const genders: Record<Gender, string> = { female: 'Girl or woman', male: 'Boy or man', other: 'Other', not_said: 'Prefer not to say' };

export const billing: Record<BillingType, string> = { one_time: 'One-time payment', monthly: 'Every month', quarterly: 'Every 3 months', yearly: 'Every year' };

export const validity = (plan: Plan) => `${plan.validity_count} ${plan.validity_unit}${plan.validity_count === 1 ? '' : 's'}`;

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((word) => word[0])
    .filter((_, index, all) => index === 0 || index === all.length - 1)
    .join('')
    .toUpperCase();

/* Days without a time, written as 2027-01-31. Noon keeps them on the same day in every time zone. */
export const day = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: iso.slice(0, 4) === today().slice(0, 4) ? undefined : 'numeric' });
/** Today at the club, wherever this computer is. */
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/London' });
export const addDays = (iso: string, days: number) => {
  const date = new Date(`${iso}T12:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};
export const monday = (iso: string) => addDays(iso, -((new Date(`${iso}T12:00Z`).getUTCDay() + 6) % 7));
