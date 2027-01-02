import type { NextRequest } from 'next/server';
import type { Section } from '@/shared/sections';
import { ADMIN_COOKIE, accountOf, isUsable, may, type Account } from './auth';
import { connect, databaseProblem } from './db';
import { env } from './env';
import { ApiError, notFound, Refused } from './errors';
import { limitRequests, limitTries, type LimitName } from './limits';
import { Token } from './models';

/*
 * Every route of the API is made with one of these three:
 *   open(…)   for everybody
 *   app(…)    for people who are logged in to the app
 *   admin(…)  for users of the Admin Panel whose role includes the section
 * They check the login and the role, read the request, and turn errors into answers the app and the Admin Panel understand.
 */

export type Call = {
  request: NextRequest;
  /** The fields that were sent. Spaces around a text are removed, and an empty text is null. */
  body: Record<string, unknown>;
  query: URLSearchParams;
  params: Record<string, string>;
  /** The number in the address, for example 7 in /children/7. */
  id: number;
};
export type LoggedIn = Call & { account: Account };

/** A plain object is sent as JSON. */
type Answer = Promise<Response | object>;
type Options = { limit?: LimitName };
type Context = { params: Promise<Record<string, string>> };

export const open = (handle: (call: Call) => Answer, { limit }: Options = {}) =>
  route(async (call) => {
    limitRequests(addressOf(call.request));
    if (limit) await limitTries(limit, addressOf(call.request), personIn(call.body));
    return handle(call);
  });

/** `beforeTerms`: also for parents who have not accepted the terms yet. The club adds some parents itself. */
export const app = (roles: Account['role'][], handle: (call: LoggedIn) => Answer, { limit, beforeTerms }: Options & { beforeTerms?: boolean } = {}) =>
  route(async (call) => {
    const account = await logIn(call.request, bearer(call.request), roles);
    if (!beforeTerms && account.role === 'parent' && !account.user.terms_accepted_at) {
      throw new ApiError('terms_required', 'Please accept the terms and privacy policy to continue.', 403);
    }
    if (limit) await limitTries(limit, addressOf(call.request), `#${account.user._id}`);
    return handle({ ...call, account });
  });

/**
 * Reading needs "see", everything else "change".
 * `everybody` is for all who can log in to the Admin Panel, `full` only for Admins with access to everything.
 */
export const admin = (section: Section | 'everybody' | 'full', handle: (call: LoggedIn) => Answer, { limit }: Options = {}) =>
  route(async (call) => {
    const { request } = call;
    const cookie = request.cookies.get(ADMIN_COOKIE)?.value;
    if (cookie && !isSafe(request) && !isOwnPage(request)) throw new ApiError('forbidden', 'This request came from another website.', 403);

    const account = await logIn(request, cookie, ['admin']);
    const allowed = section === 'everybody' || (section === 'full' ? !!account.staffRole?.is_full : may(account, section, isSafe(request) ? 'see' : 'change'));
    if (!allowed) throw new ApiError('no_access', 'Your role does not include this. Please ask an Admin of the club.', 403);
    if (limit) await limitTries(limit, addressOf(request), `#${account.user._id}`);
    return handle({ ...call, account });
  });

/** The answer after something new was made. */
export const created = (answer: object) => Response.json(answer, { status: 201 });

function route(handle: (call: Call) => Answer) {
  return async (request: NextRequest, context: Context): Promise<Response> => {
    try {
      // Addresses without a changing part have no params at all.
      const params = (await context.params) ?? {};
      if (params.id !== undefined && !/^\d{1,15}$/.test(params.id)) throw notFound();
      await connect();
      const answer = await handle({ request, params, id: Number(params.id), query: request.nextUrl.searchParams, body: await bodyOf(request) });
      return answer instanceof Response ? answer : Response.json(answer);
    } catch (error) {
      return refusal(error);
    }
  };
}

async function logIn(request: NextRequest, secret: string | undefined, roles: Account['role'][]) {
  const account = await accountOf(secret);
  limitRequests(account?.token ?? addressOf(request));
  if (!account) throw new ApiError('unauthenticated', 'Please log in again.', 401);
  if (!roles.includes(account.role)) throw new ApiError('forbidden', 'You do not have access to this.', 403);
  if (!isUsable(account)) {
    await Token.deleteOne({ _id: account.token });
    throw new ApiError('account_inactive', 'This account is switched off. Please contact the club.', 403);
  }
  return account;
}

const bearer = (request: NextRequest) => /^Bearer (\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1];
const isSafe = (request: NextRequest) => ['GET', 'HEAD'].includes(request.method);

/** Browsers send the address of the page with every change. A form on another website cannot use somebody's login. */
function isOwnPage(request: NextRequest) {
  const origin = request.headers.get('origin');
  const own = [request.headers.get('x-forwarded-host'), request.headers.get('host'), new URL(env.url).host];
  return !origin || (URL.canParse(origin) && own.includes(new URL(origin).host));
}

export const addressOf = (request: { headers: Headers }) => request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';

function personIn({ login, email }: Record<string, unknown>) {
  const name = login ?? email;
  return typeof name === 'string' ? name.toLowerCase() : '';
}

const MAX_JSON = 1_000_000;
const MAX_UPLOAD = 10_000_000;

async function bodyOf(request: NextRequest): Promise<Record<string, unknown>> {
  if (isSafe(request)) return {};
  const isForm = request.headers.get('content-type')?.startsWith('multipart/form-data') ?? false;
  if (Number(request.headers.get('content-length') ?? 0) > (isForm ? MAX_UPLOAD : MAX_JSON)) {
    throw isForm ? new Refused({ photo: 'Choose a smaller file, up to 8 MB.' }) : new ApiError('too_large', 'This is too much text.', 413);
  }
  const sent: unknown = isForm ? Object.fromEntries(await request.formData().catch(() => new FormData())) : await request.json().catch(() => ({}));
  return sent && typeof sent === 'object' && !Array.isArray(sent) ? tidy(sent as Record<string, unknown>) : {};
}

/** Spaces at the start and the end are typing mistakes, except in a password. */
export const tidy = (fields: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, typeof value !== 'string' ? value : (key.includes('password') ? value : value.trim()) || null]));

const TAKEN: Record<string, string> = {
  email: 'This email address already has an account.',
  mobile: 'This mobile number already has an account.',
  name: 'This name is already in the list.',
};

function refusal(error: unknown): Response {
  if (error instanceof Refused) return Response.json({ message: error.message, errors: Object.fromEntries(Object.entries(error.fields).map(([field, text]) => [field, [text]])) }, { status: 422 });
  if (error instanceof ApiError) return Response.json({ code: error.code, message: error.message }, { status: error.status });

  // Two people saved the same email, mobile or name at the same moment. The index of the database stopped the second one.
  const { code, keyPattern } = (error ?? {}) as { code?: unknown; keyPattern?: Record<string, unknown> };
  const field = code === 11000 ? Object.keys(keyPattern ?? {}).find((key) => key in TAKEN) : undefined;
  if (field) return refusal(new Refused({ [field]: TAKEN[field] }));

  const problem = databaseProblem(error);
  console.error(problem ?? error);
  if (!problem) return Response.json({ message: 'Something went wrong on the server.' }, { status: 500 });
  return Response.json({ message: process.env.NODE_ENV === 'development' ? problem : 'The database cannot be reached right now.' }, { status: 503 });
}
