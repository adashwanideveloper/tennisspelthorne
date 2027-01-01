/** The rules for names, emails, phone numbers and postcodes. The forms and the server use the same ones. */
export const WRONG = {
  name: 'Use letters only, for example Anna-Marie.',
  email: 'Enter a valid email address, for example name@example.com.',
  mobile: 'Enter a valid mobile number, for example 07700 900123.',
  phone: 'Enter a valid phone number, for example 01784 555123.',
  postcode: 'Enter a valid postcode, for example TW15 3SJ.',
};

/** A name in any language: letters, with spaces, dots, dashes and apostrophes between them. */
export const isName = (value: string) => /^\p{L}[\p{L}\p{M} '’.-]*$/u.test(value);

export const isEmail = (value: string) =>
  /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(value);

export const isPostcode = (value: string) => /^[a-z]{1,2}\d[a-z\d]? ?\d[a-z]{2}$/i.test(value);

/** UK numbers have ten digits after the 0, and mobiles start with 07. Other countries need + and their code. */
export function isPhone(value: string, mobile = false) {
  if (!/^\+?[0-9 ()-]{7,30}$/.test(value.trim())) return false;
  const number = storedPhone(value);
  if (number.startsWith('+44')) return (mobile ? /^\+447\d{9}$/ : /^\+44[1-9]\d{9}$/).test(number);
  return /^(\+|00)/.test(value.trim()) && /^\+[1-9]\d{7,14}$/.test(number);
}

/** "07700 900123" and "+44 (0)7700 900123" are both stored as +447700900123, so the same number is always recognised. */
export function storedPhone(value: string) {
  const digits = value.replace(/[^0-9+]/g, '').replace(/^(\+|00)440/, '+44');
  if (digits.startsWith('+')) return digits;
  if (digits.startsWith('00')) return `+${digits.slice(2)}`;
  return digits.startsWith('0') ? `+44${digits.slice(1)}` : `+${digits}`;
}
