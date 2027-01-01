import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { SessionFacts } from '../../components/SessionFacts';
import { FormMessage, Loading, Problem, Screen } from '../../components/Screen';
import { Tag } from '../../components/Sessions';
import { useToast } from '../../components/Toast';
import { Body, Heading } from '../../components/Type';
import { Info } from '../../icons';
import { api, ApiError } from '../../lib/api';
import { hours } from '../../lib/format';
import { useSession } from '../../lib/session';
import { useLoad } from '../../lib/useLoad';
import { useOptions } from '../../lib/useOptions';
import { color } from '../../theme';
import type { Booking, OpenSession } from '../../types';

/** One session, and the button that books it for the chosen child. */
export default function SessionScreen() {
  const { id, player: playerId } = useLocalSearchParams<{ id: string; player: string }>();
  const { players, reloadPlayers } = useSession();
  const player = players?.find((item) => item.id === Number(playerId));
  const { data: session, error, reload } = useLoad<OpenSession>(`/sessions/${id}?player_id=${playerId}`);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const toast = useToast();
  const online = useOptions()?.pays_online;

  if (!session || !player) return error ? <Problem message={error} retry={reload} /> : <Loading />;

  const book = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const booking = await api<Booking>('POST', '/bookings', { session_id: session.id, player_id: player.id, price_pence: session.price_pence });
      void reloadPlayers();
      toast(`${player.first_name} is booked`);
      router.replace(`/booking/${booking.id}`);
    } catch (e) {
      setMessage((e as ApiError).message);
      setBusy(false);
      // The last place or the last free place may have gone. Or the booking was made, and only the answer got lost.
      void reload();
      void reloadPlayers();
    }
  };

  return (
    <Screen>
      <Tag text={session.kind === 'trial' ? 'Trial' : 'Class'} tone={session.kind === 'trial' ? 'good' : 'info'} />
      <Heading className="mb-1 mt-2">{session.name}</Heading>
      <Body muted className="mb-5">{session.description ?? `${session.sport.name}, ${session.level.toLowerCase()} level`}</Body>
      {message && session.state !== 'booked' && <FormMessage text={message} />}
      <SessionFacts session={session} />

      <View className="rounded-[20px] bg-brand-tint p-4" style={{ borderCurve: 'continuous' }}>
        <View className="flex-row items-end justify-between gap-3">
          <View className="min-w-0 flex-1">
            <Text className="text-[14px] leading-[19px] font-medium text-slate">For {player.name}</Text>
            <Text className="text-[24px] leading-[30px] font-bold tracking-[-0.5px] text-ink">{session.price}</Text>
          </View>
          <Text className="pb-1 text-[15px] leading-[20px] font-semibold text-ink">{session.seats_left === 0 ? 'Full' : `${session.seats_left} of ${session.capacity} places left`}</Text>
        </View>
        {session.price_pence > 0
          ? <Text className="mt-1 text-[14px] leading-[19px] font-normal text-slate">{session.kind === 'trial' ? 'The free places are taken. ' : ''}{online ? 'Pay by card after booking, or at the club.' : 'Please pay at the club.'}</Text>
          : session.free_left !== null && <Text className="mt-1 text-[14px] leading-[19px] font-normal text-slate">{session.free_left === 1 ? 'This is the last free place.' : `${session.free_left} free places left.`}</Text>}
        {session.state === 'open' ? <Button title={`Book for ${player.first_name}`} onPress={book} busy={busy} className="mt-3.5" /> : (
          <View className="mt-3.5 flex-row gap-2.5 rounded-[16px] bg-white p-3.5">
            <Info size={20} color={color.brand} strokeWidth={2.2} />
            <Text className="flex-1 text-[15px] leading-[21px] font-medium text-ink">{session.reason ?? 'This session is full.'}</Text>
          </View>
        )}
      </View>
      {session.state === 'open' && <Text className="mt-3 text-center text-[14px] leading-[19px] font-normal text-slate">You can cancel or move it until {hours(session.cancel_hours)} before the start.</Text>}
    </Screen>
  );
}
