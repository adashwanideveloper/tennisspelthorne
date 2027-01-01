import { Pressable, Text, View } from 'react-native';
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
    <View className="overflow-hidden rounded-[22px] p-4" style={{ backgroundColor: pass.fill, borderCurve: 'continuous' }}>
      <Ball ink={pass.line} />
      <View className="flex-row items-start justify-between gap-3">
        <View className="min-w-0 flex-1">
          <Text className="text-[15px] leading-[20px] font-medium" style={{ color: pass.soft }} maxFontSizeMultiplier={1.3}>{membership.player.name}</Text>
          <Text className="text-[20px] leading-[26px] font-bold tracking-[-0.3px]" style={{ color: pass.text }} maxFontSizeMultiplier={1.3}>{membership.plan}</Text>
        </View>
        <View><Tag text={membership.cancelled ? 'Cancelled' : membership.status} tone={membership.cancelled ? 'off' : undefined} /></View>
      </View>
      {first && (
        <Text className="mt-1 text-[14px] leading-[20px] font-medium" style={{ color: pass.text }} maxFontSizeMultiplier={1.3}>
          {`${first.name}${membership.classes.length > 1 ? ` and ${membership.classes.length - 1} more` : ''}${first.coach ? `, ${first.coach}` : ''}`}
        </Text>
      )}
      <View className="mt-3 flex-row flex-wrap items-center justify-between gap-x-3 gap-y-0.5 border-t pt-2.5" style={{ borderColor: pass.line }}>
        <Text className="text-[14px] leading-[20px] font-semibold tracking-[0.2px]" style={{ color: pass.text }} accessibilityLabel={`Membership ID ${membership.code}`} maxFontSizeMultiplier={1.3}>{membership.code}</Text>
        <Text className="text-[14px] leading-[20px] font-medium" style={{ color: pass.soft }} maxFontSizeMultiplier={1.3}>{until} <Text className="font-semibold" style={{ color: pass.text }}>{shortDate(day)}</Text></Text>
      </View>
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} className="active:opacity-90" accessibilityRole="button" accessibilityLabel={`Membership of ${membership.player.name}, ${membership.plan}, ${membership.status}, ${until.toLowerCase()} ${longDate(day)}`}>{card}</Pressable>
  ) : card;
}

/** The training batch, its coach and the level. */
export function MemberFacts({ membership }: { membership: Membership }) {
  if (membership.classes.length === 0 && !membership.level_name && membership.session_limit === null) return null;
  return (
    <Group title="Training">
      {membership.classes.map((item) => <Fact key={item.id} label={`${item.name}, ${item.location}`} value={`${item.days}, ${item.times}`} />)}
      {membership.classes[0]?.coach && <Fact label="Coach" value={[...new Set(membership.classes.map((item) => item.coach).filter(Boolean))].join(', ')} />}
      {membership.level_name && <Fact label="Level" value={membership.level_name} />}
      {membership.session_limit !== null && <Fact label="Sessions in this period" value={`${membership.sessions_used} of ${membership.session_limit} booked`} />}
    </Group>
  );
}
