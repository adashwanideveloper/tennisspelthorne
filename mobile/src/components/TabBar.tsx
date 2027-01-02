import { CalendarDays, CalendarPlus, CircleUserRound, House, type LucideIcon, TicketCheck } from '../icons';
import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color } from '../theme';
import { tick } from './Toast';

const TABS: Record<string, { title: string; icon: LucideIcon }> = {
  home: { title: 'Home', icon: House },
  book: { title: 'Book', icon: CalendarPlus },
  membership: { title: 'Membership', icon: TicketCheck },
  account: { title: 'Account', icon: CircleUserRound },
  // Coaches
  sessions: { title: 'Sessions', icon: CalendarDays },
  me: { title: 'Account', icon: CircleUserRound },
};

type Props = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/** A floating bar above the page. */
export function TabBar({ state, emitter, navigateToTab }: Props) {
  const insets = useSafeAreaInsets();
  if (state.routes.length < 2) return null;
  return (
    <View className="absolute inset-x-0 items-center px-3.5" style={{ bottom: Math.max(insets.bottom, 12) }} pointerEvents="box-none">
      <View className="w-full max-w-[420px] flex-row rounded-full border border-line bg-white p-1" style={{ boxShadow: '0 6 20 0 rgba(14, 26, 36, 0.14)' }} accessibilityRole="tablist">
        {state.routes.map((route, index) => {
          const { title, icon: Icon } = TABS[route.name];
          const active = state.index === index;
          const open = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (active || event.defaultPrevented) return;
            tick();
            navigateToTab(route.key);
          };
          return (
            <Pressable key={route.key} onPress={open} accessibilityRole="tab" accessibilityLabel={title} accessibilityState={{ selected: active }} className={`h-[52px] flex-1 items-center justify-center gap-0.5 rounded-full ${active ? 'bg-brand-tint' : 'active:opacity-60'}`}>
              <Icon size={22} color={active ? color.brand : color.slate} strokeWidth={active ? 2.4 : 1.9} />
              <Text className={`text-[12px] leading-[15px] font-semibold ${active ? 'text-brand' : 'text-slate'}`} numberOfLines={1} maxFontSizeMultiplier={1.1}>{title}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
