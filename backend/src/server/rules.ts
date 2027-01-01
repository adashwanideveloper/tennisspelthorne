import { z } from 'zod';
import { isEmail, isName, isPhone, isPostcode, storedPhone, WRONG } from '@/shared/checks';
import { today, yearsBefore } from '@/shared/format';
import { GENDERS } from '@/shared/types';
import { Refused } from './errors';

/* The building blocks of every form. They turn a text into the way it is stored and say in plain words what is wrong. */

const missing = (label: string) => `Please fill in the ${label}.`;
export const text = (label: string, max: number) => z.string(missing(label)).max(max, `Keep the ${label} under ${max} characters.`);
/** An empty field is stored as null, and a field that was not sent stays as it is. */
export const optional = <T extends z.ZodType>(rule: T) => rule.nullish();

export const personName = (label: string, max = 80) => text(label, max).refine(isName, WRONG.name);
export const email = text('email address', 255).refine(isEmail, WRONG.email).toLowerCase();
export const mobile = text('mobile number', 30).refine((value) => isPhone(value, true), WRONG.mobile).transform(storedPhone);
export const phone = (label: string) => text(label, 30).refine((value) => isPhone(value), WRONG.phone).transform(storedPhone);
export const newPassword = (min = 8) => z.string(missing('password')).min(min, `Use at least ${min} characters.`).max(200, 'Keep the password under 200 characters.');
export const sixDigits = (message = 'Enter the six numbers of the code.') => z.string(message).regex(/^\d{6}$/, message);

/** Numbers from a form arrive as text. */
export const number = (label: string, min: number, max: number) =>
  z.preprocess(
    (value) => (typeof value === 'string' && /^-?\d+$/.test(value) ? Number(value) : value),
    z.int({ error: ({ input }) => (input == null ? missing(label) : 'Enter a whole number.') }).min(min, `Enter ${min} or more.`).max(max, `Enter ${max} or less.`),
  );

/** 2018-05-31, and only days that exist. */
export const day = (label: string) =>
  z.string(missing(label)).refine((value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value), { error: 'Enter a valid date.', abort: true });

export const dateOfBirth = (message = 'The date of birth must be in the past.') =>
  day('date of birth')
    .refine((value) => value < today(), message)
    .refine((value) => value > yearsBefore(today(), 120), 'Enter a valid date.');

/** Parents and coaches. */
export const person = { first_name: personName('first name'), last_name: personName('last name'), email, mobile };

export const address = {
  telephone: optional(phone('telephone number')),
  address_line_1: optional(text('address', 120)),
  address_line_2: optional(text('address', 120)),
  town: optional(text('town', 80)),
  county: optional(text('county', 80)),
  postcode: optional(text('postcode', 12).refine(isPostcode, WRONG.postcode).toUpperCase()),
};

/** The form of a player is the same in the app and the Admin Panel. */
export const player = z.object({
  first_name: personName('first name'),
  last_name: personName('last name'),
  date_of_birth: dateOfBirth(),
  gender: z.enum(GENDERS, 'Please choose a gender.'),
  sport_id: z.preprocess(Number, z.int('Please choose a sport.').positive('Please choose a sport.')),
  location_id: z.preprocess(Number, z.int('Please choose a location.').positive('Please choose a location.')),
  experience: optional(text('experience', 500)),
  emergency_name: personName('emergency contact name', 120),
  emergency_relationship: optional(text('relationship', 60)),
  emergency_phone: phone('emergency contact phone'),
});

/** What only the club fills in. */
export const adminPlayer = player.extend({
  school_year: optional(text('school year', 40)),
  legacy_membership_number: optional(text('membership number', 60)),
  notes: optional(text('notes', 2000)),
});

export const isActive = z.object({ is_active: z.boolean('Please choose on or off.') });

/** The checked values, or an error with the first problem of each field. */
export function check<T extends z.ZodType>(rules: T, values: unknown): z.output<T> {
  const result = rules.safeParse(values);
  if (result.success) return result.data;

  const fields: Record<string, string> = {};
  for (const { path, message } of result.error.issues) fields[String(path[0] ?? 'form')] ??= message;
  throw new Refused(fields);
}
