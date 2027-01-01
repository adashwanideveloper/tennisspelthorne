import { router } from 'expo-router';
import { View } from 'react-native';
import { ClubLinks } from '../components/ClubLinks';
import { MemberPass } from '../components/MemberPass';
import { PlayerProfile } from '../components/PlayerProfile';
import { BookingCard } from '../components/Sessions';
import { Body, Section } from '../components/Type';
import { useSession } from '../lib/session';
import { useLoad } from '../lib/useLoad';
import type { Overview } from '../types';

/** What a child sees with their own login: their card and their next sessions, and nothing they can change. */
export default function PlayerHome() {
  const { user } = useSession();
  const { data } = useLoad<Overview>('/overview');
  if (user?.role !== 'player') return null;

  return (
    <PlayerProfile
      player={user.player}
      top
      first={data && (
        <>
        {data.memberships.map((membership) => <View key={membership.id} className="mb-6"><MemberPass membership={membership} /></View>)}
        <View className="mb-5">
          <Section className="mb-2.5">Next up</Section>
          {data.next.length === 0 && <Body muted>Nothing is booked right now.</Body>}
          {data.next.map((booking) => <BookingCard key={booking.id} booking={booking} showPlayer={false} onPress={() => router.push(`/booking/${booking.id}`)} />)}
        </View>
        </>
      )}
    >
      <ClubLinks />
    </PlayerProfile>
  );
}
