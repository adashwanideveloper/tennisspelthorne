import { randomBytes } from 'node:crypto';
import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fill, run, showLogins } from './tools';

/** The first command on a new computer: makes the settings and fills the database. It is safe to run it again. */

if (!existsSync('.env')) {
  const example = await readFile('.env.example', 'utf8');
  await writeFile('.env', example.replace(/^APP_SECRET=$/m, `APP_SECRET=${randomBytes(32).toString('hex')}`));
  console.log('Made backend/.env');
}
if (existsSync('../mobile/.env.example') && !existsSync('../mobile/.env')) {
  await copyFile('../mobile/.env.example', '../mobile/.env');
  console.log('Made mobile/.env');
}

await run(async () => {
  await fill();
  showLogins();
});
