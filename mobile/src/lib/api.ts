import { getApiUrl } from '../config';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** Set by the server when the app should do something, for example "email_not_verified". */
    readonly code: string | null = null,
    /** First message for each field the server refused. */
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

let token: string | null = null;
let onLoggedOut: (message: string | null) => void = () => {};

export const setToken = (value: string | null) => {
  token = value;
};

/** Called when the server no longer accepts the login. */
export const whenLoggedOut = (handler: typeof onLoggedOut) => {
  onLoggedOut = handler;
};

const TIMEOUT = 20_000;
// A coach's video can take a while on mobile data.
const UPLOAD_TIMEOUT = 300_000;

export async function api<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: Record<string, unknown> | FormData): Promise<T> {
  const isForm = body instanceof FormData;
  const sentToken = token;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), isForm ? UPLOAD_TIMEOUT : TIMEOUT);

  let status: number;
  let json: any;
  try {
    const response = await fetch(`${getApiUrl()}${path}`, {
      method,
      signal: abort.signal,
      headers: {
        Accept: 'application/json',
        // Without this, a free ngrok address answers with its own warning page.
        'ngrok-skip-browser-warning': '1',
        ...(sentToken ? { Authorization: `Bearer ${sentToken}` } : {}),
        ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
      },
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
    });
    status = response.status;
    json = await response.json().catch(() => null);
  } catch {
    throw new ApiError('We cannot reach the club right now. Check your internet connection and try again.', 0);
  } finally {
    clearTimeout(timer);
  }

  if (status >= 200 && status < 300 && json) return json.data as T;

  const code: string | null = json?.code ?? null;
  if (sentToken && sentToken === token && (status === 401 || code === 'account_inactive')) {
    onLoggedOut(status === 401 ? 'Please log in again.' : json.message);
  }

  const fields = Object.fromEntries(Object.entries((json?.errors ?? {}) as Record<string, string[]>).map(([key, messages]) => [key, messages[0]]));
  const message =
    status === 422 && Object.keys(fields).length > 0
      ? 'Please check the highlighted fields.'
      : status >= 500 || !json?.message
        ? 'Something went wrong. Please try again in a moment.'
        : status === 404
          ? 'This is no longer available.'
          : json.message;

  throw new ApiError(message, status, code, fields);
}
