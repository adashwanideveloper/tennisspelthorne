import mongoose, { type Model, type Schema } from 'mongoose';
import { env, SETTINGS } from './env';

const kept = globalThis as typeof globalThis & { database?: Promise<unknown> };

/** The database cannot be used. The message says in plain words what to do about it. */
export class DatabaseProblem extends Error {}

/** Opens the connection to MongoDB once and keeps it, also when Next.js loads the code again while developing. */
export function connect() {
  const { uri, name } = env.database;
  // Collections and indexes are made by `npm run setup`, not by the first visitor.
  kept.database ??= mongoose.connect(uri, { dbName: name, autoIndex: false, autoCreate: false, promoteBuffers: true, serverSelectionTimeoutMS: 6000 }).catch((error) => {
    kept.database = undefined;
    const problem = databaseProblem(error);
    throw problem ? new DatabaseProblem(problem, { cause: String(error) }) : error;
  });
  return kept.database;
}

export function disconnect() {
  kept.database = undefined;
  return mongoose.disconnect();
}

/** After changing the fields of a model, restart `npm run dev`: the connection keeps the models it knows. */
export function model<T>(name: string, collection: string, schema: Schema<T>): Model<T> {
  return (mongoose.models[name] as Model<T> | undefined) ?? mongoose.model<T>(name, schema, collection);
}

/** Makes the collections and indexes that are missing, and brings changed indexes up to date. */
export async function prepareDatabase() {
  await Promise.all(
    Object.values(mongoose.models).map(async (each) => {
      await each.createCollection();
      await each.syncIndexes();
    }),
  );
}

/** Says in plain words why the database cannot be used. Null for any other kind of error. */
export function databaseProblem(error: unknown): string | null {
  if (error instanceof DatabaseProblem) return error.message;
  const { name = '', message = '', code } = (error ?? {}) as { name?: string; message?: string; code?: unknown };
  const isAtlas = env.database.uri.includes('mongodb.net');

  if (/<db_password>|<password>/.test(env.database.uri)) return `MONGODB_URI in ${SETTINGS} still contains <db_password>. Put the password of your database user there, without the < and >.`;
  if (/auth/i.test(message) || code === 8000 || code === 18) {
    return 'The user name or the password in MONGODB_URI is not right. In Atlas this is the user under Security > Database & Network Access > Database Users, not your Atlas login. A password with only letters and numbers is the easiest: characters such as @ : / # must be written as %40 %3A %2F %23.';
  }
  if (/querySrv|ENOTFOUND|EAI_AGAIN|ETIMEOUT/.test(message)) {
    return 'The address in MONGODB_URI was not found. Check the spelling and your internet connection. If it is right and still fails, your network does not pass on this kind of address: in Atlas choose Connect > Drivers and an older driver version, which gives an address that starts with mongodb:// instead of mongodb+srv://.';
  }
  if (name === 'MongooseServerSelectionError' || name === 'MongoServerSelectionError' || /ECONNREFUSED|timed out/i.test(message)) {
    return isAtlas
      ? 'Atlas did not answer. Most of the time your internet address is not allowed yet, or it has changed: in Atlas open Security > Database & Network Access > IP Access List > Add IP Address, add your current address, wait a minute and try again. A free cluster that nobody used for 30 days is paused: open Clusters and press Resume.'
      : `MongoDB is not running at ${env.database.uri}. Start MongoDB on this computer (Windows: open "Services" and start "MongoDB Server"), or put the address of your Atlas database into ${SETTINGS}. MongoDB Compass alone is only a viewer, it does not run a database.`;
  }
  if (name === 'MongoParseError' || /Invalid scheme|Invalid connection string/i.test(message)) return `MONGODB_URI in ${SETTINGS} is not a MongoDB address (${message}).`;
  return null;
}
