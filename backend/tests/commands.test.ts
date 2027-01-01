import { expect, test, vi } from 'vitest';
import mongoose from 'mongoose';
import { today } from '@/shared/format';
import { databaseProblem, prepareDatabase } from '@/server/db';
import { Page, Plan, Player, User } from '@/server/models';
import { fill, isLocal } from '../scripts/tools';
import { travel } from './club';

test('filling the database twice adds nothing twice and keeps every change', async () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  await fill();
  const counts = { users: await User.countDocuments(), players: await Player.countDocuments(), plans: await Plan.countDocuments() };
  expect(counts).toEqual({ users: 20, players: 21, plans: 5 });
  expect(await Player.findOne({ code: 'PLY-000020' }).lean()).toMatchObject({ first_name: 'Mia', last_name: 'Morgan' });

  await Page.updateOne({ _id: 'about' }, { body: 'Our own text' });
  await Plan.updateOne({ slug: 'adult-plan' }, { price_pence: 5000 });
  await fill();
  expect({ users: await User.countDocuments(), players: await Player.countDocuments(), plans: await Plan.countDocuments() }).toEqual(counts);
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
  expect(withUri('mongodb://127.0.0.1:27017', { name: 'MongooseServerSelectionError', message: 'connect ECONNREFUSED 127.0.0.1:27017' })).toContain('MongoDB is not running');
  expect(withUri(atlas, { name: 'MongooseServerSelectionError', message: 'Could not connect to any servers' })).toContain('Network Access');
  expect(withUri(atlas, { message: 'bad auth : Authentication failed.', code: 8000 })).toContain('Database Access');
  expect(withUri(atlas.replace('secret', '<db_password>'), { message: 'anything' })).toContain('<db_password>');
  expect(withUri(atlas, { message: 'querySrv ENOTFOUND _mongodb._tcp.cluster0.abcde.mongodb.net' })).toContain('internet connection');
  expect(withUri('mongodb://127.0.0.1:27017', new TypeError('x is undefined'))).toBeNull();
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
