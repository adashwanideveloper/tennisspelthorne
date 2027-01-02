import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, RefreshControl, Text, View } from 'react-native';
import { Button } from '../../../components/Button';
import { Confirm } from '../../../components/Dialog';
import { Avatar } from '../../../components/Players';
import { Fact, Group } from '../../../components/Rows';
import { Columns, Empty, Loading, Problem, Screen } from '../../../components/Screen';
import { Tag } from '../../../components/Sessions';
import { tick, useToast } from '../../../components/Toast';
import { Heading, Section, Small } from '../../../components/Type';
import { ChevronRight, Phone, Users } from '../../../icons';
import { api } from '../../../lib/api';
import { dayName, phone, wholePostcode } from '../../../lib/format';
import { useLoad } from '../../../lib/useLoad';
import { color } from '../../../theme';
import type { Attendance, Roster, RosterBooking } from '../../../types';

/** Who is coming, who was there, and the trial results. */
export default function CoachSession() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, reload, refreshing, onRefresh, setData } = useLoad<Roster>(`/coach/sessions/${id}`);
  const [open, setOpen] = useState<number | null>(null);
  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;

  const { session } = data;
  const live = data.bookings.filter((booking) => booking.is_live);
  const place = [session.location.name, session.location.address].filter(Boolean).join(', ');
  const put = (next: RosterBooking) => setData({ ...data, bookings: data.bookings.map((booking) => (booking.id === next.id ? next : booking)) });

  return (
    <Screen wide refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.brand} colors={[color.brand]} />}>
      <View className="flex-row flex-wrap gap-1.5">
        <Tag text={session.kind === 'trial' ? 'Trial' : 'Class'} tone={session.kind === 'trial' ? 'good' : 'info'} />
        <Tag text={session.level} tone="off" />
        {session.cancelled && <Tag text="Cancelled" />}
      </View>
      <Heading className="mb-4 mt-2">{session.name}</Heading>
      <Columns side>
        <Group>
          <Fact label="Day" value={dayName(session.date)} />
          <Fact label="Time" value={session.times} />
          <Fact label="Location" value={wholePostcode(place)} href={`https://maps.google.com/?q=${encodeURIComponent(place)}`} />
        </Group>
        <>
          <View className="mb-2.5 flex-row items-center justify-between">
            <Section>Players</Section>
            <Small>{live.length} of {session.capacity} places</Small>
          </View>
          {!session.can_mark && live.length > 0 && !session.cancelled && <Small className="mb-2.5">You can take attendance once the session starts.</Small>}
          {live.length === 0 && <Empty icon={Users} title="No players" text={session.cancelled ? 'This date was cancelled.' : 'Nobody has booked yet.'} />}
          {live.map((booking) => (
            <PlayerCard key={booking.id} booking={booking} canMark={session.can_mark} isTrial={session.kind === 'trial'} sessionId={id} open={open === booking.id} onOpen={() => { tick(); setOpen(open === booking.id ? null : booking.id); }} onSaved={put} />
          ))}
        </>
      </Columns>
    </Screen>
  );
}

type CardProps = { booking: RosterBooking; canMark: boolean; isTrial: boolean; sessionId: string; open: boolean; onOpen: () => void; onSaved: (booking: RosterBooking) => void };

