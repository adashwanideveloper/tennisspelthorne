import type { BillingType, Gender, Plan } from './types';

export const date = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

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
