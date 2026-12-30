import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useSession } from './session';

/** The children on this account, refreshed each time the screen comes to the front. */
export function usePlayers() {
  const { players, playersError, reloadPlayers } = useSession();
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(useCallback(() => void reloadPlayers(), [reloadPlayers]));

  const onRefresh = async () => {
    setRefreshing(true);
    await reloadPlayers();
    setRefreshing(false);
  };

  return { players, error: playersError, refreshing, onRefresh, retry: () => void reloadPlayers() };
}
