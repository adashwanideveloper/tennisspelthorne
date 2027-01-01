import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check, ChevronRight } from '../icons';
import { dayNumber, month, weekday } from '../lib/format';
import { useLayout } from '../lib/useLayout';
import { color } from '../theme';
import type { Booking, OpenSession, Session } from '../types';

const TONES = {
  good: 'bg-lime-tint text-[#3F5F00]',
  wait: 'bg-[#FFF2D4] text-[#7A4B00]',
  info: 'bg-brand-tint text-[#00507F]',
  bad: 'bg-[#FDEEED] text-[#8F231D]',
  off: 'bg-[#E3EAEF] text-[#45525E]',
};
type Tone = keyof typeof TONES;

const STATUS: Record<string, Tone> = {
  'Trial Place Reserved': 'info', Booked: 'info', 'Assessment Pending': 'wait', Approved: 'good', Attended: 'good', 'Active Member': 'good',
  'Provisional Member': 'info', 'Membership Offered': 'good', 'Player Registered': 'info',
  Active: 'good', Paid: 'good', 'Starts soon': 'info', 'Renewal due': 'wait', 'Payment overdue': 'bad', 'Waiting for payment': 'wait', 'Payment failed': 'bad',
};

export function Tag({ text, tone = STATUS[text] ?? 'off' }: { text: string; tone?: Tone }) {
  return <Text className={`self-start overflow-hidden rounded-full px-2.5 py-[3px] text-[13px] leading-[17px] font-semibold ${TONES[tone]}`} maxFontSizeMultiplier={1.3}>{text}</Text>;
}

/** Trials are green and classes blue, everywhere in the app and the Admin Panel. */
const bar = (session: Session) => (session.kind === 'trial' ? 'bg-lime' : 'bg-brand');

function Card({ onPress, label, faded, children }: { onPress: () => void; label: string; faded?: boolean; children: ReactNode }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} className={`mb-2.5 flex-row items-center gap-3 rounded-[20px] bg-mist p-3 active:opacity-70 ${faded ? 'opacity-60' : ''}`} style={{ borderCurve: 'continuous' }}>
      {children}
    </Pressable>
  );
}

/** One session on the chosen day: time, what and where, and the price with the places. `coached` is the coach's own list, with the players instead. On small phones the last part stands below the name. */
export function SessionCard({ session, coached, onPress }: { session: Session | OpenSession; coached?: boolean; onPress: () => void }) {
  const { small } = useLayout();
  const [from, to] = session.times.split(' to ');
  const state = 'state' in session ? session.state : 'open';
  const kind = session.kind === 'trial' ? 'Trial' : 'Class';
  const places = state === 'booked' ? 'you are booked' : state === 'full' ? 'full' : state === 'open' ? `${session.price}, ${session.seats_left} ${session.seats_left === 1 ? 'place' : 'places'} left` : 'not available';
  const end = coached ? <Side main={`${session.seats_taken}/${session.capacity}`} note="players" below={small} /> : <Places session={session} state={state} below={small} />;
  return (
    <Card onPress={onPress} label={[session.name, session.times, session.location.name, coached ? `${session.seats_taken} of ${session.capacity} players` : places].join(', ')} faded={['closed', 'full', 'cancelled'].includes(state)}>
      <View className="w-[46px] items-center">
        <Text className="text-[17px] leading-[22px] font-bold tracking-[-0.3px] text-ink" maxFontSizeMultiplier={1.1}>{from}</Text>
        <Text className="text-[14px] leading-[18px] font-medium text-slate" maxFontSizeMultiplier={1.1}>{to}</Text>
      </View>
      <View className={`w-1 self-stretch rounded-full ${bar(session)}`} />
      <View className="min-w-0 flex-1 py-0.5">
        <Text className="text-[16px] leading-[21px] font-bold text-ink" maxFontSizeMultiplier={1.5}>{session.name}</Text>
        <Text className="mt-0.5 text-[14px] leading-[19px] font-normal text-slate" maxFontSizeMultiplier={1.5}>{[coached && kind, session.location.name, !coached && session.coach].filter(Boolean).join(', ')}</Text>
        {small && end}
      </View>
      {!small && end}
    </Card>
  );
}

