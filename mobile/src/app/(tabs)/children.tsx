import { router } from 'expo-router';
import { RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { PlayerRow } from '../../components/Players';
import { Group } from '../../components/Rows';
import { Loading, Problem, Screen } from '../../components/Screen';
import { usePlayers } from '../../lib/usePlayers';
import { color } from '../../theme';

export default function Children() {
  const { players, error, refreshing, onRefresh, retry } = usePlayers();
  const insets = useSafeAreaInsets();

  if (!players) return error ? <Problem message={error} retry={retry} /> : <Loading />;

  return (
    <Screen
      title="Children"
      intro={players.length ? undefined : 'Each child gets a player profile with their own Player ID.'}
      contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: 28 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.court} colors={[color.court]} progressViewOffset={insets.top} />}
    >
      {players.length > 0 && (
        <Group>{players.map((player) => <PlayerRow key={player.id} player={player} onPress={() => router.push(`/child/${player.id}`)} />)}</Group>
      )}
      <Button title="Add a child" onPress={() => router.push('/child/new')} />
    </Screen>
  );
}
