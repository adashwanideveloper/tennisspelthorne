import dns from 'node:dns';
import mongoose, { type Model, type Schema } from 'mongoose';
import { env, SETTINGS } from './env';

const kept = globalThis as typeof globalThis & { database?: Promise<unknown> };

/** The database cannot be used. The message says in plain words what to do about it. */
export class DatabaseProblem extends Error {}

/**
 * Opens the connection to MongoDB once and keeps it, also when Next.js loads the code again while developing.
 * `mayBeEmpty` is for the commands that fill the database. The server cannot work without the texts of the club.
 */
export function connect({ mayBeEmpty = false } = {}) {
  const { uri, name } = env.database;
  const open = async () => {
    // 38 letters are the limit of a free database in Atlas.
    if (!/^(?!(admin|local|config)$)[\w-]{1,38}$/i.test(name)) {
      throw new DatabaseProblem(`MONGODB_DB in ${SETTINGS} cannot be "${name}". Use only letters, numbers, - and _ (at most 38), for example spelthorne. The names admin, local and config belong to MongoDB itself.`);
    }
    return mongoose.connect(uri, {
      dbName: name,
      // Collections and indexes are made by `npm run setup`, not by the first visitor.
      autoIndex: false,
      autoCreate: false,
      promoteBuffers: true,
      serverSelectionTimeoutMS: isAtlas(uri) ? 15_000 : 6000,
    });
  };

  kept.database ??= open()
    .catch((error) => {
      // Many home networks do not answer the special question behind a mongodb+srv address. These public servers do.
      if (!/query(Srv|Txt)/.test(String(error))) throw error;
      dns.setServers(['1.1.1.1', '8.8.8.8']);
      return open();
    })
    .then(async () => {
      if (mayBeEmpty || (await mongoose.connection.collection('pages').findOne({}, { projection: { _id: 1 } }))) return;
      throw new DatabaseProblem(`The database "${name}" at ${placeOf(uri)} is still empty. Run this in the folder backend, then load this page again: npm run setup`);
    })
    .catch((error) => {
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

const isAtlas = (uri: string) => uri.includes('mongodb.net');

/** The address without user name and password. */
export const placeOf = (uri: string) => uri.replace(/^mongodb(\+srv)?:\/\/([^/?]*@)?/, '').split(/[/?]/)[0];

/** Says in plain words why the database cannot be used. Null for any other kind of error. */
export function databaseProblem(error: unknown): string | null {
  if (error instanceof DatabaseProblem) return error.message;
  const { name = '', message = '', code } = (error ?? {}) as { name?: string; message?: string; code?: unknown };

  if (/<db_password>|<password>/.test(env.database.uri)) return `MONGODB_URI in ${SETTINGS} still contains <db_password>. Put the password of your database user there, without the < and >.`;
  if (/auth/i.test(message) || code === 8000 || code === 18) {
    return 'The user name or the password in MONGODB_URI is not right. In Atlas this is the user under Security > Database & Network Access > Database Users, not your Atlas login. A password with only letters and numbers is the easiest: characters such as @ : / # must be written as %40 %3A %2F %23.';
  }
  if (/query(Srv|Txt)|ENOTFOUND|EAI_AGAIN|ETIMEOUT/.test(message)) {
    return 'The address in MONGODB_URI was not found. Check the spelling and your internet connection. If it is right and still fails, your network does not pass on this kind of address: in Atlas choose Connect > Drivers and an older driver version, which gives an address that starts with mongodb:// instead of mongodb+srv://.';
  }
  if (name === 'MongooseServerSelectionError' || name === 'MongoServerSelectionError' || /ECONNREFUSED|timed out/i.test(message)) {
    return isAtlas(env.database.uri)
      ? 'Atlas did not answer. Most of the time your internet address is not allowed yet, or it has changed: in Atlas open Security > Database & Network Access > IP Access List > Add IP Address, add your current address, wait a minute and try again. A free cluster that nobody used for 30 days is paused: open Clusters and press Resume.'
      : `MongoDB is not running at ${placeOf(env.database.uri)}. Start MongoDB on this computer (Windows: open "Services" and start "MongoDB Server"), or put the address of your Atlas database into ${SETTINGS}. MongoDB Compass alone is only a viewer, it does not run a database.`;
  }
  if (code === 13297) return `MongoDB already has the database "${env.database.name}", written with other capital letters. Write it in MONGODB_DB in ${SETTINGS} exactly as you see it in Compass.`;
  if (name === 'MongoParseError' || /Invalid scheme|Invalid connection string/i.test(message)) return `MONGODB_URI in ${SETTINGS} is not a MongoDB address (${message}).`;
  return null;
}
