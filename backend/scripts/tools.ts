import { createInterface, type Interface } from 'node:readline';
import { Writable } from 'node:stream';
import nextEnv from '@next/env';
import mongoose from 'mongoose';
import { seedClub } from '@/../seed/club';
import { seedDemo } from '@/../seed/demo';
import { connect, databaseProblem, disconnect, prepareDatabase } from '@/server/db';
import { env } from '@/server/env';
import { Refused } from '@/server/errors';

/** What the commands in this folder share. */

/** Reads .env.local exactly as Next.js does. */
export const readSettings = () => nextEnv.loadEnvConfig(process.cwd(), true, { info: () => {}, error: console.error }, true);

export class Stop extends Error {}

/** Runs a command: reads the settings, opens the database, and says in plain words what went wrong. */
export async function run(work: () => Promise<void>) {
  try {
    readSettings();
    const place = placeOf(env.database.uri);
    if (!isLocal()) console.log(`Connecting to ${place} ...`);
    await connect();
    console.log(`Connected to MongoDB at ${place}, database "${env.database.name}".`);
    await work();
  } catch (error) {
    const problem = databaseProblem(error) ?? (error instanceof Stop ? error.message : error instanceof Refused ? Object.values(error.fields).join('\n') : null);
    console.error(problem ? `\nThis did not work.\n${problem}\n` : error);
    process.exitCode = 1;
  } finally {
    terminal?.close();
    await disconnect();
  }
}

/** The address without user name and password. */
const placeOf = (uri: string) => uri.replace(/^mongodb(\+srv)?:\/\/([^/?]*@)?/, '').split(/[/?]/)[0];

export const isLocal = () => placeOf(env.database.uri).split(',').every((host) => /^(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(host));

/** Makes the collections and indexes and fills in what is missing. Shows what is in the database afterwards. */
export async function fill() {
  const before = await countAll();
  console.log('Making the collections and indexes ...');
  await prepareDatabase();
  console.log('Adding the texts, plans, sports and locations ...');
  await seedClub();
  if (env.production) {
    console.log('APP_ENV is production, so no demo people are added.');
  } else {
    console.log('Adding the demo people ...');
    await seedDemo();
  }

  const after = await countAll();
  console.log('\nIn the database now:');
  for (const [name, count] of Object.entries(after).sort(([a], [b]) => a.localeCompare(b))) {
    const added = count - (before[name] ?? 0);
    console.log(`  ${name.padEnd(18)}${String(count).padStart(5)}${added > 0 ? `   ${added} added` : ''}`);
  }
}

async function countAll() {
  const { db } = mongoose.connection;
  const collections = (await db?.listCollections({}, { nameOnly: true }).toArray()) ?? [];
  const counts = await Promise.all(collections.map(async ({ name }) => [name, await db!.collection(name).countDocuments()] as const));
  return Object.fromEntries(counts) as Record<string, number>;
}

export function showLogins() {
  if (env.production) return console.log('\nMake the first login of the Admin Panel with: npm run admin:create\n');
  const { DEMO_PASSWORD = 'password', DEMO_ADMIN_EMAIL = 'dev.ashwanitiwari@gmail.com', DEMO_ADMIN_PASSWORD = '123456789' } = process.env;
  console.log(`
Demo logins:
  Admin Panel       ${DEMO_ADMIN_EMAIL}   ${DEMO_ADMIN_PASSWORD}
  App, parent       alex.morgan@example.com   ${DEMO_PASSWORD}
  App, coach        rachel.stone@example.com   ${DEMO_PASSWORD}
  App, child        PLY-000020   ${DEMO_PASSWORD}

Start the server with:  npm run dev
  Website           http://localhost:8000
  Admin Panel       http://localhost:8000/admin
`);
}

let terminal: Interface | undefined;
let answers: AsyncIterator<string>;
let muted = false;

/** Asks a question in the terminal. With `hidden`, the answer is not shown while typing. */
export async function ask(question: string, hidden = false) {
  if (!terminal) {
    const output = new Writable({
      write(text, _, done) {
        if (!muted) process.stdout.write(text);
        done();
      },
    });
    terminal = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
    answers = terminal[Symbol.asyncIterator]();
  }
  if (process.stdin.isTTY) {
    terminal.setPrompt(question);
    terminal.prompt();
  } else {
    process.stdout.write(question);
  }
  muted = hidden;
  const { value, done } = await answers.next();
  muted = false;
  if (hidden) console.log();
  if (done) throw new Stop('Stopped. Nothing was changed.');
  return value.trim();
}

export const agree = async (question: string) => /^y(es)?$/i.test(await ask(`${question} (yes/no): `));
