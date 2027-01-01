import { ChevronRight, type LucideIcon } from '../icons';
import { Children, type ReactNode } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { color } from '../theme';
import { Section } from './Type';

/** Rows on one soft card, with a thin line between them. */
export function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View className="mb-6">
      {title && <Section className="mb-2.5">{title}</Section>}
      <View className="overflow-hidden rounded-[20px] bg-mist px-4" style={{ borderCurve: 'continuous' }}>
        {Children.toArray(children).map((row, index) => <View key={index} className={index ? 'border-t border-line' : ''}>{row}</View>)}
      </View>
    </View>
  );
}

const FACT = 'min-h-[46px] flex-row flex-wrap items-center justify-between gap-x-4 gap-y-0.5 py-3';

/** A label with its value at the other end, or below it when both do not fit in one line. With `href`, tapping calls, emails or opens the map. */
export function Fact({ label, value, href }: { label: string; value: string; href?: string }) {
  const content = (
    <>
      <Text className="text-[15px] leading-[20px] font-normal text-slate">{label}</Text>
      <Text className={`text-[15px] leading-[21px] font-semibold ${href ? 'text-brand' : 'text-ink'}`} selectable={!href}>{value}</Text>
    </>
  );
  return href ? (
    <Pressable className={`${FACT} active:opacity-60`} accessibilityRole="link" accessibilityLabel={`${label}, ${value}`} onPress={() => Linking.openURL(href).catch(() => {})}>{content}</Pressable>
  ) : (
    <View className={FACT} accessible accessibilityLabel={`${label}, ${value}`}>{content}</View>
  );
}

export function LinkRow({ icon: Icon, title, note, danger, onPress }: { icon: LucideIcon; title: string; note?: string; danger?: boolean; onPress: () => void }) {
  return (
    <Pressable className="min-h-[50px] flex-row items-center gap-3 py-2.5 active:opacity-60" accessibilityRole="button" accessibilityLabel={[title, note].filter(Boolean).join(', ')} onPress={onPress}>
      <Icon size={20} color={danger ? color.red : color.brand} strokeWidth={2} />
      <View className="min-w-0 flex-1">
        <Text className={`text-[16px] leading-[21px] font-semibold ${danger ? 'text-danger' : 'text-ink'}`}>{title}</Text>
        {note && <Text className="text-[14px] leading-[19px] font-normal text-slate">{note}</Text>}
      </View>
      <ChevronRight size={18} color={color.faint} strokeWidth={2.2} />
    </Pressable>
  );
}
