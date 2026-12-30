import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { genders, longDate, phone } from '../lib/format';
import type { Player } from '../types';
import { Avatar } from './Players';
import { Fact, Group } from './Rows';
import { Screen } from './Screen';
import { Heading, Small } from './Type';

/** A player's page: seen by the parent, and by the child when they use their own login. */
export function PlayerProfile({ player, top, children }: { player: Player; top?: number; children?: ReactNode }) {
  return (
    <Screen contentContainerStyle={top ? { paddingTop: top } : undefined}>
      <View style={styles.head}>
        <Avatar player={player} size={68} />
        <View style={styles.flex}>
          <Heading style={styles.name}>{player.name}</Heading>
          <Small selectable>{player.code}</Small>
        </View>
      </View>
      <Group>
        <Fact label="Status" value={player.status} />
        <Fact label="Age" value={`${player.age} (${longDate(player.date_of_birth)})`} />
        <Fact label="Gender" value={genders[player.gender]} />
        <Fact label="Sport" value={player.sport?.name ?? 'Not chosen'} />
        <Fact label="Location" value={player.location?.name ?? 'Not chosen'} />
        {player.experience && <Fact label="Experience" value={player.experience} />}
      </Group>
      <Group title="Emergency contact">
        <Fact label="Name" value={[player.emergency_name, player.emergency_relationship && `(${player.emergency_relationship})`].filter(Boolean).join(' ')} />
        {player.emergency_phone && <Fact label="Phone" value={phone(player.emergency_phone)} href={`tel:${player.emergency_phone}`} />}
      </Group>
      {children}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 4, marginBottom: 20 },
  name: { fontSize: 22, lineHeight: 28 },
});
