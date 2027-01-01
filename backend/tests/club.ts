/// <reference types="vite/client" />
import { NextRequest } from 'next/server';
import { vi } from 'vitest';
import { ADMIN_COOKIE, startLogin } from '@/server/auth';
import { hashPassword } from '@/server/crypto';
import { Location, Player, Sport, User } from '@/server/models';

/* What the tests share: calling the API as somebody, making people, reading emails and changing the time. */

type Handler = (request: NextRequest, context: { params: Promise<Record<string, string>> }) => Promise<Response>;

const files = import.meta.glob<Record<string, Handler>>('../src/app/api/**/route.ts', { eager: true });

/** Every address of the API with its methods, for example { method: 'GET', path: '/api/children/[id]' }. */
export const routes = Object.entries(files)
  .filter(([file]) => !file.includes('[...'))
  .flatMap(([file, handlers]) => Object.entries(handlers).map(([method, handle]) => ({ method, path: file.slice('../src/app'.length, -'/route.ts'.length), handle })));

function routeFor(method: string, pathname: string) {
  const parts = pathname.split('/');
  // An address without a changing part wins, as it does in Next.js.
  const fitting = routes.filter((route) => route.method === method && route.path.split('/').length === parts.length && route.path.split('/').every((part, index) => part.startsWith('[') || part === parts[index]));
  const route = fitting.sort((a, b) => Number(a.path.includes('[')) - Number(b.path.includes('[')))[0];
  if (!route) throw new Error(`There is no route ${method} ${pathname}`);
  const params = route.path.split('/').flatMap((part, index) => (part.startsWith('[') ? [[part.slice(1, -1), parts[index]]] : []));
  return { handle: route.handle, params: Object.fromEntries(params) as Record<string, string> };
}

let address = 0;
/** Each test comes from its own internet address, so the limits of one test do not stop the next. */
export const nextAddress = () => ++address;

// The answers are checked field by field, so their type does not help here.
export type Reply = { status: number; json: any; headers: Headers; response: Response };

async function send(method: string, url: string, sent: unknown, headers: Record<string, string>): Promise<Reply> {
  const { handle, params } = routeFor(method, url.split('?')[0]);
  const body = sent === undefined ? undefined : sent instanceof FormData ? sent : JSON.stringify(sent);
  const request = new NextRequest(`http://localhost:8000${url}`, { method, body, headers: { 'x-forwarded-for': `10.0.0.${address}`, ...(body && !(body instanceof FormData) && { 'content-type': 'application/json' }), ...headers } });
  const response = await handle(request, { params: Promise.resolve(params) });
  const isJson = response.headers.get('content-type')?.includes('json');
  return { status: response.status, json: isJson ? await response.clone().json() : null, headers: response.headers, response };
}

const visitor = (headers: Record<string, string>) => ({
  call: (method: string, url: string, body?: unknown) => send(method, url, body, headers),
  get: (url: string) => send('GET', url, undefined, headers),
  post: (url: string, body: unknown = {}) => send('POST', url, body, headers),
  put: (url: string, body: unknown = {}) => send('PUT', url, body, headers),
  patch: (url: string, body: unknown = {}) => send('PATCH', url, body, headers),
  delete: (url: string) => send('DELETE', url, undefined, headers),
});

export const guest = visitor({});
export const withToken = (token: string) => visitor({ authorization: `Bearer ${token}` });
/** The Admin Panel in a browser. */
export const withCookie = (secret: string, more: Record<string, string> = {}) => visitor({ cookie: `${ADMIN_COOKIE}=${secret}`, origin: 'http://localhost:8000', ...more });

/** Somebody who is already logged in, in the app or in the Admin Panel. */
export async function loginAs(user: User, player?: Player) {
  const secret = await startLogin(user, player);
  return user.role === 'admin' ? withCookie(secret) : withToken(secret);
}

/** The fields of a form that were refused. */
export const wrong = ({ status, json }: Reply) => {
  if (status !== 422) throw new Error(`Expected 422 and got ${status}: ${JSON.stringify(json)}`);
  return Object.keys(json.errors).sort();
};

/** Only the date moves. Waiting for the database still works. */
export function travel(moment: Date | string | { seconds?: number; minutes?: number; hours?: number }) {
  const { seconds = 0, minutes = 0, hours = 0 } = typeof moment === 'string' || moment instanceof Date ? {} : moment;
  const now = typeof moment === 'string' || moment instanceof Date ? new Date(moment) : new Date(Date.now() + ((hours * 60 + minutes) * 60 + seconds) * 1000);
  vi.useFakeTimers({ toFake: ['Date'], now });
}

const password = await hashPassword('password');
let number = 0;

/** A verified parent with the password "password". */
export async function makeParent(changes: Partial<User> = {}) {
  number++;
  const now = new Date();
  const person = { role: 'parent' as const, first_name: 'Alex', last_name: 'Morgan', email: `parent${number}@example.com`, mobile: `+447700900${String(number).padStart(3, '0')}`, password, email_verified_at: now, terms_accepted_at: now };
  return (await User.create({ ...person, ...changes })).toObject();
}

export async function makeLists() {
  const sport = await Sport.create({ name: 'Tennis' });
  const location = await Location.create({ name: 'Riverside Courts' });
  return { sport_id: sport._id, location_id: location._id };
}

export async function makePlayer(parent: User, changes: Partial<Player> = {}) {
  const lists = { sport_id: 1, location_id: 1 };
  const child = { parent_id: parent._id, first_name: 'Mia', last_name: 'Morgan', date_of_birth: '2018-05-14', gender: 'female' as const, emergency_name: 'Sam Morgan', emergency_phone: '+447700900456', joined_on: '2026-01-05' };
  return (await Player.create({ ...child, ...lists, ...changes })).toObject();
}
