/** Fixed details of the website. The texts, prices and contact details are edited in the Admin Panel. */

/** The company behind the club, as it is registered. */
export const COMPANY = 'Community Tennis Ltd';

/** Courts are booked on the website of the LTA. */
export const COURTS = 'https://clubspark.lta.org.uk/tennisspelthorne';

export const SOCIAL = [
  ['Instagram', 'https://www.instagram.com/Tennisspelthorne/'],
  ['Facebook', 'https://www.facebook.com/tennisspelthorne'],
];

/** Where every "Book a free session" button leads. */
export const FREE_SESSION = '/group-coaching#free-session';
export const OUR_APP = '/#app';

export const mapsLink = (place: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
