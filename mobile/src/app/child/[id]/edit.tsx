import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { ChildForm } from '../../../components/ChildForm';
import { Loading, Problem } from '../../../components/Screen';
import { useSession } from '../../../lib/session';

export default function EditChild() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { players, playersError, reloadPlayers, putPlayer } = useSession();
  const player = players?.find((item) => item.id === Number(id));

  useEffect(() => {
    if (!players) void reloadPlayers();
  }, [players, reloadPlayers]);

  if (!player) return players || playersError ? <Problem message={playersError ?? 'This child is no longer on your account.'} retry={reloadPlayers} /> : <Loading />;

  return (
    <ChildForm
      player={player}
      onSaved={(saved) => {
        putPlayer(saved);
        router.back();
      }}
    />
  );
}
