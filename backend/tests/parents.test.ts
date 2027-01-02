import nodemailer from 'nodemailer';
import { describe, expect, test, vi } from 'vitest';
import { passwordFits } from '@/server/crypto';
import { Code, Player, SessionRequest, Token, Tries, User } from '@/server/models';
import { guest, loginAs, makeParent, makePlayer, travel, withToken, wrong } from './club';
import { lastCode, mails } from './mails';

const FORM = { first_name: 'Alex', last_name: 'Morgan', email: 'Alex@Example.com ', mobile: '07700 900123', password: 'court-side', accept_terms: true };
const login = (name: string, password: string) => guest.post('/api/auth/login', { login: name, password });

describe('registering', () => {
  test('a parent registers, enters the code and gets a Parent ID', async () => {
    const answer = await guest.post('/api/auth/register', FORM);
    expect(answer).toMatchObject({ status: 201, json: { data: { email: 'alex@example.com' } } });

    const user = await User.findOne().orFail().lean();
    expect(user).toMatchObject({ mobile: '+447700900123', code: 'PAR-000001', terms_accepted_at: expect.any(Date) });
    expect(user.password).not.toContain('court-side');
    expect(await passwordFits('court-side', user.password)).toBe(true);

    expect(await login('alex@example.com', 'court-side')).toMatchObject({ status: 403, json: { code: 'email_not_verified' } });

    const verified = await guest.post('/api/auth/verify', { email: 'alex@example.com', code: lastCode('alex@example.com') });
    expect(verified.json.data.user).toMatchObject({ code: 'PAR-000001', status: 'Account Active' });
    const profile = await withToken(verified.json.data.token).get('/api/profile');
    expect(profile).toMatchObject({ status: 200, json: { data: { first_name: 'Alex' } } });
  });

  test('valid details and accepted terms are needed', async () => {
    expect(wrong(await guest.post('/api/auth/register', { ...FORM, accept_terms: false }))).toEqual(['accept_terms']);
    expect(wrong(await guest.post('/api/auth/register', { email: ['x'] }))).toEqual(['accept_terms', 'email', 'first_name', 'last_name', 'mobile', 'password']);
    expect(await User.countDocuments()).toBe(0);
  });

  test('wrong details are refused with a helpful message, and other ways to write a number are understood', async () => {
    const mistakes = {
      first_name: ['4lex', '...'], email: ['alex@gmail', 'alex.example.com', 'a b@example.com'],
      mobile: ['0770090012', '01784 555123', '12345678901', '077009001234', '+44 7700 90012', 'call me'], password: ['1234567'],
    };
    for (const [field, values] of Object.entries(mistakes)) {
      for (const value of values) {
        expect(wrong(await guest.post('/api/auth/register', { ...FORM, [field]: value })), value).toEqual([field]);
        // Only the rules are tested here, not the limit on tries.
        await Tries.deleteMany();
      }
    }

    for (const [typed, stored] of [['+44 (0)7700 900123', '+447700900123'], ['0044 7700 900124', '+447700900124'], ['+353 85 123 4567', '+353851234567']]) {
      expect((await guest.post('/api/auth/register', { ...FORM, first_name: "Seán O'Neil", email: `p${stored.slice(-4)}@example.com`, mobile: typed })).status).toBe(201);
      expect(await User.exists({ mobile: stored })).toBeTruthy();
    }
  });

  test('an email and a mobile that are in use are refused', async () => {
    await makeParent({ email: 'alex@example.com', mobile: '+447700900123' });
    const answer = await guest.post('/api/auth/register', FORM);
    expect(answer.json.errors).toEqual({ email: ['This email address already has an account.'], mobile: ['This mobile number already has an account.'] });
  });

  test('when the email cannot be sent, the parent sees an error and can try again at once', async () => {
    const broken = vi.spyOn(nodemailer, 'createTransport').mockReturnValueOnce({ sendMail: () => Promise.reject(new Error('The mail server does not answer')) } as never);
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await guest.post('/api/auth/register', FORM)).status).toBe(500);
    expect([log.mock.calls.length, mails.length, await Code.countDocuments()]).toEqual([1, 0, 0]);
    broken.mockRestore();
    log.mockRestore();

    expect(await guest.post('/api/auth/register', FORM)).toMatchObject({ status: 201, json: { data: { resend_in: 60 } } });
    expect((await guest.post('/api/auth/verify', { email: 'alex@example.com', code: lastCode('alex@example.com') })).status).toBe(200);
    expect(await User.countDocuments()).toBe(1);
  });

  test('two sign-ups at the same moment make only one account', async () => {
    const answers = await Promise.all([1, 2, 3].map(() => guest.post('/api/auth/register', FORM)));
    expect(await User.countDocuments({ email: 'alex@example.com' })).toBe(1);
    expect(answers.every(({ status }) => [201, 422].includes(status))).toBe(true);
  });

  test('a sign-up that was not finished can be started again', async () => {
    await guest.post('/api/auth/register', FORM);
    expect((await guest.post('/api/auth/register', { ...FORM, first_name: 'Alexandra' })).status).toBe(201);
    expect(await User.find().lean()).toMatchObject([{ first_name: 'Alexandra' }]);
    expect(mails).toHaveLength(1);
    expect((await guest.post('/api/auth/verify', { email: 'alex@example.com', code: lastCode('alex@example.com') })).status).toBe(200);
  });

  test('a parent the club has added is not replaced by a sign-up', async () => {
    await makeParent({ email: 'alex@example.com', password: null, email_verified_at: null });
    expect(wrong(await guest.post('/api/auth/register', FORM))).toEqual(['email']);
    expect(await User.countDocuments()).toBe(1);
  });
});

