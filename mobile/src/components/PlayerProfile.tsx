import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { genders, longDate, phone } from '../lib/format';
import { color, contentWidth, surface } from '../theme';
import type { Player } from '../types';
import { CourtLines } from './Court';
import { Avatar } from './Players';
import { Fact, Group } from './Rows';
import { ScreenStatusBar } from './Screen';
import { Heading } from './Type';

/** A player's page: seen by the parent, and by the child when they use their own login. */
export function PlayerProfile({ player, children }: { player: Player; children?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={styles.page} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }} contentInsetAdjustmentBehavior="never">
      <ScreenStatusBar style="light" />
      <View style={[styles.under, { backgroundColor: surface(player.id) }]} />
      <View style={[styles.head, { backgroundColor: surface(player.id), paddingTop: insets.top + 72 }]}>
        <CourtLines width={170} top={insets.top + 56} />
        <View style={styles.headRow}>
          <Heading style={styles.name}>{player.first_name}{'\n'}{player.last_name}</Heading>
          <Avatar player={player} size={96} onCard />
        </View>
      </View>
      <View style={styles.content}>
        <Group>
          <Fact label="Player ID" value={player.code} />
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
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.bg },
  under: { position: 'absolute', top: -600, left: 0, right: 0, height: 600 },
  head: { overflow: 'hidden', paddingHorizontal: 20, paddingBottom: 24 },
  headRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 16, width: '100%', maxWidth: contentWidth - 40, alignSelf: 'center' },
  name: { flex: 1, color: color.white, fontSize: 33, lineHeight: 38 },
  content: { padding: 20, width: '100%', maxWidth: contentWidth, alignSelf: 'center' },
});
