import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { MemberPass } from '../../components/MemberPass';
import { PlanList } from '../../components/PlanList';
import { Avatar } from '../../components/Players';
import { Group, LinkRow } from '../../components/Rows';
import { Loading, Problem, Screen } from '../../components/Screen';
import { Body, Section } from '../../components/Type';
import { ChevronRight, ReceiptText } from '../../icons';
import { useLoad } from '../../lib/useLoad';
import { usePlayers } from '../../lib/usePlayers';
import { color } from '../../theme';
import type { Overview, Plan, Player } from '../../types';

const open = (player: { id: number }, plan?: Plan) => router.push(`/child/${player.id}/membership${plan ? `?plan=${plan.id}` : ''}`);

/** The memberships of the family, the payments, and the plans on sale. */
export default function Membership() {
  const { players, error, retry } = usePlayers();
  const { data: overview, error: overviewError, reload, refreshing, onRefresh } = useLoad<Overview>('/overview');
  const { data: plans } = useLoad<Plan[]>('/plans');
  const [chosen, setChosen] = useState<number | null>(null);
  const [asking, setAsking] = useState<Plan | null>(null);

  if (!players || !overview) return error || overviewError ? <Problem message={(error ?? overviewError)!} retry={() => { retry(); void reload(); }} /> : <Loading />;
  const { memberships } = overview;
  const without = players.filter((player) => player.is_active && !memberships.some((membership) => membership.player.id === player.id));

  // With one child there is nothing to ask.
  const choose = (plan: Plan) => (players.length === 0 ? router.push('/child/new') : players.length === 1 ? open(players[0], plan) : setAsking(plan));

  return (
    <Screen tab title="Membership" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.brand} colors={[color.brand]} />}>
      {memberships.length > 0 && <View className="mb-4 gap-3">{memberships.map((membership) => <MemberPass key={membership.id} membership={membership} onPress={() => open(membership.player)} />)}</View>}
      {without.length > 0 && <View className="mb-7 gap-2.5">{without.map((player) => <PlayerRow key={player.id} player={player} note={NOTE[player.stage]} onPress={() => open(player)} />)}</View>}
      <Group><LinkRow icon={ReceiptText} title="Payments and receipts" note={overview.to_pay ? `${overview.to_pay} to pay` : undefined} onPress={() => router.push('/payments')} /></Group>

      {!!plans?.length && (
        <>
          <Section className="mb-3">Our plans</Section>
          <PlanList plans={plans} chosen={chosen ?? plans[0].id} onChoose={setChosen} action={(plan) => <Button title="Choose this plan" accessibilityLabel={`Choose ${plan.name}`} onPress={() => choose(plan)} className="mt-5" />} />
        </>
      )}

      <Dialog open={!!asking} onClose={() => setAsking(null)} title="Who is it for?">
        <Body muted className="mb-4">{asking?.name}, {asking?.price} {asking?.period}</Body>
        <View className="gap-2.5">
          {players.map((player) => <PlayerRow key={player.id} player={player} note={player.status} onPress={() => { const plan = asking!; setAsking(null); open(player, plan); }} />)}
        </View>
      </Dialog>
    </Screen>
  );
}

const NOTE: Record<Player['stage'], string> = {
  registered: 'No membership yet. A free trial comes first.', provisional: 'No membership yet. It starts after the trial.', offered: 'Passed the trial. Choose a plan.',
  closed: 'No membership', member: 'No plan yet', lapsed: 'The membership has ended',
};

function PlayerRow({ player, note, onPress }: { player: Player; note: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${player.name}, ${note}`} className="flex-row items-center gap-3.5 rounded-[24px] bg-mist p-4 active:opacity-70" style={{ borderCurve: 'continuous' }}>
      <Avatar player={player} size={46} />
      <View className="flex-1">
        <Text className="text-[17px] leading-[23px] font-bold text-ink">{player.name}</Text>
        <Text className="text-[14px] leading-[19px] font-normal text-slate">{note}</Text>
      </View>
      <ChevronRight size={20} color={color.faint} />
    </Pressable>
  );
}
