import { Pressable, Text, View } from 'react-native';
import { CalendarClock, ChevronRight, Medal, UserRound } from '../icons';
import { longDate, shortDate } from '../lib/format';
import { passFor } from '../theme';
import type { Membership } from '../types';
import { Ball } from './Players';
import { Tag } from './Sessions';
import { Fact, Group } from './Rows';

/** The membership as a card: whose it is, the plan, how long it is paid, and the class. */
export function MemberPass({ membership, onPress }: { membership: Membership; onPress?: () => void }) {
  const pass = passFor(membership.player.id);
  const until = membership.cancelled ? 'Last day' : membership.state === 'upcoming' ? 'Starts on' : membership.state === 'expired' ? 'Ended on' : 'Paid until';
  const day = membership.cancelled ? membership.last_day! : membership.state === 'upcoming' ? membership.starts_on : membership.ends_on;
  const [first] = membership.classes;

  const card = (
    <View className="overflow-hidden rounded-[28px] p-5" style={{ backgroundColor: pass.fill, borderCurve: 'continuous' }}>
      <Ball ink={pass.line} />
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <Text className="text-[15px] leading-[21px] font-medium" style={{ color: pass.soft }} maxFontSizeMultiplier={1.3}>{membership.player.name}</Text>
          <Text className="text-[23px] leading-[29px] font-bold tracking-[-0.4px]" style={{ color: pass.text }} maxFontSizeMultiplier={1.3}>{membership.plan}</Text>
        </View>
        <View><Tag text={membership.cancelled ? 'Cancelled' : membership.status} tone={membership.cancelled ? 'off' : undefined} /></View>
      </View>
      <View className="mt-3 min-h-[22px] flex-row items-center gap-3">
        <Text className="flex-1 text-[15px] leading-[21px] font-medium" style={{ color: pass.text }} maxFontSizeMultiplier={1.3}>
          {first && `${first.name}${membership.classes.length > 1 ? ` and ${membership.classes.length - 1} more` : ''}${first.coach ? `, ${first.coach}` : ''}`}
        </Text>
        {onPress && <ChevronRight size={22} color={pass.text} />}
      </View>
      <View className="mt-5 flex-row items-end justify-between gap-3">
        <PassFact label="Membership ID" value={membership.code} pass={pass} />
        <PassFact label={until} value={shortDate(day)} pass={pass} right />
      </View>
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} className="active:opacity-90" accessibilityRole="button" accessibilityLabel={`Membership of ${membership.player.name}, ${membership.plan}, ${membership.status}, ${until.toLowerCase()} ${longDate(day)}`}>{card}</Pressable>
  ) : card;
}

function PassFact({ label, value, pass, right }: { label: string; value: string; pass: ReturnType<typeof passFor>; right?: boolean }) {
  return (
    <View className={`shrink ${right ? 'ml-auto items-end' : ''}`}>
      <Text className="text-[12px] leading-[16px] font-medium" style={{ color: pass.soft }} maxFontSizeMultiplier={1.3}>{label}</Text>
      <Text className="text-[16px] leading-[22px] font-semibold" style={{ color: pass.text }} maxFontSizeMultiplier={1.3}>{value}</Text>
    </View>
  );
}

/** The training batch, its coach and the level. */
export function MemberFacts({ membership }: { membership: Membership }) {
  if (membership.classes.length === 0 && !membership.level_name && membership.session_limit === null) return null;
  return (
    <Group title="Training">
      {membership.classes.map((item) => <Fact key={item.id} icon={CalendarClock} label={`${item.name}, ${item.location}`} value={`${item.days}, ${item.times}`} />)}
      {membership.classes[0]?.coach && <Fact icon={UserRound} label="Coach" value={[...new Set(membership.classes.map((item) => item.coach).filter(Boolean))].join(', ')} />}
      {membership.level_name && <Fact icon={Medal} label="Level" value={membership.level_name} />}
      {membership.session_limit !== null && <Fact icon={CalendarClock} label="Sessions in this period" value={`${membership.sessions_used} of ${membership.session_limit} booked`} />}
    </Group>
  );
}
