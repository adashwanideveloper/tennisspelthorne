import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { fill, run, showLogins } from './tools';

/** The first command on a new computer: makes the settings and fills the database. It is safe to run it again. */

// Next.js reads .env.local before .env, so an .env of the PHP version may stay where it is.
const own = ['.env.local', '.env'].find((file) => existsSync(file) && /^MONGODB_URI=/m.test(readFileSync(file, 'utf8'))) ?? '.env.local';
if (!existsSync(own)) {
  await copyFile('.env.example', own);
  console.log(`Made backend/${own}`);
}
const settings = await readFile(own, 'utf8');
await writeFile(own, settings.replace(/^APP_SECRET=[ \t]*$/m, `APP_SECRET=${randomBytes(32).toString('hex')}`));

if (existsSync('../mobile/.env.example') && !existsSync('../mobile/.env')) {
  await copyFile('../mobile/.env.example', '../mobile/.env');
  console.log('Made mobile/.env');
}

await run(async () => {
  await fill();
  showLogins();
});
