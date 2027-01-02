import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, expect, test, vi } from 'vitest';
import { monthsAfter, today } from '@/shared/format';
import { unlock } from '@/server/crypto';
import { Order, Plan, SessionRequest } from '@/server/models';
import { startDays } from '@/server/website';
import { askForSession, signUp } from '@/site/actions';
import { Text } from '@/site/text';
import { fullRole, seedClub } from '../seed/club';
import { loginAs, makeParent, travel, wrong } from './club';
import { mails } from './mails';

let visit = 0;
const emails: Promise<unknown>[] = [];
vi.mock('next/headers', () => ({ headers: async () => new Headers({ 'x-forwarded-for': `10.2.0.${visit}` }) }));
vi.mock('next/server', async (original) => ({ ...(await original<object>()), after: (work: () => Promise<unknown>) => void emails.push(work()) }));

beforeEach(async () => {
  visit++;
  emails.length = 0;
  await seedClub();
});

/** An Admin with access to everything. */
const club = async () => loginAs(await makeParent({ role: 'admin', staff_role_id: (await fullRole())._id }));

type Answers = Record<string, string | string[] | undefined>;

/** Fills in a form of the website and sends it. */
async function send(action: typeof askForSession, answers: Answers) {
  const form = new FormData();
  for (const [name, value] of Object.entries(answers)) for (const each of [value ?? []].flat()) form.append(name, each);
  const answer = await action({}, form);
  await Promise.all(emails);
  return { ...answer, wrong: Object.keys(answer.errors ?? {}).sort() };
}

const SESSION = { programme: 'Junior tennis', experience: 'Some', days: ['Saturdays', 'Mondays'], first_name: ' Anna ', last_name: 'Smith', email: 'Anna@Example.com', mobile: '07700 900123', message: '', heard_from: '', website: '' };

test('a new player asks for a free session, and the club can answer the email', async () => {
  expect(await send(askForSession, SESSION)).toMatchObject({ sent: true });
  expect(await SessionRequest.find().lean()).toMatchObject([{ code: 'FRE-000001', first_name: 'Anna', email: 'anna@example.com', phone: '+447700900123', days: 'Mondays, Saturdays', message: null, status: 'new' }]);
  expect(mails).toMatchObject([
    { to: 'anna@example.com', subject: 'We have your free session request' },
    { to: 'tennisspelthorne@gmail.com', subject: 'Free session request from Anna Smith', replyTo: { name: 'Anna Smith', address: 'anna@example.com' } },
  ]);
  expect(mails[1].text).toContain('Phone: 07700 900123');
});

test('wrong answers are explained, and the right ones are kept', async () => {
  const answer = await send(askForSession, { ...SESSION, days: [], experience: undefined, email: 'anna@nowhere', mobile: '01784 555123', first_name: 'An7a' });
  expect(answer.wrong).toEqual(['days', 'email', 'experience', 'first_name', 'mobile']);
  expect(answer.errors?.days).toBe('Please choose at least one day.');
  expect(answer.values).toMatchObject({ programme: 'Junior tennis', last_name: 'Smith', email: 'anna@nowhere' });
  expect(await SessionRequest.countDocuments()).toBe(0);
  expect(mails).toHaveLength(0);
});

test('registered families are sent to the app', async () => {
  await makeParent({ email: 'alex@example.com', mobile: '+447700900111' });
  const byEmail = await send(askForSession, { ...SESSION, email: 'ALEX@example.com' });
  expect(byEmail.wrong).toEqual(['email', 'registered']);
  expect(byEmail.errors?.registered).toContain('Log in with a code');
  expect((await send(askForSession, { ...SESSION, mobile: '+44 7700 900111' })).wrong).toEqual(['mobile', 'registered']);
  expect(await SessionRequest.countDocuments()).toBe(0);
});

test('automatic form fillers and endless tries are stopped', async () => {
  expect(await send(askForSession, { ...SESSION, website: 'https://spam.example.com' })).toMatchObject({ sent: true });
  expect(await SessionRequest.countDocuments()).toBe(0);
  for (let time = 0; time < 6; time++) expect((await send(askForSession, { ...SESSION, experience: '' })).wrong).toEqual(['experience']);
  expect((await send(askForSession, SESSION)).message).toBe('Too many tries. Please wait a minute and try again.');
});

const MEMBERSHIP = {
  plan: 'junior-tots-plan', first_name: 'Ben', last_name: 'Smith', date_of_birth: monthsAfter(today(), -8 * 12), gender: 'male', school_year: 'Year 3', medical: 'Asthma',
  guardian_name: 'Anna Smith', email: 'anna@example.com', mobile: '07700 900123', home_phone: '', emergency_name: 'Pat Smith', emergency_phone: '01784 555123', starts_on: today(), marketing_consent: '1', terms: '1',
};

