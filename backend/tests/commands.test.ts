import { spawnSync } from 'node:child_process';
import dns from 'node:dns';
import { expect, test, vi } from 'vitest';
import mongoose from 'mongoose';
import { today } from '@/shared/format';
import { connect, databaseProblem, disconnect, prepareDatabase } from '@/server/db';
import { Order, Page, Plan, Player, StaffRole, User } from '@/server/models';
import { fill, isLocal } from '../scripts/tools';
import { guest, travel } from './club';

test('filling the database twice adds nothing twice and keeps every change', async () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  await fill();
  const count = async () => ({ users: await User.countDocuments(), players: await Player.countDocuments(), plans: await Plan.countDocuments(), orders: await Order.countDocuments() });
  const counts = { users: 20, players: 21, plans: 5, orders: 2 };
  expect(await count()).toEqual(counts);
  expect(await Player.findOne({ code: 'PLY-000020' }).lean()).toMatchObject({ first_name: 'Mia', last_name: 'Morgan' });

  await Page.updateOne({ _id: 'about' }, { body: 'Our own text' });
  await Plan.updateOne({ slug: 'adult-plan' }, { price_pence: 5000 });
  await fill();
  expect(await count()).toEqual(counts);
  expect((await Page.findById('about').lean())?.body).toBe('Our own text');
  expect((await Plan.findOne({ slug: 'adult-plan' }).lean())?.price_pence).toBe(5000);
  expect(log.mock.calls.flat().join('\n')).toMatch(/players\s+21 {3}21 added/);
  log.mockRestore();
});

test('the demo children have a sensible age on every day of the year', async () => {
  for (const day of ['2028-02-29T09:00:00Z', '2027-03-31T09:00:00Z', '2026-12-31T23:30:00Z']) {
    await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})));
    travel(day);
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    await fill();
    log.mockRestore();
    const births = (await Player.find().lean()).map(({ date_of_birth }) => date_of_birth);
    expect(births).toHaveLength(21);
    for (const birth of births) expect(new Date(birth).toISOString().slice(0, 10)).toBe(birth);
    expect(births.every((birth) => birth < today())).toBe(true);
  }
});

test('the live server gets no demo people', async () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.stubEnv('APP_ENV', 'production');
  await fill();
  vi.unstubAllEnvs();
  log.mockRestore();
  expect([await User.countDocuments(), await Plan.countDocuments(), await Page.countDocuments()]).toEqual([0, 5, 6]);
});

test('every index is there, and making them again changes nothing', async () => {
  await prepareDatabase();
  const indexes = await User.listIndexes();
  expect(indexes.filter(({ unique }) => unique).flatMap(({ key }) => Object.keys(key)).sort()).toEqual(['code', 'email', 'mobile']);
});

test('problems with the database are explained in plain words', () => {
  const withUri = (uri: string, error: object) => {
    vi.stubEnv('MONGODB_URI', uri);
    const problem = databaseProblem(error);
    vi.unstubAllEnvs();
    return problem;
  };
  const atlas = 'mongodb+srv://club:secret@cluster0.abcde.mongodb.net';
  expect(withUri('mongodb://club:secret@127.0.0.1:27017', { name: 'MongooseServerSelectionError', message: 'connect ECONNREFUSED 127.0.0.1:27017' })).toContain('MongoDB is not running at 127.0.0.1:27017.');
  expect(withUri(atlas, { name: 'MongooseServerSelectionError', message: 'Could not connect to any servers' })).toContain('IP Access List');
  expect(withUri(atlas, { message: 'bad auth : Authentication failed.', code: 8000 })).toContain('Database Users');
  expect(withUri(atlas.replace('secret', '<db_password>'), { message: 'anything' })).toContain('<db_password>');
  expect(withUri(atlas, { message: 'querySrv ENOTFOUND _mongodb._tcp.cluster0.abcde.mongodb.net' })).toContain('internet connection');
  expect(withUri('mongodb://127.0.0.1:27017', new TypeError('x is undefined'))).toBeNull();
});

