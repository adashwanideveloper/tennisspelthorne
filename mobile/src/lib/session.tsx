import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ParentUser, Player, User } from '../types';
import { api, ApiError, setToken, whenLoggedOut } from './api';
import { CAN_CHANGE_SERVER, setApiUrl } from '../config';
import { pushToken } from './pushToken';
import { serverStore, tokenStore } from './storage';

type Session = {
  /** "offline" means there is a saved login, but the server could not be reached to open it. */
  status: 'starting' | 'offline' | 'ready';
  user: User | null;
  /** Shown on the login screen after the server ended the session. */
  notice: string | null;
  retry: () => void;
  logIn: (result: { token: string; user: User }) => Promise<void>;
  logOut: () => void;
  /** After the account was deleted: the server has already ended the login. */
  endSession: () => void;
  setUser: (user: User) => void;
  players: Player[] | null;
  playersError: string | null;
  reloadPlayers: () => Promise<void>;
  putPlayer: (player: Player) => void;
};

const SessionContext = createContext<Session | null>(null);

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession needs a SessionProvider');
  return session;
}

/** For screens that only a parent can open. */
export function useParent() {
  const session = useSession();
  return { ...session, user: session.user as ParentUser };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Session['status']>('starting');
  const [user, setUser] = useState<User | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [players, setPlayers] = useState<Player[] | null>(null);
  const [playersError, setPlayersError] = useState<string | null>(null);
  // Goes up at every login and logout, so a late answer for the previous person is ignored.
  const visit = useRef(0);

  const end = useCallback((message: string | null) => {
    visit.current += 1;
    setToken(null);
    void tokenStore.clear();
    setUser(null);
    setPlayers(null);
    setPlayersError(null);
    setNotice(message);
    setStatus('ready');
  }, []);

  const start = useCallback(async () => {
    setStatus('starting');
    const server = CAN_CHANGE_SERVER ? await serverStore.get().catch(() => null) : null;
    if (server) setApiUrl(server);
    const token = await tokenStore.get().catch(() => null);
    if (!token) return setStatus('ready');
    setToken(token);
    try {
      setUser(await api<User>('GET', '/profile'));
      setStatus('ready');
    } catch (error) {
      // A refused login has already been ended by the API client.
      if ((error as ApiError).status !== 401 && (error as ApiError).code !== 'account_inactive') setStatus('offline');
    }
  }, []);

  useEffect(() => {
    whenLoggedOut(end);
    void start();
  }, [end, start]);

  // The home screen and a new login ask at the same moment, so they share one request.
  const loading = useRef<{ visit: number; done: Promise<void> } | null>(null);
  const reloadPlayers = useCallback(() => {
    const current = visit.current;
    if (loading.current?.visit === current) return loading.current.done;
    const done = api<Player[]>('GET', '/children')
      .then(
        (list) => {
          if (current !== visit.current) return;
          setPlayers(list);
          setPlayersError(null);
        },
        (error: Error) => {
          if (current === visit.current) setPlayersError(error.message);
        },
      )
      .finally(() => {
        if (loading.current?.visit === current) loading.current = null;
      });
    loading.current = { visit: current, done };
    return done;
  }, []);

  // The home screen can stay open behind a logout, so it does not notice the next login by itself.
  // The server shows a family only after the terms.
  const parent = user?.role === 'parent' && user.terms_accepted ? user.code : null;
  useEffect(() => {
    if (parent) void reloadPlayers();
  }, [parent, reloadPlayers]);

  const value = useMemo<Session>(
    () => ({
      status,
      user,
      notice,
      players,
      playersError,
      reloadPlayers,
      retry: () => void start(),
      logIn: async ({ token, user: person }) => {
        visit.current += 1;
        setToken(token);
        await tokenStore.set(token);
        setNotice(null);
        setPlayers(null);
        setUser(person);
        setStatus('ready');
      },
      logOut: () => {
        api('POST', '/auth/logout', { push_token: pushToken() }).catch(() => {});
        end(null);
      },
      endSession: () => end(null),
      setUser,
      putPlayer: (player) =>
        setPlayers((list) => {
          if (!list) return [player];
          return list.some((item) => item.id === player.id) ? list.map((item) => (item.id === player.id ? player : item)) : [...list, player];
        }),
    }),
    [status, user, notice, players, playersError, reloadPlayers, start, end],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
