import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { Check } from '../icons';
import { color } from '../theme';
import type { Plan } from '../types';
import { Dot } from './Field';
import { tick } from './Toast';

/** The plans on sale. The chosen one shows what it includes, and `action` below that. */
export function PlanList<T extends Plan>({ plans, chosen, onChoose, action }: { plans: T[]; chosen: number; onChoose: (id: number) => void; action?: (plan: T) => ReactNode }) {
  return (
    <View className="gap-3">
      {plans.map((plan) => <PlanCard key={plan.id} plan={plan} open={plan.id === chosen} onOpen={() => { tick(); onChoose(plan.id); }} action={action?.(plan)} />)}
    </View>
  );
}

function PlanCard({ plan, open, onOpen, action }: { plan: Plan; open: boolean; onOpen: () => void; action?: ReactNode }) {
  return (
    <Animated.View layout={LinearTransition.duration(220)}>
      <View className={`rounded-[24px] border-2 ${open ? 'border-brand bg-white' : 'border-mist bg-mist'}`} style={{ borderCurve: 'continuous' }}>
        <Pressable onPress={onOpen} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${plan.name}, ${plan.price} ${plan.period}`} className="flex-row items-center gap-3.5 p-4 active:opacity-70">
          <Dot on={open} />
          <Text className="flex-1 text-[17px] leading-[23px] font-bold text-ink">{plan.name}</Text>
          <View className="items-end">
            <Text className="text-[22px] leading-[27px] font-bold tracking-[-0.5px] text-ink">{plan.price}</Text>
            <Text className="text-[13px] leading-[17px] font-medium text-slate">{plan.period}</Text>
          </View>
        </Pressable>
        {open && (
          <Animated.View entering={FadeIn.duration(220)} className="px-4 pb-4">
            <View className="gap-2.5 border-t border-line pt-4">
              {plan.features.map((feature) => (
                <View key={feature} className="flex-row gap-2.5">
                  <View className="mt-px h-5 w-5 items-center justify-center rounded-full bg-lime"><Check size={13} color={color.ink} strokeWidth={3.2} /></View>
                  <Text className="flex-1 text-[15px] leading-[21px] font-normal text-ink">{feature}</Text>
                </View>
              ))}
            </View>
            {action}
          </Animated.View>
        )}
      </View>
    </Animated.View>
  );
}