test('a membership is chosen without paying online', async () => {
  expect(await send(signUp, MEMBERSHIP)).toMatchObject({ sent: true });
  await Plan.updateOne({ slug: 'junior-tots-plan' }, { price_pence: 9900 });

  const order = await Order.findOne().orFail().lean();
  expect(order).toMatchObject({ code: 'ORD-000001', plan_name: 'Junior Tots Plan', price_pence: 4400, billing_type: 'monthly', status: 'requested', photo_consent: false, marketing_consent: true, lta_registration: false });
  expect(order.terms_version).toBeInstanceOf(Date);
  // Medical details cannot be read in the database, and they are never sent by email.
  expect(order.medical).not.toContain('Asthma');
  expect(unlock(order.medical)).toBe('Asthma');
  expect(mails.map(({ to, subject }) => [to, subject])).toEqual([
    ['anna@example.com', 'Your membership: Junior Tots Plan'],
    ['tennisspelthorne@gmail.com', 'New membership: Junior Tots Plan, Ben Smith'],
  ]);
  expect(mails.map(({ text }) => text).join()).not.toContain('Asthma');
  expect(mails[0].text).toContain('Nothing has been charged yet.');
});

test('a membership needs a parent for a child, a start date soon and the terms', async () => {
  const refused = async (changes: Answers) => (await send(signUp, { ...MEMBERSHIP, ...changes })).wrong;
  expect(await refused({ guardian_name: '' })).toEqual(['guardian_name']);
  expect(await refused({ starts_on: monthsAfter(today(), -1), terms: undefined, medical: ' ' })).toEqual(['medical', 'starts_on', 'terms']);
  expect(await refused({ starts_on: monthsAfter(today(), 3), date_of_birth: monthsAfter(today(), 1) })).toEqual(['date_of_birth', 'starts_on']);
  expect(await refused({ guardian_name: '', date_of_birth: monthsAfter(today(), -18 * 12) })).toEqual([]);

  await Plan.updateOne({ slug: 'junior-tots-plan' }, { is_active: false });
  expect((await send(signUp, MEMBERSHIP)).message).toBe('This plan is no longer on sale. Please choose another one.');
  expect(await Order.countDocuments()).toBe(1);

  travel('2027-12-31T12:00:00Z');
  expect(startDays()).toEqual({ first: '2027-12-31', last: '2028-02-29' });
});

test('the club follows up the memberships from the website', async () => {
  const admin = await club();
  await send(signUp, MEMBERSHIP);
  await send(signUp, { ...MEMBERSHIP, first_name: 'Zoe', plan: 'adult-plan' });

  const list = async (query = '') => (await admin.get(`/api/admin/orders${query}`)).json.data.map(({ name }: { name: string }) => name);
  expect(await list()).toEqual(['Zoe Smith', 'Ben Smith']);
  expect(await list('?search=junior+ben')).toEqual(['Ben Smith']);
  expect((await admin.get('/api/admin/dashboard')).json.data.orders_to_pay).toBe(2);

  const url = '/api/admin/orders/1';
  expect((await admin.get(url)).json.data).toMatchObject({ guardian_name: 'Anna Smith', medical: 'Asthma', status: 'requested' });
  expect(wrong(await admin.put(url, { status: 'gone' }))).toEqual(['status']);
  expect((await admin.put(url, { status: 'active' })).json.data.status).toBe('active');
  const paid = (await Order.findById(1).orFail().lean()).paid_at;
  expect(paid).toBeInstanceOf(Date);
  await admin.put(url, { status: 'active' });
  expect((await Order.findById(1).orFail().lean()).paid_at).toEqual(paid);
  expect(await list('?status=requested')).toEqual(['Zoe Smith']);
});

test('deleting a family also deletes what it sent on the website', async () => {
  const admin = await club();
  await send(askForSession, SESSION);
  await send(signUp, MEMBERSHIP);
  await send(signUp, { ...MEMBERSHIP, email: 'somebody.else@example.com' });
  const parent = await makeParent({ email: 'anna@example.com', mobile: '+447700900123' });
  expect((await admin.delete(`/api/admin/parents/${parent._id}`)).status).toBe(200);
  expect(await SessionRequest.countDocuments()).toBe(0);
  expect((await Order.find().lean()).map(({ email }) => email)).toEqual(['somebody.else@example.com']);
});

test('the texts from the Admin Panel get headings, lists and links, and no HTML of their own', () => {
  const body = 'Hello <b>\n\nRules\nRead:\n- One\n- Mail a@b.co\nEnd.';
  expect(renderToStaticMarkup(createElement(Text, { body }))).toBe('<p>Hello &lt;b&gt;</p><h2>Rules</h2><p>Read:</p><ul><li>One</li><li>Mail <a href="mailto:a@b.co">a@b.co</a></li></ul><p>End.</p>');
});
