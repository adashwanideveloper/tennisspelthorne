import { router } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Empty, FormMessage, Loading, Problem, Screen } from '../../components/Screen';
import { Segment } from '../../components/Segment';
import { SessionCard, Tag } from '../../components/Sessions';
import { Heading, Section, Small } from '../../components/Type';
import { CalendarDays, CircleCheck, Repeat } from '../../icons';
import { dayName, greeting } from '../../lib/format';
import { useSession } from '../../lib/session';
import { useLoad } from '../../lib/useLoad';
import { color } from '../../theme';
import type { Session, WeeklyClass } from '../../types';

type Work = { upcoming: Session[]; to_finish: Session[]; weekly: WeeklyClass[] };
type Part = 'upcoming' | 'finish' | 'weekly';

/** A coach's own trials and classes. */
export default function CoachSessions() {
  const { user } = useSession();
  const { data, error, reload, refreshing, onRefresh } = useLoad<Work>('/coach/sessions');
  const [part, setPart] = useState<Part>('upcoming');
  const insets = useSafeAreaInsets();
  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;

  const list = part === 'finish' ? data.to_finish : data.upcoming;

  return (
    <Screen tab refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.brand} colors={[color.brand]} progressViewOffset={insets.top} />}>
      <Text className="text-[16px] leading-[22px] font-medium text-slate">{greeting()},</Text>
      <Heading numberOfLines={1} className="mb-5">{user?.role === 'coach' ? user.first_name : ''}</Heading>
      <Segment value={part} onChange={setPart} options={[{ value: 'upcoming', text: 'Next' }, { value: 'finish', text: 'To finish', count: data.to_finish.length }, { value: 'weekly', text: 'Weekly' }]} />
      {error && <FormMessage text={error} />}

      {part === 'weekly' ? (
        data.weekly.length === 0
          ? <Empty icon={Repeat} title="Nothing weekly" text="Trials and classes you run every week show up here." />
          : data.weekly.map((item) => <WeeklyCard key={item.id} item={item} />)
      ) : list.length === 0 ? (
        part === 'finish'
          ? <Empty icon={CircleCheck} title="All done" text="Attendance and trial results are complete." />
          : <Empty icon={CalendarDays} title="Nothing coming up" text="The club adds your trials and classes here." />
      ) : (
        list.map((session, index) => (
          <View key={session.id}>
            {session.date !== list[index - 1]?.date && <Section className={`mb-3 ${index ? 'mt-4' : ''}`}>{dayName(session.date)}</Section>}
            <SessionCard
              session={session}
              onPress={() => router.push(`/coach/session/${session.id}`)}
              note={
                <>
                  <Tag text={session.kind === 'trial' ? 'Trial' : 'Class'} tone={session.kind === 'trial' ? 'good' : 'info'} />
                  <Tag text={`${session.seats_taken} of ${session.capacity} players`} tone="off" />
                </>
              }
            />
          </View>
        ))
      )}
    </Screen>
  );
}

function WeeklyCard({ item }: { item: WeeklyClass }) {
  return (
    <View className="mb-3 rounded-[24px] bg-mist p-5" style={{ borderCurve: 'continuous' }} accessible>
      <Text className="text-[17px] leading-[23px] font-bold text-ink">{item.name}</Text>
      <Small className="mt-1">{item.days}, {item.times}</Small>
      <Small>{item.location}</Small>
      <View className="mt-3 flex-row flex-wrap gap-1.5">
        <Tag text={item.kind === 'trial' ? 'Trial' : 'Class'} tone={item.kind === 'trial' ? 'good' : 'info'} />
        <Tag text={item.level[0].toUpperCase() + item.level.slice(1)} tone="off" />
        {item.kind === 'class' && <Tag text={item.players_count === 1 ? '1 weekly player' : `${item.players_count} weekly players`} tone="off" />}
      </View>
    </View>
  );
}
