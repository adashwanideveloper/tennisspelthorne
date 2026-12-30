import { useCallback, useEffect, useState } from 'react';

const TOKEN_KEY = 'admin_token';

export const session = {
  get token() {
    return localStorage.getItem(TOKEN_KEY);
  },
  start(token: string) {
    localStorage.setItem(TOKEN_KEY, token);
    window.dispatchEvent(new Event('session'));
  },
  end() {
    localStorage.removeItem(TOKEN_KEY);
    window.dispatchEvent(new Event('session'));
  },
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** First message for each field the server refused. */
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  let response: Response;

  try {
    response = await fetch(`/api/admin${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(session.token ? { Authorization: `Bearer ${session.token}` } : {}),
        ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
      },
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('The server cannot be reached. Check your connection and try again.', 0);
  }

  const json = await response.json().catch(() => null);

  if (response.ok) return json as T;
  if (response.status === 401 && session.token) session.end();

  const fields = Object.fromEntries(Object.entries((json?.errors ?? {}) as Record<string, string[]>).map(([key, messages]) => [key, messages[0]]));
  const message =
    response.status === 422 && Object.keys(fields).length > 0
      ? 'Please check the highlighted fields.'
      : response.status >= 500 || !json?.message
        ? 'Something went wrong on the server. Please try again.'
        : response.status === 404
          ? 'This record no longer exists.'
          : json.message;

  throw new ApiError(message, response.status, fields);
}

/** Loads data for a page and keeps the previous result on screen while a new one loads. */
export function useApi<T>(path: string) {
  const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean }>({ data: null, error: null, loading: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let current = true;
    setState((previous) => ({ ...previous, loading: true, error: null }));
    api<T>('GET', path).then(
      (data) => current && setState({ data, error: null, loading: false }),
      (error: Error) => current && setState((previous) => ({ ...previous, error: error.message, loading: false })),
    );
    return () => {
      current = false;
    };
  }, [path, version]);

  return { ...state, reload: useCallback(() => setVersion((v) => v + 1), []) };
}
