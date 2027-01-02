import { router, Stack, useLocalSearchParams } from 'expo-router';
import { CalendarPlus, ClipboardCheck, KeyRound, TicketCheck } from '../../../icons';
import { useEffect } from 'react';
import { Button } from '../../../components/Button';
import { PlayerProfile } from '../../../components/PlayerProfile';
import { Group, LinkRow } from '../../../components/Rows';
import { Loading, Problem } from '../../../components/Screen';
import { useSession } from '../../../lib/session';
import { useFeatures } from '../../../lib/useFeatures';
import type { Stage } from '../../../types';

const JOURNEY: Record<Stage, string> = { registered: 'Trial and membership', provisional: 'Trial and membership', offered: 'See the result and offer', closed: 'See the result', member: 'Trial and results', lapsed: 'Trial and results' };

const MEMBERSHIP: Record<Stage, string> = { registered: 'After the trial', provisional: 'After the trial', offered: 'Choose a plan', closed: 'Not possible right now', member: 'Plan, class and payments', lapsed: 'Start again' };

export default function ChildProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { players, playersError, reloadPlayers } = useSession();
  const { bookings, memberships } = useFeatures();
  const player = players?.find((item) => item.id === Number(id));

  useEffect(() => {
    if (!players) void reloadPlayers();
  }, [players, reloadPlayers]);

  if (!player) {
    return (
      <>
        {players ? <Problem message="This child is no longer on your account." retry={reloadPlayers} /> : playersError ? <Problem message={playersError} retry={reloadPlayers} /> : <Loading />}
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Button small kind="plain" title="Edit" accessibilityLabel={`Edit ${player.first_name}`} onPress={() => router.push(`/child/${id}/edit`)} />
          ),
        }}
      />
      <PlayerProfile
        player={player}
        first={(bookings || memberships) && (
          <Group>
            {bookings && <LinkRow icon={ClipboardCheck} title={JOURNEY[player.stage]} note={player.stage === 'registered' ? 'Next step: a trial' : player.status} onPress={() => router.push(`/child/${id}/result`)} />}
            {memberships && <LinkRow icon={TicketCheck} title="Membership" note={MEMBERSHIP[player.stage]} onPress={() => router.push(`/child/${id}/membership`)} />}
            {bookings && player.is_active && <LinkRow icon={CalendarPlus} title="Book a session" note="Trials and classes" onPress={() => router.navigate(`/book?view=find&player=${id}`)} />}
          </Group>
        )}
      >
        <Group>
          <LinkRow
            icon={KeyRound}
            title={player.has_login ? `${player.first_name}'s login` : `Give ${player.first_name} a login`}
            note={player.has_login ? 'Switched on' : bookings ? 'Lets them see their profile and sessions' : 'Lets them see their own profile'}
            onPress={() => router.push(`/child/${id}/login`)}
          />
        </Group>
      </PlayerProfile>
    </>
  );
}
