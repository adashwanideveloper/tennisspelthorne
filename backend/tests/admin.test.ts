import { beforeEach, describe, expect, test } from 'vitest';
import { Plan, Player, Token, User } from '@/server/models';
import { seedClub } from '../seed/club';
import { seedDemo } from '../seed/demo';
import { guest, loginAs, withCookie, wrong } from './club';
import { mails } from './mails';

const ADMIN = { email: 'dev.ashwanitiwari@gmail.com', password: '123456789' };
let admin: Awaited<ReturnType<typeof loginAs>>;

beforeEach(async () => {
  await seedClub();
  await seedDemo();
  admin = await loginAs(await person(ADMIN.email));
});

const person = (email: string) => User.findOne({ email }).orFail().lean<User>();
const secretIn = (answer: { headers: Headers }) => /spelthorne_admin=([^;]*)/.exec(answer.headers.get('set-cookie') ?? '')?.[1] ?? '';

describe('logging in', () => {
  test('an Admin logs in with a cookie that scripts cannot read, and out again', async () => {
    const answer = await guest.post('/api/admin/login', { ...ADMIN, email: 'Dev.AshwaniTiwari@gmail.com' });
    expect(answer.status).toBe(200);
    expect(answer.headers.get('set-cookie')).toMatch(/^spelthorne_admin=.+; Path=\/; Max-Age=43200; HttpOnly; SameSite=Lax$/);

    const browser = withCookie(secretIn(answer));
    expect((await browser.get('/api/admin/dashboard')).status).toBe(200);
    expect((await browser.post('/api/admin/logout')).headers.get('set-cookie')).toContain('Max-Age=0');
    expect((await browser.get('/api/admin/dashboard')).status).toBe(401);
  });

  test('over https the cookie is never sent without encryption', async () => {
    const answer = await withCookie('', { 'x-forwarded-proto': 'https' }).post('/api/admin/login', ADMIN);
    expect(answer.headers.get('set-cookie')).toMatch(/; Secure$/);
  });

  test('families, coaches and wrong passwords are refused', async () => {
    for (const login of [{ email: 'alex.morgan@example.com', password: 'password' }, { email: 'rachel.stone@example.com', password: 'password' }, { ...ADMIN, password: 'wrong' }]) {
      expect(wrong(await guest.post('/api/admin/login', login))).toEqual(['email']);
    }
  });

  test('another website cannot use the login of an Admin', async () => {
    const secret = /=(.+)/.exec(`x=${secretIn(await guest.post('/api/admin/login', ADMIN))}`)![1];
    const evil = withCookie(secret, { origin: 'https://evil.example' });
    expect(await evil.post('/api/admin/sports', { name: 'Golf' })).toMatchObject({ status: 403, json: { code: 'forbidden' } });
    expect((await withCookie(secret).post('/api/admin/sports', { name: 'Padel' })).status).toBe(201);
  });
});

test('the numbers of the dashboard fit the data', async () => {
  const { data } = (await admin.get('/api/admin/dashboard')).json;
  const active = await Player.countDocuments({ is_active: true });
  expect(data).toMatchObject({ people: { parents: { active: 12 }, players: { active } }, coaches: { active: 4, inactive: 0 }, plans: { active: 5, inactive: 0 }, new_requests: 1 });
  expect(data.people.age_groups.reduce((sum: number, { count }: { count: number }) => sum + count, 0)).toBe(active);
  expect(data.people.newest.map(({ name }: { name: string }) => name)).toContain('Leo Morgan');
});

