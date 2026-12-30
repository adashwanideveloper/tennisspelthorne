import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';
import { useSession } from './session';

type State<T> = { key: string | null; data: T | null; error: string | null };

/**
 * Loads data for a screen, and again each time the screen comes to the front. What was there stays visible meanwhile.
 * The data belongs to the person logged in: a tab can stay open behind a logout, and the next person must not see it.
 */
export function useLoad<T>(path: string | null) {
  const { user } = useSession();
  const key = path && user ? `${user.role} ${user.role === 'player' ? user.player.code : user.code} ${path}` : null;
  const [state, setState] = useState<State<T>>({ key: null, data: null, error: null });
  const [refreshing, setRefreshing] = useState(false);
  // A late answer for something chosen earlier is ignored.
  const wanted = useRef(key);
  wanted.current = key;
  const running = useRef<{ key: string; done: Promise<void> } | null>(null);

  const reload = useCallback(async () => {
    if (!path || !key) return;
    if (running.current?.key === key) return running.current.done;
    const done = api<T>('GET', path)
      .then(
        (data) => {
          if (wanted.current === key) setState({ key, data, error: null });
        },
        (error: Error) => {
          if (wanted.current === key) setState((old) => ({ key, data: old.key === key ? old.data : null, error: error.message }));
        },
      )
      .finally(() => {
        if (running.current?.done === done) running.current = null;
      });
    running.current = { key, done };
    return done;
  }, [path, key]);

  // Both, because a tab that was open behind a logout does not come "to the front" at the next login.
  useEffect(() => void reload(), [reload]);
  useFocusEffect(useCallback(() => void reload(), [reload]));

  const onRefresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  const current = state.key === key;
  return { data: current ? state.data : null, error: current ? state.error : null, reload, refreshing, onRefresh, setData: (data: T) => setState({ key, data, error: null }) };
}
