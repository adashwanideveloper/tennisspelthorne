import type { ReactNode } from 'react';
import { View } from 'react-native';
import { genders, longDate, phone } from '../lib/format';
import type { Player } from '../types';
import { PlayerPass } from './Players';
import { Fact, Group } from './Rows';
import { Columns, Screen } from './Screen';

/** A player's page: seen by the parent, and by the child when they use their own login. */
export function PlayerProfile({ player, top, first, children }: { player: Player; top?: boolean; first?: ReactNode; children?: ReactNode }) {
  return (
    <Screen top={top} wide>
      <Columns>
        <>
          <View className="mb-6"><PlayerPass player={player} /></View>
          {first}
        </>
        <>
          <Group title="Details">
            <Fact label="Status" value={player.status} />
            <Fact label="Date of birth" value={longDate(player.date_of_birth)} />
            <Fact label="Gender" value={genders[player.gender]} />
            <Fact label="Sport" value={player.sport?.name ?? 'Not chosen'} />
            <Fact label="Training location" value={player.location?.name ?? 'Not chosen'} />
            {player.experience && <Fact label="Playing experience" value={player.experience} />}
          </Group>
          <Group title="Emergency contact">
            <Fact label={player.emergency_relationship ?? 'Name'} value={player.emergency_name ?? 'Not given'} />
            {player.emergency_phone && <Fact label="Phone" value={phone(player.emergency_phone)} href={`tel:${player.emergency_phone}`} />}
          </Group>
          {children}
        </>
      </Columns>
    </Screen>
  );
}