test('a name that MongoDB does not allow for a database is refused with an explanation', async () => {
  const { MONGODB_DB } = process.env;
  await disconnect();
  for (const name of ['Tennis Club', 'tennis.club', 'admin', 'Local', 'x'.repeat(39)]) {
    process.env.MONGODB_DB = name;
    await expect(connect()).rejects.toThrow(`cannot be "${name}"`);
  }
  process.env.MONGODB_DB = MONGODB_DB;
  await connect({ mayBeEmpty: true });
});

test('a server with an empty database says what to do, and works as soon as it is filled', async () => {
  await disconnect();
  await expect(connect()).rejects.toThrow('npm run setup');
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  await fill();
  log.mockRestore();
  await connect();
  expect((await guest.get('/api/plans')).json.data).toHaveLength(5);
});

test('an address of Atlas that the own network does not know is looked up at a public server', async () => {
  await disconnect();
  const own = dns.getServers();
  const open = vi.spyOn(mongoose, 'connect').mockRejectedValueOnce(new Error('querySrv ECONNREFUSED _mongodb._tcp.cluster0.abcde.mongodb.net'));
  await connect({ mayBeEmpty: true });
  expect(dns.getServers()).toEqual(['1.1.1.1', '8.8.8.8']);
  expect(open).toHaveBeenCalledTimes(2);
  open.mockRestore();
  dns.setServers(own);
  expect(await User.countDocuments()).toBe(0);
});

test('only a database on this computer is emptied without asking', () => {
  const local = (uri: string) => {
    vi.stubEnv('MONGODB_URI', uri);
    const answer = isLocal();
    vi.unstubAllEnvs();
    return answer;
  };
  expect(['mongodb://127.0.0.1:27017', 'mongodb://localhost:27017/?directConnection=true', 'mongodb://me:pw@localhost'].map(local)).toEqual([true, true, true]);
  expect(['mongodb+srv://club:localhost@cluster0.abcde.mongodb.net', 'mongodb://127.0.0.1,db.example.com', 'mongodb://localhost.example.com:27017'].map(local)).toEqual([false, false, false]);
});

test('the command admin:create makes an Admin, and lets one back in who forgot the password', async () => {
  const command = (...answers: string[]) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/admin-create.ts'], { input: `${answers.join('\n')}\n`, encoding: 'utf8', env: process.env });
    return { works: status === 0, says: stdout + stderr };
  };
  const logIn = async (email: string, password: string) => (await guest.post('/api/admin/login', { email, password })).status;
  const roleOf = async (email: string) => (await StaffRole.findById((await User.findOne({ email }).lean())?.staff_role_id).lean())?.name;

  expect(command('Boss@Example.com', 'Real', 'Admin', 'too-short')).toMatchObject({ works: false, says: expect.stringContaining('at least 12 characters') });
  expect(command('Boss@Example.com', 'Real', 'Admin', 'a-long-password')).toMatchObject({ works: true, says: expect.stringContaining('boss@example.com can log in') });
  expect(await logIn('boss@example.com', 'a-long-password')).toBe(200);

  expect(command('boss@example.com', 'no')).toMatchObject({ works: false, says: expect.stringContaining('Nothing was changed') });
  expect(command('boss@example.com', 'yes', 'another-long-password')).toMatchObject({ works: true, says: expect.stringContaining('has a new password') });
  expect(await logIn('boss@example.com', 'another-long-password')).toBe(200);

  const desk = await StaffRole.create({ name: 'Front desk', access: { members: 'see' } });
  await User.updateOne({ email: 'boss@example.com' }, { staff_role_id: desk._id, is_active: false });
  const { says } = command('boss@example.com', 'yes', 'a-third-long-password', 'yes');
  expect(says).toContain('Real Admin has the role "Front desk". Give full access?');
  expect([await logIn('boss@example.com', 'a-third-long-password'), await roleOf('boss@example.com')]).toEqual([200, 'Admin']);
});
