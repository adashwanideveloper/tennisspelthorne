import { useCallback, useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Group, LinkRow } from '../../components/Rows';
import { Loading, Problem, Screen } from '../../components/Screen';
import { Small } from '../../components/Type';
import { siteUrl } from '../../config';
import { api } from '../../lib/api';
import type { Plan } from '../../types';

/** The plans on sale. Buying one happens on the club's website, on the secure payment page. */
export default function Membership() {
  const insets = useSafeAreaInsets();
  const [plans, setPlans] = useState<Plan[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    api<Plan[]>('GET', '/plans').then(setPlans, (e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  if (!plans) return error ? <Problem message={error} retry={load} /> : <Loading />;

  return (
    <Screen title="Membership" intro={plans.length ? 'Choose a plan to see what is included.' : 'There are no plans on sale right now.'} contentContainerStyle={{ paddingTop: insets.top + 18, paddingBottom: 24 }}>
      {plans.length > 0 && (
        <>
          <Group>
            {plans.map((plan) => <LinkRow key={plan.id} title={plan.name} note={plan.period} value={plan.price} onPress={() => Linking.openURL(siteUrl(plan.path)).catch(() => {})} />)}
          </Group>
          <Small>Plans open on our website, where you can buy them.</Small>
        </>
      )}
    </Screen>
  );
}
