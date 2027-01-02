import { beforeEach, describe, expect, test } from 'vitest';
import { SECTIONS, type RoleAccess, type Section } from '@/shared/sections';
import { startLogin } from '@/server/auth';
import { Player, StaffRole, Token, User } from '@/server/models';
import { fullRole, seedClub } from '../seed/club';
import { seedDemo } from '../seed/demo';
import { guest, loginAs, makeParent, routes, withCookie, wrong } from './club';

/** What a role needs for each part of the API. A new Admin route without a line here fails the first test. */
const NEEDS: Record<string, Section | 'everybody' | 'full'> = {
  parents: 'people', players: 'people', coaches: 'coaches', plans: 'plans', orders: 'orders', 'session-requests': 'requests', content: 'content', sports: 'lists', locations: 'lists',
  team: 'full', roles: 'full',
  logout: 'everybody', password: 'everybody', dashboard: 'everybody', choices: 'everybody',
};

const adminRoutes = routes
  .filter(({ path }) => path.startsWith('/api/admin/') && path !== '/api/admin/login')
  .map(({ method, path }) => ({
    method,
    // The record 999999 does not exist, so a role that is allowed ends in 404 or 422.
    url: path.replace('[id]', '999999').replace('[slug]', 'terms'),
    needs: method === 'DELETE' && path === '/api/admin/parents/[id]' ? 'full' : NEEDS[path.split('/')[3]],
  }));

const sections = Object.keys(SECTIONS) as Section[];
const call = (who: typeof guest, { method, url }: { method: string; url: string }) => who.call(method, url, method === 'GET' ? undefined : {});

let roles = 0;
async function userWith(access: RoleAccess) {
  const role = await StaffRole.create({ name: `Test ${++roles}`, access });
  return loginAs(await makeParent({ role: 'admin', mobile: undefined, staff_role_id: role._id }));
}

describe('access', () => {
  test('every Admin route belongs to a section, and every section has routes', () => {
    expect(adminRoutes.length).toBeGreaterThan(35);
    expect(adminRoutes.filter(({ needs }) => !needs)).toEqual([]);
    expect(new Set(adminRoutes.map(({ needs }) => needs))).toEqual(new Set([...sections, 'everybody', 'full']));
  });

  test('guests, families and coaches reach nothing', async () => {
    const parent = await makeParent();
    const family = withCookie(await startLogin(parent));
    for (const route of adminRoutes) {
      expect((await call(guest, route)).status, route.url).toBe(401);
      expect((await call(family, route)).status, route.url).toBe(403);
    }
    // The login of the app is not accepted here either, and the one of the Admin Panel not in the app.
    expect((await (await loginAs(parent)).get('/api/admin/parents')).status).toBe(401);
  });

  test('each section opens its own pages only, "see" reads and "change" also writes', async () => {
    for (const section of sections) {
      for (const level of ['see', 'change'] as const) {
        const user = await userWith({ [section]: level });
        for (const route of adminRoutes.filter(({ needs }) => needs !== 'everybody')) {
          const allowed = route.needs === section && (level === 'change' || route.method === 'GET');
          const answer = await call(user, route);
          expect(answer.status === 403, `${section}/${level}: ${route.method} ${route.url} gave ${answer.status}`).toBe(!allowed);
          if (!allowed) expect(answer.json.code).toBe('no_access');
        }
      }
    }
  });

  test('a user without a role sees an empty dashboard and nothing else', async () => {
    const lost = await loginAs(await makeParent({ role: 'admin' }));
    expect((await lost.get('/api/admin/dashboard')).json.data).toEqual({ people: null, coaches: null, plans: null, new_requests: null, orders_to_pay: null });
    expect((await lost.get('/api/admin/parents')).status).toBe(403);
  });
});