describe('parents', () => {
  const found = async (query: string) => (await admin.get(`/api/admin/parents?${query}`)).json;

  test('can be searched and filtered', async () => {
    expect((await found('search=alex+morgan')).data).toMatchObject([{ name: 'Alex Morgan', players_count: 2 }]);
    expect((await found('search=PAR-000001')).data).toHaveLength(1);
    expect((await found('search=zara')).data).toMatchObject([{ last_name: 'Okafor' }]);
    expect((await found('search=07700+900100')).data).toMatchObject([{ name: 'Alex Morgan' }]);
    expect((await found('search=.*')).data).toHaveLength(0);
    expect((await found('status=inactive')).data).toMatchObject([{ status: 'Deactivated' }]);
    expect((await found('status=unverified')).data).toMatchObject([{ name: 'Billie Ford', status: 'Not verified' }]);

    const second = await found('per_page=5&page=2');
    expect(second.data).toHaveLength(5);
    expect(second.meta).toEqual({ current_page: 2, last_page: 3, total: 13, from: 6, to: 10 });
    expect((await admin.get('/api/admin/parents?per_page=100000')).status).toBe(422);
  });

  test('a parent is added and invited by email', async () => {
    const form = { first_name: 'Nina', last_name: 'Field', email: 'nina@example.com', mobile: '07700 900777', town: 'Ashford', send_invite: true };
    const answer = await admin.post('/api/admin/parents', form);
    expect(answer).toMatchObject({ status: 201, json: { data: { status: 'Not verified', town: 'Ashford', players: [] } } });
    expect(mails).toMatchObject([{ to: 'nina@example.com' }]);
    expect(mails[0].text).toContain('Log in with a code');

    expect(wrong(await admin.post('/api/admin/parents', form))).toEqual(['email', 'mobile']);
    expect((await admin.put(`/api/admin/parents/${answer.json.data.id}`, { ...form, first_name: 'Nia' })).json.data.name).toBe('Nia Field');
  });

  test('switching a parent off ends all logins, and the parent can be switched on again', async () => {
    const parent = await person('alex.morgan@example.com');
    await loginAs(parent);
    const login = () => guest.post('/api/auth/login', { login: parent.email, password: 'password' });
    const url = `/api/admin/parents/${parent._id}/status`;

    const off = await admin.patch(url, { is_active: false });
    expect(off.json.data).toMatchObject({ status: 'Deactivated', players: [{}, {}] });
    expect(await Token.countDocuments({ user_id: parent._id })).toBe(0);
    expect((await login()).status).toBe(403);

    await admin.patch(url, { is_active: true });
    expect((await login()).status).toBe(200);
  });

  test('private notes never reach the family', async () => {
    const mia = await Player.findOneAndUpdate({ first_name: 'Mia' }, { notes: 'club only' }).orFail();
    await User.updateOne({ _id: mia.parent_id }, { notes: 'club only' });
    const parent = await loginAs(await person('alex.morgan@example.com'));
    const answers = await Promise.all(['/api/profile', '/api/children', `/api/children/${mia._id}`].map(parent.get));
    expect(answers.map(({ status }) => status)).toEqual([200, 200, 200]);
    expect(JSON.stringify(answers.map(({ json }) => json))).not.toContain('club only');
  });
});

test('players are filtered, added, edited and switched off', async () => {
  const found = async (query: string) => (await admin.get(`/api/admin/players?${query}`)).json.data;
  expect(await found('search=mia+morgan')).toMatchObject([{ parent: { name: 'Alex Morgan' } }]);
  expect(await found('status=inactive')).toMatchObject([{ first_name: 'Finn' }]);
  const ages = (await found('age_min=7&age_max=9&per_page=100')).map(({ age }: { age: number }) => age);
  expect(new Set(ages)).toEqual(new Set([7, 8, 9]));

  const some = (await found('location_id=1&sport_id=2'))[0];
  expect(some).toMatchObject({ location: { id: 1 }, sport: { name: 'Mini tennis' } });

  const form = {
    parent_id: some.parent.id, first_name: 'New', last_name: 'Player', date_of_birth: '2017-01-01', gender: 'other', sport_id: 1, location_id: '1',
    emergency_name: 'Ann', emergency_phone: '07700 900001', notes: 'Left-handed',
  };
  const answer = await admin.post('/api/admin/players', form);
  expect(answer).toMatchObject({ status: 201, json: { data: { notes: 'Left-handed', parent: { id: some.parent.id } } } });
  const url = `/api/admin/players/${answer.json.data.id}`;
  expect((await admin.put(url, { ...form, first_name: 'Newer' })).json.data.name).toBe('Newer Player');
  expect((await admin.patch(`${url}/status`, { is_active: false })).json.data.status).toBe('Deactivated');
  expect(wrong(await admin.post('/api/admin/players', { ...form, parent_id: 99999 }))).toEqual(['parent_id']);
});

test('coaches are managed', async () => {
  const form = { first_name: 'Kim', last_name: 'Lee', email: 'kim@example.com', mobile: '07700 900888', qualification: 'Level 2' };
  const { id, code } = (await admin.post('/api/admin/coaches', form)).json.data;
  expect(code).toBe('COA-000005');
  expect(mails).toHaveLength(0);

  const changed = await admin.put(`/api/admin/coaches/${id}`, { ...form, qualification: 'Level 3', send_invite: true });
  expect(changed.json.data.qualification).toBe('Level 3');
  expect(mails).toMatchObject([{ to: 'kim@example.com' }]);
  expect((await admin.get('/api/admin/coaches?search=level+3+kim')).json.data).toHaveLength(1);
  expect((await admin.patch(`/api/admin/coaches/${id}/status`, { is_active: false })).json.data.is_active).toBe(false);
  expect((await admin.get('/api/admin/coaches?status=inactive')).json.data).toHaveLength(1);
});

