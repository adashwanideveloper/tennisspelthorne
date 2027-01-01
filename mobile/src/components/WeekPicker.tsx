import { Pressable, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from '../icons';
import { addDays, dayName, dayNumber, weekday } from '../lib/format';
import { color } from '../theme';
import { tick } from './Toast';
import { Section } from './Type';

const WEEKS = 3;

/** The next three weeks, one at a time, under the name of the chosen day. Days with something to book have a colour. */
export function WeekPicker({ today, value, days, onChange }: { today: string; value: string; days: Set<string>; onChange: (date: string) => void }) {
  const week = Math.min(WEEKS - 1, Math.max(0, Math.floor((Date.parse(value) - Date.parse(today)) / 604_800_000)));
  const weekFrom = (index: number) => Array.from({ length: 7 }, (_, day) => addDays(today, index * 7 + day));
  const choose = (date: string) => { tick(); onChange(date); };
  // Another week opens on its first day with something to book.
  const go = (index: number) => choose(weekFrom(index).find((date) => days.has(date)) ?? weekFrom(index)[0]);

  return (
    <View className="mb-4">
      <View className="mb-1.5 flex-row items-center gap-1.5">
        <Section className="flex-1" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{dayName(value)}</Section>
        <Arrow icon="left" off={week === 0} onPress={() => go(week - 1)} />
        <Arrow icon="right" off={week === WEEKS - 1} onPress={() => go(week + 1)} />
      </View>
      <View className="-mx-1.5 flex-row" accessibilityRole="radiogroup" accessibilityLabel="Day">
        {weekFrom(week).map((date) => {
          const on = date === value;
          const has = days.has(date);
          return (
            <Pressable key={date} onPress={() => choose(date)} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${dayName(date)}${has ? '' : ', no sessions'}`} className="flex-1 px-[3px] active:opacity-70">
              <View className={`h-[56px] items-center justify-center rounded-[14px] ${on ? 'bg-brand' : has ? 'bg-brand-tint' : 'bg-white'}`} style={{ borderCurve: 'continuous' }}>
                <Text className={`text-[12px] leading-[16px] font-medium ${on ? 'text-white' : 'text-slate'}`} allowFontScaling={false}>{weekday(date).slice(0, 3)}</Text>
                <Text className={`text-[19px] leading-[24px] font-bold ${on ? 'text-white' : has ? 'text-ink' : 'text-[#7C8995]'}`} allowFontScaling={false}>{dayNumber(date)}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function Arrow({ icon, off, onPress }: { icon: 'left' | 'right'; off: boolean; onPress: () => void }) {
  const Icon = icon === 'left' ? ChevronLeft : ChevronRight;
  return (
    <Pressable onPress={onPress} disabled={off} hitSlop={4} accessibilityRole="button" accessibilityLabel={icon === 'left' ? 'Week before' : 'Next week'} accessibilityState={{ disabled: off }} className={`h-10 w-10 items-center justify-center rounded-full bg-mist active:opacity-60 ${off ? 'opacity-40' : ''}`}>
      <Icon size={20} color={color.ink} strokeWidth={2.2} />
    </Pressable>
  );
}
