type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** UK numbers have ten digits after the 0, and mobiles start with 07. Other countries need + and their code. */
function isPhone(value: string, mobile: boolean) {
  if (!/^\+?[0-9 ()-]{7,30}$/.test(value)) return false;
  const digits = value.replace(/[^0-9+]/g, '').replace(/^(\+|00)440/, '+44').replace(/^00/, '+').replace(/^0/, '+44');
  if (digits.startsWith('+44')) return (mobile ? /^\+447\d{9}$/ : /^\+44[1-9]\d{9}$/).test(digits);
  return /^\+[1-9]\d{7,14}$/.test(digits);
}

const NAMES = ['first_name', 'last_name', 'emergency_name'];

/** What is wrong with one answer in a form, or null. The server has the same rules (backend/app/Rules) and checks again. */
export function problemWith(field: Field): string | null {
  const value = field.value.trim();
  if (field.type === 'checkbox' || field.type === 'hidden' || !field.name) return null;
  if (field.type === 'radio') return field.validity.valueMissing ? 'Please choose one.' : null;
  if (!value) return field.validity.badInput ? 'Enter a valid value.' : field.required ? (field instanceof HTMLSelectElement ? 'Please choose one.' : 'Please fill this in.') : null;
  if (field.type === 'email') return /^[^@\s]+@[^@\s]+\.[^@\s.]{2,}$/.test(value) ? null : 'Enter a valid email address, for example name@example.com.';
  if (field.type === 'tel') return isPhone(value, field.name === 'mobile') ? null : `Enter a valid ${field.name === 'mobile' ? 'mobile' : 'phone'} number, for example 07700 900123.`;
  if (field.name === 'postcode') return /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i.test(value) ? null : 'Enter a valid postcode, for example TW15 3SJ.';
  if (NAMES.includes(field.name)) return /^\p{L}[\p{L}\p{M} '’.-]*$/u.test(value) ? null : 'Use letters only, for example Anna-Marie.';
  const { minLength = 0 } = field as HTMLInputElement;
  if (value.length < minLength) return `Use at least ${minLength} characters.`;
  if (field.type === 'password') return null;
  const { min, max } = field as HTMLInputElement;
  if (field.validity.rangeUnderflow) return field.type === 'date' ? 'This date is too early.' : `Enter ${min} or more.`;
  if (field.validity.rangeOverflow) return field.type === 'date' ? 'This date is too late.' : `Enter ${max} or less.`;
  return field.validity.valid ? null : 'Enter a valid value.';
}
