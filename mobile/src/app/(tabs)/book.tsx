import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, RefreshControl, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { Pills } from '../../components/Field';
import { Empty, FormMessage, Loading, Problem, Screen } from '../../components/Screen';
import { Chips, Segment } from '../../components/Segment';
import { BookingCard, SessionCard } from '../../components/Sessions';
import { Body, Heading, Section } from '../../components/Type';
import { WeekPicker } from '../../components/WeekPicker';
import { CalendarDays, Info, SlidersHorizontal, UserRoundPlus } from '../../icons';
import { dayName } from '../../lib/format';
import { useLoad } from '../../lib/useLoad';
import { usePlayers } from '../../lib/usePlayers';
import { color } from '../../theme';
import type { Booking, Kind, OpenSession, Player } from '../../types';

type Half = 'find' | 'mine';

export default function Book() {
  const params = useLocalSearchParams<{ view?: Half; player?: string }>();
  const [view, setView] = useState<Half>('find');
  const { players, error, retry } = usePlayers();
  const insets = useSafeAreaInsets();
  const bookings = useLoad<Booking[]>('/bookings');
  const coming = bookings.data?.filter((booking) => booking.is_upcoming).length;

  // Links from other screens say which half they mean.
  useEffect(() => {
    if (params.view) setView(params.view);
  }, [params.view]);

  if (!players) return error ? <Problem message={error} retry={retry} /> : <Loading />;
  const active = players.filter((player) => player.is_active);

  return (
    <Screen tab refreshControl={<RefreshControl refreshing={bookings.refreshing} onRefresh={bookings.onRefresh} tintColor={color.brand} colors={[color.brand]} progressViewOffset={insets.top} />}>
      <Heading className="mb-5">Book</Heading>
      <Segment value={view} onChange={(next) => { setView(next); router.setParams({ view: next }); }} options={[{ value: 'find', text: 'Find a session' }, { value: 'mine', text: 'My bookings', count: coming }]} />
      {view === 'mine' ? <MyBookings {...bookings} onFind={() => setView('find')} /> : players.length > 0 && active.length === 0 ? (
        <Empty icon={Info} title="No active players" text="Your children's profiles are switched off. The club can switch them on again.">
          <Button title="Contact the club" onPress={() => router.push('/page/contact')} />
        </Empty>
      ) : active.length === 0 ? (
        <Empty icon={UserRoundPlus} title="Who is playing?" text="Add your first child, and you see the sessions for their age.">
          <Button title="Add a child" onPress={() => router.push('/child/new')} />
        </Empty>
      ) : <Find players={active} wanted={Number(params.player) || null} />}
    </Screen>
  );
}

const TIMES = [['any', 'Any time'], ['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening']] as const;
type Time = (typeof TIMES)[number][0];
const timeOf = (session: OpenSession): Time => {
  const hour = Number(session.times.slice(0, 2));
  return hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
};