describe('team and roles', () => {
  let admin: Awaited<ReturnType<typeof loginAs>>;
  let me: User;

  beforeEach(async () => {
    await seedClub();
    await seedDemo();
    me = await User.findOne({ role: 'admin', first_name: 'Demo' }).orFail().lean();
    admin = await loginAs(me);
  });

  test('an Admin makes a role and a user with it, and changes work at once', async () => {
    const { data } = (await admin.get('/api/admin/roles')).json;
    expect(data.roles[0]).toMatchObject({ name: 'Admin', is_full: true, users_count: 1 });
    expect(data.sections.map(({ key }: { key: string }) => key)).toEqual(sections);

    const role = (await admin.post('/api/admin/roles', { name: 'Court manager', access: { plans: 'change', requests: 'see', people: null } })).json.data;
    expect(role).toEqual({ id: expect.any(Number), name: 'Court manager', is_full: false, users_count: 0, access: { plans: 'change', requests: 'see' } });

    const form = { first_name: 'Kim', last_name: 'Lee', email: 'Kim.Lee@Example.com ', staff_role_id: role.id, password: 'a-long-password' };
    expect(wrong(await admin.post('/api/admin/team', { ...form, password: 'short' }))).toEqual(['password']);
    expect(wrong(await admin.post('/api/admin/team', { ...form, password: null }))).toEqual(['password']);
    const { id } = (await admin.post('/api/admin/team', form)).json.data;
    expect(wrong(await admin.post('/api/admin/team', form))).toEqual(['email']);
    const team = (await admin.get('/api/admin/team')).json.data;
    expect(team).toContainEqual(expect.objectContaining({ email: 'kim.lee@example.com', role: 'Court manager' }));
    expect(JSON.stringify(team)).not.toContain('password');

    const login = async (password: string) => {
      const answer = await guest.post('/api/admin/login', { email: 'kim.lee@example.com', password });
      return { status: answer.status, kim: withCookie(/spelthorne_admin=([^;]*)/.exec(answer.headers.get('set-cookie') ?? '')?.[1] ?? '') };
    };
    const { kim } = await login('a-long-password');
    expect((await kim.get('/api/admin/plans')).status).toBe(200);
    expect((await kim.get('/api/admin/coaches')).status).toBe(403);

    await admin.put(`/api/admin/roles/${role.id}`, { name: 'Court manager', access: { coaches: 'see' } });
    expect((await kim.get('/api/admin/plans')).status).toBe(403);
    expect((await kim.get('/api/admin/coaches')).status).toBe(200);

    // A new password and "switched off" end the login.
    expect((await admin.put(`/api/admin/team/${id}`, { ...form, password: null, first_name: 'Kimi' })).json.data.name).toBe('Kimi Lee');
    expect((await kim.get('/api/admin/coaches')).status).toBe(200);
    await admin.put(`/api/admin/team/${id}`, { ...form, password: 'another-password' });
    expect((await kim.get('/api/admin/coaches')).status).toBe(401);
    expect((await admin.patch(`/api/admin/team/${id}/status`, { is_active: false })).json.data.is_active).toBe(false);
    expect((await login('another-password')).status).toBe(422);

    expect(await admin.delete(`/api/admin/roles/${role.id}`)).toMatchObject({ status: 409, json: { code: 'in_use' } });
    expect((await admin.delete(`/api/admin/team/${id}`)).status).toBe(200);
    expect((await admin.delete(`/api/admin/roles/${role.id}`)).status).toBe(200);
    expect(await User.exists({ _id: id })).toBeNull();
  });

  test('impossible roles are refused, and the full one always stays', async () => {
    expect(wrong(await admin.post('/api/admin/roles', { name: 'front desk', access: { plans: 'see' } }))).toEqual(['name']);
    for (const access of [{ plans: 'everything' }, { everything: 'change' }, 'all']) expect(wrong(await admin.post('/api/admin/roles', { name: 'New', access }))).toEqual(['access']);

    const url = `/api/admin/roles/${(await fullRole())._id}`;
    expect(await admin.put(url, { name: 'Less', access: { plans: 'see' } })).toMatchObject({ status: 409, json: { code: 'full_role' } });
    expect((await admin.delete(url)).status).toBe(409);
    // Not through the form either.
    expect((await admin.post('/api/admin/roles', { name: 'Sly', access: { plans: 'see' }, is_full: true })).json.data.is_full).toBe(false);
  });

  test('nobody locks themselves out, and families cannot be changed through the team', async () => {
    const url = `/api/admin/team/${me._id}`;
    const form = { first_name: 'Demo', last_name: 'Boss', email: me.email, staff_role_id: me.staff_role_id };
    expect((await admin.put(url, form)).json.data.name).toBe('Demo Boss');
    const other = await StaffRole.findOne({ is_full: false }).orFail().lean();
    expect(await admin.put(url, { ...form, staff_role_id: other._id })).toMatchObject({ status: 409, json: { code: 'yourself' } });
    expect(wrong(await admin.put(url, { ...form, password: 'a-long-password' }))).toEqual(['password']);
    expect((await admin.patch(`${url}/status`, { is_active: false })).status).toBe(409);
    expect((await admin.delete(url)).status).toBe(409);

    const parent = await User.findOne({ role: 'parent' }).orFail().lean();
    for (const answer of [await admin.put(`/api/admin/team/${parent._id}`, form), await admin.patch(`/api/admin/team/${parent._id}/status`, { is_active: false }), await admin.delete(`/api/admin/team/${parent._id}`)]) expect(answer.status).toBe(404);
    expect((await admin.get('/api/admin/team')).json.data.map(({ email }: { email: string }) => email)).not.toContain(parent.email);
  });

  test('only an Admin with access to everything deletes a family', async () => {
    const { parent_id } = await Player.findOne({ first_name: 'Mia' }).orFail().lean();
    const everything = await userWith(Object.fromEntries(sections.map((section) => [section, 'change'])));
    expect((await everything.delete(`/api/admin/parents/${parent_id}`)).status).toBe(403);
    expect((await admin.delete(`/api/admin/parents/${parent_id}`)).status).toBe(200);
    expect([await User.countDocuments({ _id: parent_id }), await Player.countDocuments({ parent_id }), await Token.countDocuments({ user_id: parent_id })]).toEqual([0, 0, 0]);
  });
});