function PlayerCard({ booking, canMark, isTrial, sessionId, open, onOpen, onSaved }: CardProps) {
  const { player, assessment } = booking;
  const [saving, setSaving] = useState<Attendance | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const toast = useToast();
  const [first, ...rest] = player.name.split(' ');

  const mark = async (attendance: Attendance) => {
    setSaving(attendance);
    try {
      // Tapping the chosen answer again takes it back.
      onSaved(await api<RosterBooking>('PUT', `/coach/bookings/${booking.id}/attendance`, { attendance: booking.attendance === attendance ? null : attendance }));
      tick();
    } catch (error) {
      toast((error as Error).message, 'bad');
    } finally {
      setSaving(null);
    }
  };

  return (
    <View className="mb-2.5 rounded-[20px] bg-mist p-3" style={{ borderCurve: 'continuous' }}>
      <Pressable onPress={onOpen} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${player.name}, age ${player.age}, ${booking.status}`} className="flex-row items-center gap-3 active:opacity-70">
        <Avatar player={{ id: player.id, first_name: first, last_name: rest.join(' '), photo_url: player.photo_url }} size={42} />
        <View className="min-w-0 flex-1">
          <Text className="text-[16px] leading-[21px] font-bold text-ink">{player.name}</Text>
          <View className="mt-0.5 flex-row flex-wrap items-center gap-x-2 gap-y-1">
            <Text className="text-[14px] leading-[19px] font-normal text-slate">Age {player.age}</Text>
            <Tag text={booking.status} />
          </View>
        </View>
        <View style={{ transform: [{ rotate: open ? '90deg' : '0deg' }] }}><ChevronRight size={18} color={color.faint} strokeWidth={2.2} /></View>
      </Pressable>

      {open && (
        <View className="mt-3 gap-2.5 border-t border-line pt-3">
          <Detail label="Playing experience" value={player.experience ?? 'Not given'} />
          <Call label={player.parent.name} note="Parent" number={player.parent.mobile} />
          {player.emergency_phone && <Call label={player.emergency_name ?? 'Emergency contact'} note={['Emergency contact', player.emergency_relationship].filter(Boolean).join(', ')} number={player.emergency_phone} />}
        </View>
      )}

      {canMark && !assessment && (
        <View className="mt-3 flex-row rounded-full bg-white p-1" accessibilityRole="radiogroup" accessibilityLabel={`Attendance of ${player.first_name}`}>
          {(['present', 'absent', 'cancelled'] as const).map((value) => {
            const on = (saving ?? booking.attendance) === value;
            const text = value[0].toUpperCase() + value.slice(1);
            return (
              <Pressable key={value} disabled={!!saving} onPress={() => (value === 'cancelled' ? setCancelling(true) : mark(value))} accessibilityRole="radio" accessibilityState={{ checked: on, busy: saving === value }} accessibilityLabel={text} className={`min-h-[40px] flex-1 items-center justify-center rounded-full ${on ? (value === 'present' ? 'bg-brand' : 'bg-navy') : 'active:opacity-60'}`}>
                <Text className={`text-[15px] font-semibold ${on ? 'text-white' : 'text-ink'}`} maxFontSizeMultiplier={1.15}>{text}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
      <Confirm
        open={cancelling}
        onClose={() => setCancelling(false)}
        title={`Cancel ${player.first_name}'s place?`}
        text="The booking is cancelled, and the family gets a message."
        action="Cancel place"
        danger
        onConfirm={async () => {
          onSaved(await api<RosterBooking>('PUT', `/coach/bookings/${booking.id}/attendance`, { attendance: 'cancelled' }));
          toast('Booking cancelled');
        }}
      />
      {isTrial && booking.attendance === 'present' && (
        <Button small kind={assessment ? 'soft' : 'lime'} title={assessment ? 'See or change result' : 'Write result'} accessibilityLabel={`${assessment ? 'Result' : 'Write result'} for ${player.first_name}`} onPress={() => router.push(`/coach/result/${booking.id}?session=${sessionId}`)} className={`mt-2.5 ${assessment ? 'bg-white' : ''}`} />
      )}
    </View>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text className="text-[14px] leading-[18px] font-normal text-slate">{label}</Text>
      <Text className="text-[15px] leading-[20px] font-semibold text-ink">{value}</Text>
    </View>
  );
}

function Call({ label, note, number }: { label: string; note: string; number: string | null }) {
  return (
    <Pressable disabled={!number} onPress={() => Linking.openURL(`tel:${number}`).catch(() => {})} accessibilityRole="link" accessibilityLabel={`Call ${label}`} className="flex-row items-center gap-3 active:opacity-60">
      <View className="flex-1"><Detail label={note} value={`${label}${number ? `, ${phone(number)}` : ''}`} /></View>
      {number && <View className="h-10 w-10 items-center justify-center rounded-full bg-brand"><Phone size={18} color={color.white} strokeWidth={2.2} /></View>}
    </Pressable>
  );
}