test('plans are managed, and the app and the website only show the ones on sale', async () => {
  const form = { name: 'Adult Plan – Évening', price_pence: 4550, billing_type: 'monthly', validity_count: 1, validity_unit: 'month', session_limit: null, features: 'One\n\n Two ' };
  const answer = await admin.post('/api/admin/plans', form);
  expect(answer).toMatchObject({ status: 201, json: { data: { is_active: true, slug: 'adult-plan-evening', features: 'One\nTwo' } } });

  expect(wrong(await admin.post('/api/admin/plans', { ...form, name: 'adult plan – évening' }))).toEqual(['name']);
  expect((await admin.post('/api/admin/plans', { ...form, name: 'Adult Plan Evening!' })).json.data.slug).toBe('adult-plan-evening-2');
  expect(wrong(await admin.post('/api/admin/plans', { ...form, name: 'X', billing_type: 'weekly', price_pence: -1, validity_count: 1.5 }))).toEqual(['billing_type', 'price_pence', 'validity_count']);

  const url = `/api/admin/plans/${answer.json.data.id}`;
  expect((await admin.put(url, { ...form, price_pence: 5000 })).json.data.price_pence).toBe(5000);
  const onSale = async () => (await guest.get('/api/plans')).json.data.map(({ name }: { name: string }) => name);
  expect(await onSale()).toContain(form.name);
  expect((await admin.patch(`${url}/status`, { is_active: false })).json.data.is_active).toBe(false);
  expect(await onSale()).not.toContain(form.name);
  expect(await Plan.countDocuments()).toBe(7);
});

test('sports, locations, texts and links reach the app', async () => {
  const locations = async () => (await guest.get('/api/options')).json.data.locations.map(({ name }: { name: string }) => name);
  const { id } = (await admin.post('/api/admin/locations', { name: 'New Courts', address: 'Somewhere' })).json.data;
  expect(await locations()).toContain('New Courts');
  await admin.put(`/api/admin/locations/${id}`, { name: 'New Courts', is_active: false });
  expect(await locations()).not.toContain('New Courts');
  expect(wrong(await admin.post('/api/admin/sports', { name: 'tennis' }))).toEqual(['name']);

  expect((await admin.put('/api/admin/content/pages/about', { title: 'About', body: 'Hello' })).status).toBe(200);
  expect((await guest.get('/api/pages/about')).json.data.body).toBe('Hello');
  expect((await admin.put('/api/admin/content/pages/nope', { title: 'About', body: 'Hello' })).status).toBe(404);

  await admin.put('/api/admin/content/contact', { email: 'club@example.com', phone: '07700 900111', address: '' });
  expect((await guest.get('/api/pages/contact')).json.data.contact).toEqual({ email: 'club@example.com', phone: '+447700900111', address: null });

  expect(wrong(await admin.put('/api/admin/content/app', { ios: 'https://example.com/app', android: null }))).toEqual(['ios']);
  const ios = 'https://apps.apple.com/gb/app/id1';
  expect((await admin.put('/api/admin/content/app', { ios, android: null })).json.data).toEqual({ ios, android: null });
  expect((await admin.get('/api/admin/content')).json.data).toMatchObject({ pages: [{ slug: 'terms' }, { slug: 'privacy' }, { slug: 'refunds' }, { slug: 'about' }, { slug: 'contact' }, { slug: 'coaching' }], app: { ios } });
});

test('requests for a free session are followed up', async () => {
  const list = (await admin.get('/api/admin/session-requests')).json.data;
  expect(list.map(({ name }: { name: string }) => name)).toEqual(['Erin Lane', 'Theo Marsh', 'Imani Cole']);
  const answer = await admin.put(`/api/admin/session-requests/${list[0].id}`, { status: 'contacted', notes: 'Called on Monday' });
  expect(answer.json.data).toMatchObject({ status: 'contacted', notes: 'Called on Monday' });
  expect((await admin.get('/api/admin/session-requests?status=contacted&search=erin')).json.data).toHaveLength(1);
  expect(wrong(await admin.put(`/api/admin/session-requests/${list[0].id}`, { status: 'paid' }))).toEqual(['status']);
  expect((await admin.get('/api/admin/dashboard')).json.data.new_requests).toBe(0);
});

test('an Admin changes the own password, which ends the other logins', async () => {
  const other = await loginAs(await person(ADMIN.email));
  expect(wrong(await admin.put('/api/admin/password', { current_password: ADMIN.password, password: 'too-short' }))).toEqual(['password']);
  expect((await admin.put('/api/admin/password', { current_password: ADMIN.password, password: 'a-long-password' })).status).toBe(200);
  expect((await admin.get('/api/admin/dashboard')).status).toBe(200);
  expect((await other.get('/api/admin/dashboard')).status).toBe(401);
});

test('two people with the same new email at the same moment: one of them gets the message', async () => {
  const form = { first_name: 'Kim', last_name: 'Lee', email: 'kim@example.com', mobile: '07700 900888' };
  const answers = await Promise.all([admin.post('/api/admin/coaches', form), admin.post('/api/admin/parents', form)]);
  expect(answers.map(({ status }) => status).sort()).toEqual([201, 422]);
});
