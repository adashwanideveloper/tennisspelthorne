import { isEmail, isName, isPhone, isPostcode, WRONG } from './checks';

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const NAMES = ['first_name', 'last_name', 'guardian_name', 'emergency_name'];

/** What is wrong with one answer in a form, or null. The server uses the same rules and checks again. */
export function problemWith(field: Field): string | null {
  const value = field.value.trim();
  if (field.type === 'hidden' || !field.name) return null;
  if (field.type === 'checkbox') return field.validity.valueMissing ? 'Please tick this box to continue.' : null;
  if (field.type === 'radio') return field.validity.valueMissing ? 'Please choose one.' : null;
  if (!value) return field.validity.badInput ? 'Enter a valid value.' : field.required ? (field instanceof HTMLSelectElement ? 'Please choose one.' : 'Please fill this in.') : null;

  if (field.type === 'email') return isEmail(value) ? null : WRONG.email;
  if (field.type === 'tel') return isPhone(value, field.name === 'mobile') ? null : field.name === 'mobile' ? WRONG.mobile : WRONG.phone;
  if (field.name === 'postcode') return isPostcode(value) ? null : WRONG.postcode;
  if (NAMES.includes(field.name)) return isName(value) ? null : WRONG.name;

  const { minLength = 0, min, max } = field as HTMLInputElement;
  // A field can bring its own text, for example for a date.
  if (!field.validity.valid && field.dataset.wrong) return field.dataset.wrong;
  if (value.length < minLength) return `Use at least ${minLength} characters.`;
  if (field.type === 'password') return null;
  if (field.validity.rangeUnderflow) return field.type === 'date' ? 'This date is too early.' : `Enter ${min} or more.`;
  if (field.validity.rangeOverflow) return field.type === 'date' ? 'This date is too late.' : `Enter ${max} or less.`;
  return field.validity.valid ? null : 'Enter a valid value.';
}
