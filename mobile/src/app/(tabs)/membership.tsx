import { Check, ShieldCheck } from '../../icons';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { Button } from '../../components/Button';
import { Dot } from '../../components/Field';
import { Loading, Problem, Screen } from '../../components/Screen';
import { tick } from '../../components/Toast';
import { Small } from '../../components/Type';
import { api } from '../../lib/api';
import { openSite } from '../../lib/website';
import { color } from '../../theme';
import type { Plan } from '../../types';

/** The plans on sale. Paying happens on the club's website, on the secure payment page. */
export default function Membership() {
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);

  const load = useCallback(() => {
    setError(null);
    api<Plan[]>('GET', '/plans').then(setPlans, (e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  if (!plans) return error ? <Problem message={error} retry={load} /> : <Loading />;
  if (plans.length === 0) return <Screen tab title="Membership" intro="There are no plans on sale right now." />;

  const open = plans.find((item) => item.id === chosen) ?? plans[0];

  return (
    <Screen tab title="Membership" intro="Choose the plan that fits your family.">
      <View className="gap-3">
        {plans.map((plan) => <PlanCard key={plan.id} plan={plan} open={plan === open} onOpen={() => { tick(); setChosen(plan.id); }} />)}
      </View>
      <View className="mt-5 flex-row items-center justify-center gap-2">
        <ShieldCheck size={17} color={color.slate} />
        <Small>You sign up on the club's website.</Small>
      </View>
    </Screen>
  );
}

function PlanCard({ plan, open, onOpen }: { plan: Plan; open: boolean; onOpen: () => void }) {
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
            <Button title="Choose this plan" accessibilityLabel={`Choose ${plan.name}`} onPress={() => openSite(plan.path)} className="mt-5" />
          </Animated.View>
        )}
      </View>
    </Animated.View>
  );
}
