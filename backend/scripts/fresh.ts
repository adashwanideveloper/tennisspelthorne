import mongoose from 'mongoose';
import { env } from '@/server/env';
import { ask, fill, isLocal, run, showLogins, Stop } from './tools';

/** Deletes everything in the database and fills it again, for example before showing the project to somebody. */
await run(async () => {
  const { name } = env.database;
  if (!isLocal() || env.production) {
    console.log(`\nThis deletes EVERYTHING in the database "${name}". It cannot be undone.`);
    if ((await ask(`Type ${name} to go on: `)) !== name) throw new Stop('Nothing was deleted.');
  }
  // One by one, because in Atlas a user with "Read and write" may not delete a whole database.
  for (const collection of await mongoose.connection.db!.collections()) await collection.drop();
  await fill();
  showLogins();
});
