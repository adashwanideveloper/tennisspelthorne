import sharp from 'sharp';
import { beforeEach, describe, expect, test } from 'vitest';
import { Location, Photo, Player, type User } from '@/server/models';
import { guest, loginAs, makeLists, makeParent, makePlayer, travel, withToken, wrong } from './club';

let user: User;
let parent: Awaited<ReturnType<typeof loginAs>>;
let form: Record<string, unknown>;

beforeEach(async () => {
  user = await makeParent();
  parent = await loginAs(user);
  form = { first_name: 'Mia', last_name: 'Morgan', date_of_birth: '2018-05-14', gender: 'female', ...(await makeLists()), emergency_name: 'Sam Morgan', emergency_phone: '07700 900456' };
});

const login = (name: string, password: string) => guest.post('/api/auth/login', { login: name, password });

const picture = (width: number, height: number) => sharp({ create: { width, height, channels: 3, background: '#0069A8' } }).png().toBuffer();
const upload = (content: Buffer | string, name = 'mia.png') => {
  const data = new FormData();
  data.set('photo', new File([typeof content === 'string' ? content : new Uint8Array(content)], name));
  return data;
};

describe('children', () => {
  test('a parent adds several children, each with their own Player ID', async () => {
    travel('2026-05-13T12:00:00Z');
    const first = await parent.post('/api/children', form);
    expect(first).toMatchObject({ status: 201, json: { data: { code: 'PLY-000001', age: 7, status: 'Player Registered', sport: { name: 'Tennis' }, emergency_phone: '+447700900456' } } });
    expect((await parent.post('/api/children', { ...form, first_name: 'Leo' })).json.data.code).toBe('PLY-000002');

    // The birthday.
    travel('2026-05-14T12:00:00Z');
    const list = await parent.get('/api/children');
    expect(list.json.data).toHaveLength(2);
    expect(list.json.data[0].age).toBe(8);
  });

  test('the form is checked', async () => {
    expect(wrong(await parent.post('/api/children'))).toEqual(['date_of_birth', 'emergency_name', 'emergency_phone', 'first_name', 'gender', 'last_name', 'location_id', 'sport_id']);
    for (const date_of_birth of ['2999-01-01', '2018-02-30', '14/05/2018', '1850-01-01']) expect(wrong(await parent.post('/api/children', { ...form, date_of_birth }))).toEqual(['date_of_birth']);
    expect(wrong(await parent.post('/api/children', { ...form, location_id: 999 }))).toEqual(['location_id']);
  });

  test('the same child cannot be added twice', async () => {
    await parent.post('/api/children', form);
    expect((await parent.post('/api/children', { ...form, first_name: 'mia' })).json.errors).toEqual({ first_name: ['This child is already on the account.'] });
  });

  test('a location that is switched off stays with the children who already have it', async () => {
    const { id } = (await parent.post('/api/children', form)).json.data;
    await Location.updateMany({}, { is_active: false });
    expect((await parent.put(`/api/children/${id}`, { ...form, experience: 'One year' })).json.data.experience).toBe('One year');
    expect(wrong(await parent.post('/api/children', { ...form, first_name: 'Leo' }))).toEqual(['location_id']);
  });

  test('other families are out of reach', async () => {
    const url = `/api/children/${(await makePlayer(await makeParent()))._id}`;
    const tries = [parent.get(url), parent.put(url, form), parent.put(`${url}/login`, { password: 'long-enough' }), parent.delete(`${url}/login`), parent.delete(`${url}/photo`), parent.post(`${url}/photo`, upload('x'))];
    for (const answer of await Promise.all(tries)) expect(answer).toMatchObject({ status: 404, json: { code: 'not_found' } });
  });

  test('a parent cannot fill in what is meant for the club', async () => {
    const other = await makeParent();
    const { id } = (await parent.post('/api/children', { ...form, parent_id: other._id, notes: 'x', is_active: false, stage: 'member' })).json.data;
    expect(await Player.findById(id).lean()).toMatchObject({ parent_id: user._id, is_active: true, stage: 'registered' });
    expect((await Player.findById(id).lean())?.notes ?? null).toBeNull();
  });
});

describe('the photo', () => {
  test('is made smaller, and only opens with a signed link that ends after some hours', async () => {
    const child = await makePlayer(user);
    const { photo_url } = (await parent.post(`/api/children/${child._id}/photo`, upload(await picture(1200, 900)))).json.data;
    expect(photo_url).toMatch(new RegExp(`^/api/photos/${child._id}\\?`));

    const photo = await guest.get(photo_url);
    expect(photo.headers.get('content-type')).toBe('image/jpeg');
    expect(await sharp(Buffer.from(await photo.response.arrayBuffer())).metadata()).toMatchObject({ format: 'jpeg', width: 640, height: 640 });

    expect((await guest.get(`/api/photos/${child._id}`)).status).toBe(404);
    const changed = photo_url.replace(/signature=(.)/, (_: string, first: string) => `signature=${first === 'A' ? 'B' : 'A'}`);
    expect((await guest.get(changed)).status).toBe(404);
    travel({ hours: 7 });
    expect((await guest.get(photo_url)).status).toBe(404);

    expect((await parent.delete(`/api/children/${child._id}/photo`)).json.data.photo_url).toBeNull();
    expect(await Photo.countDocuments()).toBe(0);
  });

  test('must be a picture', async () => {
    const url = `/api/children/${(await makePlayer(user))._id}/photo`;
    for (const file of [upload('%PDF-1.4', 'x.pdf'), upload(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]), 'x.jpg'), new FormData()]) expect(wrong(await parent.post(url, file))).toEqual(['photo']);
  });
});

describe('the login of a child', () => {
  test('a child logs in with the Player ID and only sees the own profile', async () => {
    const child = await makePlayer(user);
    expect((await parent.put(`/api/children/${child._id}/login`, { password: 'child-pass' })).json.data.has_login).toBe(true);

    const answer = await login(child.code.toLowerCase(), 'child-pass');
    expect(answer.json.data.user).toMatchObject({ role: 'player', player: { code: child.code } });

    const player = withToken(answer.json.data.token);
    const profile = (await player.get('/api/profile')).json.data;
    expect(profile.player.id).toBe(child._id);
    expect(profile).not.toHaveProperty('email');
    for (const [method, url] of [['GET', '/api/children'], ['GET', `/api/children/${child._id}`], ['PUT', '/api/profile'], ['POST', '/api/profile/delete']]) {
      expect((await player.call(method, url, method === 'GET' ? undefined : {})).status).toBe(403);
    }
  });

  test('the parent changes and removes it, which logs the child out', async () => {
    const child = await makePlayer(user);
    const url = `/api/children/${child._id}/login`;
    await parent.put(url, { password: 'first-pass' });
    const player = withToken((await login(child.code, 'first-pass')).json.data.token);

    expect((await parent.put(url, { password: 'second-pass' })).status).toBe(200);
    expect((await player.get('/api/profile')).status).toBe(401);
    expect(wrong(await login(child.code, 'first-pass'))).toEqual(['login']);
    expect((await login(child.code, 'second-pass')).status).toBe(200);

    expect((await parent.delete(url)).json.data.has_login).toBe(false);
    expect(wrong(await login(child.code, 'second-pass'))).toEqual(['login']);
    expect(await Player.exists({ _id: child._id })).toBeTruthy();
  });
});
