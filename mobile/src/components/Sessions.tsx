import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronRight, MapPin, UserRound, type LucideIcon } from '../icons';
import { dayNumber, month, weekday } from '../lib/format';
import { color } from '../theme';
import type { Booking, OpenSession, Session } from '../types';

const TONES = {
  good: 'bg-lime-tint text-[#3F5F00]',
  wait: 'bg-[#FFF2D4] text-[#7A4B00]',
  info: 'bg-brand-tint text-[#00507F]',
  bad: 'bg-[#FDEEED] text-[#8F231D]',
  off: 'bg-[#E9EEF2] text-slate',
};
type Tone = keyof typeof TONES;

const STATUS: Record<string, Tone> = {
  'Trial Place Reserved': 'info', Booked: 'info', 'Assessment Pending': 'wait', Approved: 'good', Attended: 'good', 'Active Member': 'good',
  'Provisional Member': 'info', 'Membership Offered': 'good', 'Player Registered': 'info',
  Active: 'good', Paid: 'good', 'Starts soon': 'info', 'Renewal due': 'wait', 'Payment overdue': 'bad', 'Waiting for payment': 'wait', 'Payment failed': 'bad',
};

export function Tag({ text, tone = STATUS[text] ?? 'off' }: { text: string; tone?: Tone }) {
  return <Text className={`self-start overflow-hidden rounded-full px-3 py-1 text-[13px] leading-[18px] font-semibold ${TONES[tone]}`} maxFontSizeMultiplier={1.3}>{text}</Text>;
}

/** Trials are green and classes blue, everywhere in the app and the Admin Panel. */
const bar = (session: Session) => (session.kind === 'trial' ? 'bg-lime' : 'bg-brand');

const Line = ({ icon: Icon, text }: { icon: LucideIcon; text: string }) => (
  <View className="flex-row items-center gap-1.5">
    <Icon size={15} color={color.slate} strokeWidth={2} />
    <Text className="flex-1 text-[14px] leading-[20px] font-normal text-slate" numberOfLines={1}>{text}</Text>
  </View>
);

function Card({ onPress, label, faded, children }: { onPress?: () => void; label: string; faded?: boolean; children: ReactNode }) {
  const look = `mb-3 flex-row gap-3.5 rounded-[24px] bg-mist p-4 ${faded ? 'opacity-60' : ''}`;
  return onPress
    ? <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} className={`${look} active:opacity-70`} style={{ borderCurve: 'continuous' }}>{children}</Pressable>
    : <View className={look} style={{ borderCurve: 'continuous' }}>{children}</View>;
}

/** One session on the chosen day. `note` replaces the price and places, for the coach's own list. */
export function SessionCard({ session, note, onPress }: { session: Session | OpenSession; note?: ReactNode; onPress: () => void }) {
  const [from, to] = session.times.split(' to ');
  const state = 'state' in session ? session.state : 'open';
  return (
    <Card onPress={onPress} label={`${session.name}, ${session.times}, ${session.location.name}`} faded={state === 'closed' || state === 'full'}>
      <View className="w-[52px]">
        <Text className="text-[18px] leading-[24px] font-bold tracking-[-0.3px] text-ink" maxFontSizeMultiplier={1.15}>{from}</Text>
        <Text className="text-[14px] leading-[19px] font-medium text-slate" maxFontSizeMultiplier={1.15}>{to}</Text>
      </View>
      <View className={`w-1 self-stretch rounded-full ${bar(session)}`} />
      <View className="flex-1 gap-0.5">
        <Text className="mb-0.5 text-[17px] leading-[22px] font-bold text-ink">{session.name}</Text>
        <Line icon={MapPin} text={session.location.name} />
        {session.coach && !note && <Line icon={UserRound} text={session.coach} />}
        <View className="mt-2 flex-row flex-wrap gap-1.5">{note ?? <States session={session} />}</View>
      </View>
      <ChevronRight size={20} color={color.faint} style={{ alignSelf: 'center' }} />
    </Card>
  );
}

function States({ session }: { session: Session | OpenSession }) {
  const state = 'state' in session ? session.state : 'open';
  if (state === 'booked') return <Tag text="You are booked" tone="good" />;
  if (state === 'full') return <Tag text="Full" />;
  if (state === 'closed') return <Tag text="Not available" />;
  return (
    <>
      <Tag text={session.price} tone={session.price_pence > 0 ? 'info' : 'good'} />
      <Tag text={session.seats_left <= 5 ? `${session.seats_left} ${session.seats_left === 1 ? 'place' : 'places'} left` : 'Places free'} tone={session.seats_left <= 3 ? 'wait' : 'off'} />
    </>
  );
}

/** The day as a small calendar page. */
export function DayTile({ date, tint = 'bg-white' }: { date: string; tint?: string }) {
  return (
    <View className={`h-[64px] w-[58px] items-center justify-center rounded-[18px] ${tint}`} style={{ borderCurve: 'continuous' }}>
      <Text className="text-[12px] leading-[15px] font-semibold text-brand" allowFontScaling={false}>{weekday(date).slice(0, 3)}</Text>
      <Text className="text-[22px] leading-[25px] font-bold text-ink" allowFontScaling={false}>{dayNumber(date)}</Text>
      <Text className="text-[11px] leading-[14px] font-medium text-slate" allowFontScaling={false}>{month(date).slice(0, 3)}</Text>
    </View>
  );
}

export function BookingCard({ booking, showPlayer = true, onPress }: { booking: Booking; showPlayer?: boolean; onPress: () => void }) {
  const { session } = booking;
  return (
    <Card onPress={onPress} label={`${booking.player.first_name}, ${session.name}, ${weekday(session.date)} ${dayNumber(session.date)} ${month(session.date)}, ${session.times}, ${booking.status}`} faded={!booking.is_live}>
      <DayTile date={session.date} />
      <View className="flex-1 justify-center gap-0.5">
        <Text className="text-[17px] leading-[22px] font-bold text-ink" numberOfLines={2}>{session.name}</Text>
        <Text className="text-[14px] leading-[20px] font-normal text-slate" numberOfLines={1}>{[showPlayer && booking.player.first_name, session.times].filter(Boolean).join(', ')}</Text>
        <Text className="text-[14px] leading-[20px] font-normal text-slate" numberOfLines={1}>{session.location.name}</Text>
        <View className="mt-1.5 flex-row flex-wrap gap-1.5"><Tag text={booking.status} />{booking.owes_payment && <Tag text={`${booking.price} to pay`} tone="wait" />}</View>
      </View>
      <ChevronRight size={20} color={color.faint} style={{ alignSelf: 'center' }} />
    </Card>
  );
}
