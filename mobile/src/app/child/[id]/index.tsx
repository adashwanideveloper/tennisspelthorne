import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { PlayerProfile } from '../../../components/PlayerProfile';
import { Group, LinkRow } from '../../../components/Rows';
import { Loading, Problem } from '../../../components/Screen';
import { useSession } from '../../../lib/session';
import { color, font } from '../../../theme';

export default function ChildProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { players, playersError, reloadPlayers } = useSession();
  const player = players?.find((item) => item.id === Number(id));

  useEffect(() => {
    if (!players) void reloadPlayers();
  }, [players, reloadPlayers]);

  if (!player) {
    return (
      <>
        <Stack.Screen options={{ headerTintColor: color.courtDeep }} />
        {players ? <Problem message="This child is no longer on your account." retry={reloadPlayers} /> : playersError ? <Problem message={playersError} retry={reloadPlayers} /> : <Loading />}
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={() => router.push(`/child/${id}/edit`)} hitSlop={12} style={styles.edit} accessibilityRole="button" accessibilityLabel={`Edit ${player.first_name}`}>
              <Text style={styles.editText}>Edit</Text>
            </Pressable>
          ),
        }}
      />
      <PlayerProfile player={player}>
        <Group>
          <LinkRow
            title={player.has_login ? `${player.first_name}'s login` : `Give ${player.first_name} a login`}
            note={player.has_login ? 'Switched on' : 'Lets them see their own profile'}
            onPress={() => router.push(`/child/${id}/login`)}
          />
        </Group>
      </PlayerProfile>
    </>
  );
}

const styles = StyleSheet.create({
  edit: { paddingHorizontal: 12, paddingVertical: 6 },
  editText: { color: color.white, fontFamily: font.label, fontSize: 17 },
});
