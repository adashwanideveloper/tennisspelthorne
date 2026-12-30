import { ChevronRight, type LucideIcon } from '../icons';
import { Children, type ReactNode } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { color } from '../theme';
import { IconTile } from './Icon';
import { Section } from './Type';

export function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View className="mb-7">
      {title && <Section className="mb-3">{title}</Section>}
      <View className="overflow-hidden rounded-[24px] bg-mist py-1.5" style={{ borderCurve: 'continuous' }}>{Children.toArray(children)}</View>
    </View>
  );
}

const ROW = 'min-h-[60px] flex-row items-center gap-3.5 px-4 py-2.5';

/** A label and its value. With `href`, tapping calls, emails or opens the map. */
export function Fact({ icon, label, value, href }: { icon: LucideIcon; label: string; value: string; href?: string }) {
  const content = (
    <>
      <IconTile icon={icon} tint="bg-white" />
      <View className="flex-1">
        <Text className="text-[13px] leading-[18px] font-medium text-slate">{label}</Text>
        <Text className={`text-[16px] leading-[22px] font-semibold ${href ? 'text-brand' : 'text-ink'}`} selectable={!href}>{value}</Text>
      </View>
    </>
  );
  return href ? (
    <Pressable className={`${ROW} active:opacity-60`} accessibilityRole="link" accessibilityLabel={`${label}, ${value}`} onPress={() => Linking.openURL(href).catch(() => {})}>{content}</Pressable>
  ) : (
    <View className={ROW} accessible accessibilityLabel={`${label}, ${value}`}>{content}</View>
  );
}

export function LinkRow({ icon, title, note, onPress }: { icon: LucideIcon; title: string; note?: string; onPress: () => void }) {
  return (
    <Pressable className={`${ROW} active:opacity-60`} accessibilityRole="button" accessibilityLabel={[title, note].filter(Boolean).join(', ')} onPress={onPress}>
      <IconTile icon={icon} tint="bg-white" />
      <View className="flex-1">
        <Text className="text-[16px] leading-[22px] font-semibold text-ink">{title}</Text>
        {note && <Text className="text-[14px] leading-[18px] font-normal text-slate">{note}</Text>}
      </View>
      <ChevronRight size={20} color={color.faint} />
    </Pressable>
  );
}
