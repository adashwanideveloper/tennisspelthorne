import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button } from '../../../components/Button';
import { Confirm } from '../../../components/Dialog';
import { Avatar } from '../../../components/Players';
import { SessionFacts } from '../../../components/SessionFacts';
import { Loading, Problem, Screen } from '../../../components/Screen';
import { DayTile, Tag } from '../../../components/Sessions';
import { useToast } from '../../../components/Toast';
import { Small } from '../../../components/Type';
import { ArrowRight, CalendarSync, CalendarX, ClipboardCheck, CreditCard } from '../../../icons';
import { api } from '../../../lib/api';
import { hours } from '../../../lib/format';
import { pay } from '../../../lib/pay';
import { useSession } from '../../../lib/session';
import { useLoad } from '../../../lib/useLoad';
import { useOptions } from '../../../lib/useOptions';
import { color, passFor } from '../../../theme';
import type { Booking } from '../../../types';

export default function BookingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, reloadPlayers } = useSession();
  const { data: booking, error, reload, setData } = useLoad<Booking>(`/bookings/${id}`);
  const [cancelling, setCancelling] = useState(false);
  const toast = useToast();

  if (!booking) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const { session, player } = booking;
  // A child can look, but the parent decides.
  const canChange = booking.can_change && user?.role === 'parent';

  return (
    <Screen>
      <Ticket booking={booking} />
      {booking.owes_payment && user?.role === 'parent' && <PayBooking booking={booking} />}
      <SessionFacts session={session} short />

      {booking.has_result && user?.role === 'parent' && <Button title="See the result" icon={ClipboardCheck} onPress={() => router.push(`/child/${player.id}/result`)} className="mb-3" />}
      {canChange && (
        <View className="gap-2.5">
          <Button title="Move to another date" kind="soft" icon={CalendarSync} onPress={() => router.push(`/booking/${booking.id}/move`)} />
          <Button title="Cancel booking" kind="danger" icon={CalendarX} onPress={() => setCancelling(true)} />
          <Small className="text-center">Possible until {hours(session.cancel_hours)} before the start.</Small>
        </View>
      )}
      {booking.is_upcoming && !booking.can_change && user?.role === 'parent' && <Small className="mb-3 text-center">It is too late to cancel or move this in the app. Please contact the club.</Small>}
      {booking.is_upcoming && !booking.can_change && user?.role === 'parent' && <Button title="Contact the club" kind="soft" onPress={() => router.push('/page/contact')} />}
      {!booking.is_live && user?.role === 'parent' && <Button title="Find another session" icon={ArrowRight} onPress={() => router.navigate(`/book?view=find&player=${player.id}`)} />}

      <Confirm
        open={cancelling}
        onClose={() => setCancelling(false)}
        title="Cancel this booking?"
        text={`${player.first_name}'s place goes to another child. You can book again while there are places.`}
        action="Cancel booking"
        danger
        onConfirm={async () => {
          setData(await api<Booking>('POST', `/bookings/${booking.id}/cancel`));
          setCancelling(false);
          void reloadPlayers();
          toast('Booking cancelled');
        }}
      />
    </Screen>
  );
}

/** Card payment where the club has it, otherwise the desk. */
function PayBooking({ booking }: { booking: Booking }) {
  const online = useOptions()?.pays_online;
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  if (!online) return <Small className="-mt-1.5 mb-5 text-center">Please pay {booking.price} at the club.</Small>;

  const start = async () => {
    setBusy(true);
    await pay(`/bookings/${booking.id}/pay`).catch((error: Error) => toast(error.message, 'bad'));
    setBusy(false);
  };
  return (
    <View className="mb-5">
      <Button title={`Pay ${booking.price} now`} icon={CreditCard} onPress={start} busy={busy} />
      <Small className="mt-2 text-center">You can also pay at the club.</Small>
    </View>
  );
}

/** Looks like a ticket: who and what on top, the booking ID on the stub. */
function Ticket({ booking }: { booking: Booking }) {
  const { player, session } = booking;
  const pass = passFor(player.id);
  const [first, ...rest] = player.name.split(' ');
  return (
    <View className={`mb-6 overflow-hidden rounded-[22px] ${booking.is_live ? '' : 'opacity-60'}`} style={{ backgroundColor: pass.fill, borderCurve: 'continuous' }}>
      <View className="flex-row items-center gap-3.5 px-4 pb-2.5 pt-4">
        <DayTile date={session.date} head={pass.fill === color.brand ? 'bg-navy' : 'bg-brand'} />
        <View className="min-w-0 flex-1">
          <Text className="text-[19px] leading-[24px] font-bold tracking-[-0.3px]" style={{ color: pass.text }} maxFontSizeMultiplier={1.3}>{session.name}</Text>
          <Text className="text-[15px] leading-[21px] font-medium" style={{ color: pass.soft }} maxFontSizeMultiplier={1.3}>{session.times}</Text>
        </View>
      </View>
      <View className="h-5 flex-row items-center justify-between">
        <View className="-ml-2.5 h-5 w-5 rounded-full bg-white" />
        <View className="flex-1 flex-row justify-evenly px-2">{Array.from({ length: 22 }, (_, dot) => <View key={dot} className="h-[3px] w-[6px] rounded-full" style={{ backgroundColor: pass.line }} />)}</View>
        <View className="-mr-2.5 h-5 w-5 rounded-full bg-white" />
      </View>
      <View className="gap-3 px-4 pb-4 pt-2.5">
        <View className="flex-row items-center gap-3">
          <Avatar player={{ id: player.id, first_name: first, last_name: rest.join(' '), photo_url: player.photo_url }} size={40} onPass />
          <View className="min-w-0 flex-1 flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <Text className="text-[16px] leading-[21px] font-semibold" style={{ color: pass.text }} maxFontSizeMultiplier={1.3}>{player.name}</Text>
            <View><Tag text={booking.status} /></View>
          </View>
        </View>
        <View className="flex-row justify-between gap-3">
          <Stub label={session.kind === 'trial' ? 'Trial Booking ID' : 'Booking ID'} value={booking.code} pass={pass} />
          <Stub label="Price" value={booking.owes_payment ? `${booking.price} to pay` : booking.price} pass={pass} right />
        </View>
      </View>
    </View>
  );
}

function Stub({ label, value, pass, right }: { label: string; value: string; pass: ReturnType<typeof passFor>; right?: boolean }) {
  return (
    <View className={`shrink ${right ? 'items-end' : ''}`}>
      <Text className="text-[13px] leading-[17px] font-medium" style={{ color: pass.soft }} maxFontSizeMultiplier={1.3}>{label}</Text>
      <Text className="text-[16px] leading-[21px] font-semibold" style={{ color: pass.text }} selectable maxFontSizeMultiplier={1.3}>{value}</Text>
    </View>
  );
}
