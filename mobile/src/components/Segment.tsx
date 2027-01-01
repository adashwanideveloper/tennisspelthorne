import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLayout } from '../lib/useLayout';
import { tick } from './Toast';

type Option<T> = { value: T; text: string; count?: number };

/** Two or three views of one screen. */
export function Segment<T extends string>({ options, value, onChange }: { options: Option<T>[]; value: T; onChange: (value: T) => void }) {
  return (
    <View className="mb-4 w-full max-w-[560px] flex-row rounded-full bg-mist p-1" accessibilityRole="tablist">
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Pressable key={option.value} onPress={() => { if (!on) { tick(); onChange(option.value); } }} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={option.count ? `${option.text}, ${option.count}` : option.text} className={`min-h-[40px] grow flex-row items-center justify-center gap-1.5 rounded-full px-2 ${on ? 'bg-white' : 'active:opacity-60'}`} style={on ? { boxShadow: '0 1 4 0 rgba(14, 26, 36, 0.14)' } : undefined}>
            <Text className={`text-[15px] font-semibold ${on ? 'text-ink' : 'text-slate'}`} numberOfLines={1} maxFontSizeMultiplier={1.15}>{option.text}</Text>
            {!!option.count && <View className="min-w-[20px] items-center rounded-full bg-lime px-1.5"><Text className="text-[13px] leading-[19px] font-bold text-ink" allowFontScaling={false}>{option.count}</Text></View>}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Pills in one line that can be swiped, for choices inside a page. */
export function Chips<T extends string | number>({ label, options, value, onChange }: { label: string; options: { value: T; text: string }[]; value: T; onChange: (value: T) => void }) {
  const { edge } = useLayout();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3 grow-0" style={{ marginHorizontal: -edge }} contentContainerStyle={{ gap: 8, paddingHorizontal: edge }} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Pressable key={String(option.value)} onPress={() => { tick(); onChange(option.value); }} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={option.text} className={`min-h-[40px] justify-center rounded-full px-[18px] active:opacity-80 ${on ? 'bg-navy' : 'bg-mist'}`}>
            <Text className={`text-[15px] font-semibold ${on ? 'text-white' : 'text-ink'}`} maxFontSizeMultiplier={1.3}>{option.text}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
