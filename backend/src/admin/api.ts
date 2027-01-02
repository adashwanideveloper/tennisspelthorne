'use client';

import { useCallback, useEffect, useState } from 'react';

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

/** Asks the server for something under /api/admin. The browser sends the login along as a cookie. */
export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  const response = await fetch(`/api/admin${path}`, {
    method,
    headers: { Accept: 'application/json', ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}) },
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new ApiError('The server cannot be reached. Check your connection and try again.', 0);
  });
  const json = await response.json().catch(() => null);

  if (response.ok) return json as T;
  // The login has ended, or the role has changed since the page was opened.
  if (response.status === 401) location.assign('/admin/login');
  if (json?.code === 'no_access') window.dispatchEvent(new Event('access'));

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
  const [again, setAgain] = useState(0);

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
  }, [path, again]);

  return { ...state, reload: useCallback(() => setAgain((count) => count + 1), []) };
}
