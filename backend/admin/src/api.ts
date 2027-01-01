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
    /** A short name for the reason, when the server gives one. */
    readonly code: string | null = null,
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

  throw new ApiError(message, response.status, fields, json?.code ?? null);
}

/** Saves a file from the server, such as a list for Excel. */
export async function download(path: string) {
  const response = await fetch(`/api/admin${path}`, { headers: { Authorization: `Bearer ${session.token}` } }).catch(() => null);
  if (!response?.ok) throw new ApiError('The file could not be made. Please try again.', response?.status ?? 0);

  const link = document.createElement('a');
  link.href = URL.createObjectURL(await response.blob());
  link.download = /filename="?([^";]+)/.exec(response.headers.get('Content-Disposition') ?? '')?.[1] ?? 'list.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

/** Loads data for a page and keeps the previous result on screen while a new one loads. Loads again when `version` changes. */
export function useApi<T>(path: string, version = 0) {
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
  }, [path, version, again]);

  return { ...state, reload: useCallback(() => setAgain((count) => count + 1), []) };
}