function Find({ players, wanted }: { players: Player[]; wanted: number | null }) {
  const [playerId, setPlayerId] = useState(wanted ?? players[0].id);
  useEffect(() => {
    if (wanted) setPlayerId(wanted);
  }, [wanted]);
  const player = players.find((item) => item.id === playerId) ?? players[0];
  // Members look for classes, everyone else starts with a trial.
  const [picked, setPicked] = useState<{ player: number; kind: Kind } | null>(null);
  const kind = picked?.player === player.id ? picked.kind : player.stage === 'member' ? 'class' : 'trial';
  const { data, error, reload } = useLoad<{ today: string; sessions: OpenSession[]; notice: string | null }>(`/sessions?kind=${kind}&player_id=${player.id}`);

  const [filter, setFilter] = useState({ location: 'any', sport: 'any', time: 'any' as Time });
  const [filtering, setFiltering] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const count = Object.values(filter).filter((value) => value !== 'any').length;

  const all = data?.sessions ?? [];
  const found = all.filter((session) => (filter.location === 'any' || String(session.location.id) === filter.location) && (filter.sport === 'any' || String(session.sport.id) === filter.sport) && (filter.time === 'any' || timeOf(session) === filter.time));
  const days = new Set(found.map((session) => session.date));
  // Until a day is chosen, the first one that has a place.
  const shown = day ?? (found.find((session) => session.state === 'open') ?? found[0])?.date ?? data?.today;
  const sessions = found.filter((session) => session.date === shown);
  const next = found.find((session) => shown && session.date > shown);
  const choices = (key: 'location' | 'sport') => [{ value: 'any', text: 'Any' }, ...[...new Map(all.map((session) => [session[key].id, session[key].name])).entries()].map(([id, text]) => ({ value: String(id), text }))];

  return (
    <>
      {players.length > 1 && <Chips label="Child" value={player.id} onChange={(id) => { setPlayerId(id); setDay(null); }} options={players.map((item) => ({ value: item.id, text: item.first_name }))} />}
      <View className="mb-6 flex-row items-center gap-2">
        {(['trial', 'class'] as const).map((value) => (
          <Pressable key={value} onPress={() => { setPicked({ player: player.id, kind: value }); setDay(null); }} accessibilityRole="radio" accessibilityState={{ checked: kind === value }} accessibilityLabel={value === 'trial' ? 'Trials' : 'Classes'} className={`min-h-[44px] flex-row items-center gap-2 rounded-full border-2 px-4 active:opacity-70 ${kind === value ? 'border-brand bg-brand-tint' : 'border-line bg-white'}`}>
            <View className={`h-2.5 w-2.5 rounded-full ${value === 'trial' ? 'bg-lime' : 'bg-brand'}`} />
            <Text className="text-[15px] font-semibold text-ink" maxFontSizeMultiplier={1.3}>{value === 'trial' ? 'Trials' : 'Classes'}</Text>
          </Pressable>
        ))}
        <View className="flex-1" />
        <Pressable onPress={() => setFiltering(true)} accessibilityRole="button" accessibilityLabel={count ? `Filter, ${count} chosen` : 'Filter'} className={`h-11 w-11 items-center justify-center rounded-full active:opacity-60 ${count ? 'bg-brand' : 'bg-mist'}`}>
          <SlidersHorizontal size={20} color={count ? color.white : color.ink} strokeWidth={2.1} />
        </Pressable>
      </View>

      {!data ? (error ? <Problem message={error} retry={reload} /> : <Loading />) : (
        <>
          {data.notice && (
            <View className="mb-6 flex-row gap-3 rounded-[20px] bg-brand-tint p-4">
              <Info size={20} color={color.brand} strokeWidth={2.2} />
              <Text className="flex-1 text-[15px] leading-[21px] font-medium text-ink">{data.notice}</Text>
            </View>
          )}
          <WeekPicker today={data.today} value={shown ?? data.today} days={days} onChange={setDay} />
          {found.length === 0 ? (
            <Empty icon={CalendarDays} title="Nothing in the next three weeks" text={count ? 'Try it without the filter.' : `There are no ${kind === 'trial' ? 'trials' : 'classes'} for ${player.first_name}'s age right now.`}>
              {count > 0 && <Button title="Clear filter" kind="soft" onPress={() => setFilter({ location: 'any', sport: 'any', time: 'any' })} />}
            </Empty>
          ) : (
            <>
              <Section className="mb-3">{dayName(shown!)}</Section>
              {sessions.map((session) => <SessionCard key={session.id} session={session} onPress={() => router.push(`/session/${session.id}?player=${player.id}`)} />)}
              {sessions.length === 0 && (
                <View className="items-start gap-3">
                  <Body muted>No {kind === 'trial' ? 'trials' : 'classes'} for {player.first_name} on this day.</Body>
                  {next && <Button small kind="soft" title={`Next: ${dayName(next.date)}`} onPress={() => setDay(next.date)} />}
                </View>
              )}
            </>
          )}
        </>
      )}

      <Dialog open={filtering} onClose={() => setFiltering(false)} title="Filter">
        <View className="pt-3">
          <Pills label="Location" options={choices('location')} value={filter.location} onChange={(location) => setFilter({ ...filter, location })} />
          <Pills label="Sport" options={choices('sport')} value={filter.sport} onChange={(sport) => setFilter({ ...filter, sport })} />
          <Pills label="Time of day" options={TIMES.map(([value, text]) => ({ value, text }))} value={filter.time} onChange={(time) => setFilter({ ...filter, time })} />
        </View>
        <Button title={found.length === 1 ? 'Show 1 session' : `Show ${found.length} sessions`} onPress={() => { setDay(null); setFiltering(false); }} />
      </Dialog>
    </>
  );
}

function MyBookings({ data, error, reload, onFind }: { data: Booking[] | null; error: string | null; reload: () => Promise<void>; onFind: () => void }) {
  const [all, setAll] = useState(false);
  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;

  const coming = data.filter((booking) => booking.is_upcoming);
  const past = data.filter((booking) => !booking.is_upcoming).reverse();
  const open = (booking: Booking) => router.push(`/booking/${booking.id}`);

  if (data.length === 0) {
    return <Empty icon={CalendarDays} title="No bookings yet" text="Find a trial or a class, and it shows up here."><Button title="Find a session" onPress={onFind} /></Empty>;
  }

  return (
    <>
      {error && <FormMessage text={error} />}
      <Section className="mb-3">Coming up</Section>
      {coming.length === 0 && <Body muted className="mb-6">Nothing is booked right now.</Body>}
      {(all ? coming : coming.slice(0, 6)).map((booking) => <BookingCard key={booking.id} booking={booking} onPress={() => open(booking)} />)}
      {!all && coming.length > 6 && <Button small kind="plain" title={`Show ${coming.length - 6} more`} onPress={() => setAll(true)} className="mb-2" />}
      {past.length > 0 && <Section className="mb-3 mt-5">Earlier</Section>}
      {past.slice(0, 20).map((booking) => <BookingCard key={booking.id} booking={booking} onPress={() => open(booking)} />)}
    </>
  );
}