const Side = ({ main, note, late, below }: { main: string; note: string; late?: boolean; below?: boolean }) => (
  <View className={below ? 'mt-1 flex-row items-center gap-2' : 'items-end pr-1'}>
    <Text className={`font-bold text-ink ${below ? 'text-[15px] leading-[20px]' : 'text-[16px] leading-[21px]'}`} maxFontSizeMultiplier={1.2}>{main}</Text>
    <Text className={`text-[14px] leading-[19px] ${late ? 'font-semibold text-[#8A5200]' : 'font-normal text-slate'}`} maxFontSizeMultiplier={1.2}>{note}</Text>
  </View>
);

function Places({ session, state, below }: { session: Session; state: OpenSession['state']; below: boolean }) {
  if (state === 'open') return <Side main={session.price} note={`${session.seats_left} left`} late={session.seats_left <= 3} below={below} />;
  if (state === 'booked') {
    return (
      <View className={below ? 'mt-1 flex-row items-center gap-1.5' : 'items-center gap-0.5 pr-0.5'}>
        <View className="h-[22px] w-[22px] items-center justify-center rounded-full bg-lime"><Check size={14} color={color.ink} strokeWidth={3.2} /></View>
        <Text className="text-[14px] leading-[18px] font-semibold text-[#3F5F00]" maxFontSizeMultiplier={1.2}>Booked</Text>
      </View>
    );
  }
  return <Text className={`text-[14px] leading-[18px] font-semibold text-slate ${below ? 'mt-1' : 'max-w-[70px] pr-1 text-right'}`} maxFontSizeMultiplier={1.2}>{state === 'full' ? 'Full' : 'Not available'}</Text>;
}

/** The day as a leaf of a calendar, like on the website. */
export function DayTile({ date, head = 'bg-brand' }: { date: string; head?: string }) {
  return (
    <View className="w-[50px] items-center overflow-hidden rounded-[12px] bg-white pb-[5px]" style={{ borderCurve: 'continuous' }}>
      <Text className={`mb-[3px] w-full py-[2px] text-center text-[12px] leading-[15px] font-semibold text-white ${head}`} allowFontScaling={false}>{weekday(date).slice(0, 3)}</Text>
      <Text className="text-[20px] leading-[22px] font-bold text-ink" allowFontScaling={false}>{dayNumber(date)}</Text>
      <Text className="text-[12px] leading-[14px] font-medium text-slate" allowFontScaling={false}>{month(date).slice(0, 3)}</Text>
    </View>
  );
}

/** A status that only says "booked" is clear from the card itself. */
const PLAIN = ['Booked', 'Trial Place Reserved'];

export function BookingCard({ booking, showPlayer = true, onPress }: { booking: Booking; showPlayer?: boolean; onPress: () => void }) {
  const { session } = booking;
  const status = !PLAIN.includes(booking.status);
  return (
    <Card onPress={onPress} label={`${booking.player.first_name}, ${session.name}, ${weekday(session.date)} ${dayNumber(session.date)} ${month(session.date)}, ${session.times}, ${booking.status}`} faded={!booking.is_live}>
      <DayTile date={session.date} />
      <View className="min-w-0 flex-1">
        <Text className="text-[16px] leading-[21px] font-bold text-ink" maxFontSizeMultiplier={1.5}>{session.name}</Text>
        <Text className="text-[14px] leading-[19px] font-normal text-slate" maxFontSizeMultiplier={1.5}>{[showPlayer && booking.player.first_name, session.times].filter(Boolean).join(', ')}</Text>
        {booking.is_upcoming && <Text className="text-[14px] leading-[19px] font-normal text-slate" maxFontSizeMultiplier={1.5}>{session.location.name}</Text>}
        {(status || booking.owes_payment) && <View className="mt-1 flex-row flex-wrap gap-1.5">{status && <Tag text={booking.status} />}{booking.owes_payment && <Tag text={`${booking.price} to pay`} tone="wait" />}</View>}
      </View>
      <ChevronRight size={18} color={color.faint} strokeWidth={2.2} />
    </Card>
  );
}
