import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, vi } from 'vitest';
import { mails } from './mails';

/** Every test file has its own database. It is made here and deleted at the end, so the data of the club is never touched. */
Object.assign(process.env, {
  MONGODB_URI: process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017',
  MONGODB_DB: `spelthorne_test_${process.pid}_${process.env.VITEST_POOL_ID}`,
  APP_ENV: 'local',
  APP_URL: 'http://localhost:8000',
  APP_SECRET: 'only for tests',
  MAIL_MAILER: 'smtp',
});

// Emails are collected instead of sent.
vi.mock('nodemailer', async () => {
  const sent = (await import('./mails')).mails;
  return { default: { createTransport: () => ({ sendMail: async (mail: (typeof sent)[number]) => void sent.push(mail) }) } };
});

const { connect, disconnect, prepareDatabase } = await import('@/server/db');
await import('@/server/models');
const { nextAddress } = await import('./club');

beforeAll(async () => {
  await connect({ mayBeEmpty: true });
  await prepareDatabase();
});

beforeEach(async () => {
  vi.useRealTimers();
  mails.length = 0;
  nextAddress();
  await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})));
});

afterAll(async () => {
  await mongoose.connection.db?.dropDatabase();
  await disconnect();
});
