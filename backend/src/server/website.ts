import { z } from 'zod';
import { isName, WRONG } from '@/shared/checks';
import { ageOn, date as shownDay, money, monthsAfter, period, phone as shownPhone, today } from '@/shared/format';
import { DAYS, EXPERIENCE, GENDERS, PROGRAMMES } from '@/shared/types';
import { registeredFamily, termsVersion } from './accounts';
import { contact } from './club';
import { lock } from './crypto';
import { env } from './env';
import { Refused } from './errors';
import { tryToSendMail, type Part } from './mail';
import { Order, SessionRequest, type Plan } from './models';
import { nameOf } from './people';
import { check, dateOfBirth, day, email, mobile, optional, personName, phone, text } from './rules';

/* The two forms of the website: asking for a free session, and choosing a membership. */

const freeSession = z.object({
  programme: z.enum(PROGRAMMES, 'Please choose what you are interested in.'),
  experience: z.enum(EXPERIENCE, 'Please choose one.'),
  days: z.array(z.enum(DAYS)).min(1, 'Please choose at least one day.'),
  first_name: personName('first name'),
  last_name: personName('last name'),
  email,
  mobile,
  message: optional(text('message', 1000)),
  heard_from: optional(text('answer', 255)),
});

/** Free sessions are for new players. Registered families are sent to the app. */
export async function requestSession(values: unknown) {
  const { mobile, days, ...answers } = check(freeSession, values);

  const family = await registeredFamily(answers.email, mobile);
  if (family) {
    const [field, word] = family.email === answers.email ? ['email', 'email'] : ['mobile', 'mobile number'];
    throw new Refused({
      registered: `You are already registered, so you do not need this form. Please use our app: choose "Log in with a code" and enter your ${word}. You need no password.`,
      [field]: `This ${word} is already registered.`,
    });
  }

  return (await SessionRequest.create({ ...answers, phone: mobile, days: DAYS.filter((each) => days.includes(each)).join(', ') })).toObject();
}

/** The emails to the new player and to the club. The request is saved by then, so a problem with them is not shown. */
export async function tellAboutSession(request: SessionRequest) {
  const facts: [string, string][] = [
    ['Reference', request.code],
    ['Session', request.programme],
    ['Experience', request.experience],
    ['Convenient days', request.days],
    ['Phone', shownPhone(request.phone)],
    ['Email', request.email],
  ];
  const message = request.message ? [request.message] : [];

  await tellBoth({ name: nameOf(request), address: request.email }, {
    subject: 'We have your free session request',
    parts: [`Hello ${request.first_name},`, 'Thank you for asking about a free session. We will contact you to agree a day and time.', { facts }, ...message],
  }, {
    subject: `Free session request from ${nameOf(request)}`,
    parts: [`${nameOf(request)} asked for a free session on the website.`, { facts: request.heard_from ? [...facts, ['Heard about us', request.heard_from]] : facts }, ...message],
  });
}

const MONTHS_AHEAD = 2;
/** The first and the last day on which a membership from the website can start. */
export const startDays = () => ({ first: today(), last: monthsAfter(today(), MONTHS_AHEAD) });

/** A box that is not ticked is not sent at all. */
const ticked = z.stringbool().default(false);
const WRONG_START = 'Please choose a day from today up to two months ahead.';

const membership = ({ isChild }: { isChild: boolean }) =>
  z.object({
    first_name: personName('first name'),
    last_name: personName('last name'),
    date_of_birth: dateOfBirth('Enter a valid date in the past.'),
    gender: z.enum(GENDERS, 'Please choose one.'),
    school_year: optional(text('school year', 40)),
    guardian_name: isChild ? z.string('The player is under 18, so please give the name of a parent or guardian.').max(120, 'Keep the name under 120 characters.').refine(isName, WRONG.name) : optional(personName('name', 120)),
    email,
    mobile,
    home_phone: optional(phone('home phone')),
    emergency_name: personName('emergency contact name', 120),
    emergency_phone: phone('emergency contact phone'),
    medical: z.string('If there are no medical conditions, please enter none.').max(1000, 'Keep this under 1000 characters.'),
    starts_on: day('start date').refine((value) => value >= startDays().first && value <= startDays().last, WRONG_START),
    photo_consent: ticked,
    marketing_consent: ticked,
    lta_registration: ticked,
    terms: z.literal('1', 'Please tick this box to continue.'),
  });

/** Nothing is charged here. The club contacts the person to arrange the payment. */
export async function chooseMembership(plan: Plan, values: Record<string, unknown>) {
  const born = dateOfBirth().safeParse(values.date_of_birth);
  const { mobile, medical, terms: _, ...answers } = check(membership({ isChild: born.success && ageOn(today(), born.data) < 18 }), values);

  const order = await Order.create({
    ...answers,
    phone: mobile,
    medical: lock(medical),
    plan_id: plan._id,
    plan_name: plan.name,
    price_pence: plan.price_pence,
    billing_type: plan.billing_type,
    terms_accepted_at: new Date(),
    terms_version: await termsVersion(),
  });
  return order.toObject();
}

export async function tellAboutMembership(order: Order) {
  const name = order.guardian_name ?? nameOf(order);
  const facts: [string, string][] = [
    ['Membership', order.plan_name],
    ['Price', `${money(order.price_pence)} ${period[order.billing_type]}`],
    ['Start', shownDay(order.starts_on)],
    ['Player', nameOf(order)],
    ['Reference', order.code],
  ];

  await tellBoth({ name, address: order.email }, {
    subject: `Your membership: ${order.plan_name}`,
    parts: [
      `Hello ${name},`,
      'Thank you for choosing a membership. We will contact you to arrange the payment. Nothing has been charged yet.',
      { facts },
      'To change or cancel your membership, reply to this email or read how it works:',
      { link: ['Refunds and cancellation', `${env.url}/refund-policy`] },
    ],
  }, {
    subject: `New membership: ${order.plan_name}, ${nameOf(order)}`,
    parts: [`${nameOf(order)} asked for a membership on the website.`, { facts: [...facts, ['Phone', shownPhone(order.phone)], ['Email', order.email]] }],
  });
}

type Email = { subject: string; parts: Part[] };

/** One email to the person who filled in the form, and one to the club, which can answer it directly. */
async function tellBoth(person: { name: string; address: string }, toPerson: Email, toClub: Email) {
  const { email: club } = await contact();
  await Promise.all([tryToSendMail({ to: person.address, ...toPerson }), club && tryToSendMail({ to: club, replyTo: person, ...toClub })]);
}