describe('codes', () => {
  test('a code ends after ten minutes and after five wrong tries', async () => {
    await guest.post('/api/auth/register', FORM);
    const code = lastCode('alex@example.com');
    const verify = (typed: string) => guest.post('/api/auth/verify', { email: 'alex@example.com', code: typed });
    for (let tries = 0; tries < 5; tries++) expect(wrong(await verify(code === '111111' ? '222222' : '111111'))).toEqual(['code']);
    expect(wrong(await verify(code))).toEqual(['code']);

    travel({ seconds: 61 });
    await guest.post('/api/auth/resend-code', { email: 'alex@example.com' });
    const next = lastCode('alex@example.com');
    expect(next).not.toBe(code);
    travel({ minutes: 11 });
    expect(wrong(await verify(next))).toEqual(['code']);
  });

  test('another code is only sent after a minute', async () => {
    await guest.post('/api/auth/register', FORM);
    travel({ seconds: 20 });
    const answer = await guest.post('/api/auth/resend-code', { email: 'alex@example.com' });
    expect(answer.json.data.resend_in).toBeGreaterThan(35);
    expect(answer.json.data.resend_in).toBeLessThanOrEqual(40);
    expect(mails).toHaveLength(1);
  });

  test('parents log in with a code instead of a password, by email or mobile', async () => {
    const parent = await makeParent({ email: 'alex@example.com', mobile: '+447700900123', password: null, email_verified_at: null });
    for (const name of ['alex@example.com', '07700 900123']) {
      expect((await guest.post('/api/auth/login-code', { login: name })).status).toBe(200);
      const answer = await guest.post('/api/auth/login-with-code', { login: name, code: lastCode('alex@example.com') });
      expect(answer).toMatchObject({ status: 200, json: { data: { user: { email: 'alex@example.com', has_password: false } } } });
    }
    expect((await User.findById(parent._id).orFail().lean()).email_verified_at).toBeInstanceOf(Date);
  });

  test('nobody learns whether an email address has an account', async () => {
    const unknown = await guest.post('/api/auth/login-code', { login: 'nobody@example.com' });
    await makeParent({ email: 'alex@example.com' });
    const known = await guest.post('/api/auth/login-code', { login: 'alex@example.com' });
    expect(known.json).toEqual(unknown.json);
    expect(mails.map(({ to }) => to)).toEqual(['alex@example.com']);
  });
});

describe('logging in', () => {
  test('wrong passwords are refused, and after six tries everybody waits', async () => {
    const { email } = await makeParent();
    // The minute starts with the first try, not with the minute of the clock.
    travel('2027-03-01T10:00:58Z');
    expect(wrong(await login(email, 'wrong'))).toEqual(['login']);
    travel({ seconds: 30 });
    const answers = await Promise.all([1, 2, 3, 4, 5].map(() => login(email, 'wrong')));
    expect(answers.map(wrong)).toEqual(Array(5).fill(['login']));
    expect(await login(email, 'password')).toMatchObject({ status: 429, json: { code: 'too_many_tries' } });

    travel({ seconds: 31 });
    expect((await login(email, 'password')).status).toBe(200);
  });

  test('users of the Admin Panel cannot log in to the app', async () => {
    const admin = await makeParent({ role: 'admin' });
    expect(wrong(await login(admin.email, 'password'))).toEqual(['login']);
    expect(wrong(await guest.post('/api/auth/login-with-code', { login: admin.email, code: '123456' }))).toEqual(['code']);
  });

  test('a forgotten password is replaced, and other phones are logged out', async () => {
    const parent = await makeParent({ email: 'alex@example.com' });
    await loginAs(parent);

    expect((await guest.post('/api/auth/forgot-password', { email: 'nobody@example.com' })).status).toBe(200);
    expect(mails).toHaveLength(0);

    await guest.post('/api/auth/forgot-password', { email: 'alex@example.com' });
    expect((await guest.post('/api/auth/reset-password', { email: 'alex@example.com', code: lastCode('alex@example.com'), password: 'new-password' })).status).toBe(200);
    expect(await Token.countDocuments()).toBe(1);
    expect((await login('alex@example.com', 'new-password')).status).toBe(200);
  });

  test('logging out ends the login', async () => {
    const parent = await loginAs(await makeParent());
    expect((await parent.post('/api/auth/logout')).status).toBe(200);
    expect(await parent.get('/api/profile')).toMatchObject({ status: 401, json: { code: 'unauthenticated' } });
  });

  test('a login ends after half a year', async () => {
    const parent = await loginAs(await makeParent());
    travel({ hours: 24 * 179 });
    expect((await parent.get('/api/profile')).status).toBe(200);
    travel({ hours: 48 });
    expect((await parent.get('/api/profile')).status).toBe(401);
  });

  test('a parent who is switched off loses access at once, and so do the children', async () => {
    const user = await makeParent();
    const child = await makePlayer(user);
    const parent = await loginAs(user);
    expect((await parent.put(`/api/children/${child._id}/login`, { password: 'child-pass' })).status).toBe(200);

    await User.updateOne({ _id: user._id }, { is_active: false });
    expect(await parent.get('/api/children')).toMatchObject({ status: 403, json: { code: 'account_inactive' } });
    expect((await login(user.email, 'password')).status).toBe(403);
    expect((await login(child.code, 'child-pass')).status).toBe(403);
  });
});

