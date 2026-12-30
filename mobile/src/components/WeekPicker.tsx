import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from '../icons';
import { addDays, dayName, dayNumber, month, weekday } from '../lib/format';
import { color } from '../theme';
import { tick } from './Toast';
import { Section } from './Type';

const WEEKS = 3;

/** The next three weeks, one at a time. A dot marks days with something to book. */
export function WeekPicker({ today, value, days, onChange }: { today: string; value: string; days: Set<string>; onChange: (date: string) => void }) {
  const weekOf = (date: string) => Math.min(WEEKS - 1, Math.max(0, Math.floor((Date.parse(date) - Date.parse(today)) / 604_800_000)));
  const [week, setWeek] = useState(weekOf(value));
  const [shown, setShown] = useState(value);
  if (shown !== value) {
    // The day was changed from outside, for example by a filter.
    setShown(value);
    setWeek(weekOf(value));
  }
  const first = addDays(today, week * 7);
  const last = addDays(first, 6);
  const title = month(first) === month(last) ? `${dayNumber(first)} to ${dayNumber(last)} ${month(last)}` : `${dayNumber(first)} ${month(first).slice(0, 3)} to ${dayNumber(last)} ${month(last).slice(0, 3)}`;
  const go = (step: number) => { tick(); setWeek(week + step); };

  return (
    <View className="mb-6">
      <View className="mb-2 flex-row items-center justify-between">
        <Section>{title}</Section>
        <View className="flex-row gap-2">
          <Arrow icon="left" off={week === 0} onPress={() => go(-1)} />
          <Arrow icon="right" off={week === WEEKS - 1} onPress={() => go(1)} />
        </View>
      </View>
      <View className="flex-row gap-1.5" accessibilityRole="radiogroup" accessibilityLabel="Day">
        {Array.from({ length: 7 }, (_, index) => addDays(first, index)).map((date) => {
          const on = date === value;
          const has = days.has(date);
          return (
            <Pressable key={date} onPress={() => { tick(); onChange(date); }} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${dayName(date)}${has ? '' : ', no sessions'}`} className={`h-[70px] flex-1 items-center justify-center rounded-[18px] active:opacity-70 ${on ? 'bg-brand' : 'bg-mist'}`} style={{ borderCurve: 'continuous' }}>
              <Text className={`text-[12px] leading-[16px] font-medium ${on ? 'text-white' : 'text-slate'}`} allowFontScaling={false}>{weekday(date).slice(0, 3)}</Text>
              <Text className={`text-[19px] leading-[25px] font-bold ${on ? 'text-white' : has ? 'text-ink' : 'text-[#7C8995]'}`} allowFontScaling={false}>{dayNumber(date)}</Text>
              <View className={`mt-1 h-1.5 w-1.5 rounded-full ${has ? (on ? 'bg-lime' : 'bg-brand') : 'bg-transparent'}`} />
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