describe('the profile', () => {
  test('changes are saved, and a new email address needs a code', async () => {
    const parent = await loginAs(await makeParent({ email: 'alex@example.com' }));
    const form = { first_name: 'Al', last_name: 'Morgan', mobile: '07700 900555', email: 'new@example.com', town: 'Ashford', postcode: 'tw15 0aa' };
    const saved = await parent.put('/api/profile', form);
    expect(saved.json.data).toMatchObject({ email: 'alex@example.com', pending_email: 'new@example.com', town: 'Ashford', postcode: 'TW15 0AA' });

    const verified = await parent.post('/api/profile/verify-email', { code: lastCode('new@example.com') });
    expect(verified.json.data).toMatchObject({ email: 'new@example.com', pending_email: null });
  });

  test('a new password needs the current one', async () => {
    const parent = await loginAs(await makeParent());
    expect(wrong(await parent.put('/api/profile/password', { current_password: 'nope', password: 'new-password' }))).toEqual(['current_password']);
    expect((await parent.put('/api/profile/password', { current_password: 'password', password: 'new-password' })).status).toBe(200);
    expect((await parent.get('/api/profile')).status).toBe(200);
  });

  test('coaches change their password too, and nothing else', async () => {
    const coach = await loginAs(await makeParent({ role: 'coach' }));
    expect((await coach.put('/api/coach/password', { current_password: 'password', password: 'new-password' })).status).toBe(200);
    for (const url of ['/api/children', '/api/admin/players']) expect((await coach.get(url)).status).toBeGreaterThanOrEqual(401);
    expect((await coach.put('/api/profile', FORM)).status).toBe(403);
  });

  test('a parent the club has added accepts the terms first', async () => {
    const parent = await loginAs(await makeParent({ terms_accepted_at: null }));
    expect(await parent.get('/api/children')).toMatchObject({ status: 403, json: { code: 'terms_required' } });
    expect((await parent.get('/api/profile')).json.data.terms_accepted).toBe(false);
    expect(wrong(await parent.post('/api/profile/accept-terms', {}))).toEqual(['accept_terms']);
    expect((await parent.post('/api/profile/accept-terms', { accept_terms: true })).json.data.terms_accepted).toBe(true);
    expect((await parent.get('/api/children')).status).toBe(200);
  });
});

test('a parent deletes the account, and everything about the family is gone', async () => {
  const user = await makeParent({ email: 'alex@example.com' });
  const other = await makePlayer(await makeParent());
  await makePlayer(user);
  await SessionRequest.create({ first_name: 'Alex', last_name: 'Morgan', email: user.email, phone: '+447700900400', programme: 'Adult tennis', experience: 'None', days: 'Mondays' });
  await guest.post('/api/auth/forgot-password', { email: user.email });

  const parent = await loginAs(user);
  expect(wrong(await parent.post('/api/profile/delete', { password: 'wrong' }))).toEqual(['password']);
  expect((await parent.post('/api/profile/delete', { password: 'password' })).json.message).toBe('Your account is deleted.');

  expect(await User.findById(user._id)).toBeNull();
  expect((await Player.find().lean()).map(({ _id }) => _id)).toEqual([other._id]);
  for (const left of [SessionRequest, Code, Token]) expect(await left.countDocuments()).toBe(0);
  expect(mails.at(-1)).toMatchObject({ to: 'alex@example.com', subject: 'Your account is deleted' });
  expect((await parent.get('/api/profile')).status).toBe(401);
});
