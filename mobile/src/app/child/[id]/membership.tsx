import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { Button } from '../../../components/Button';
import { Confirm, Dialog } from '../../../components/Dialog';
import { Cards, Pills } from '../../../components/Field';
import { MemberFacts, MemberPass } from '../../../components/MemberPass';
import { PaymentRow } from '../../../components/PaymentRow';
import { PlanList } from '../../../components/PlanList';
import { Empty, FormMessage, Loading, Problem, Screen } from '../../../components/Screen';
import { useToast } from '../../../components/Toast';
import { Body, Heading, Section, Small } from '../../../components/Type';
import { CreditCard, RefreshCw, TicketCheck } from '../../../icons';
import { api } from '../../../lib/api';
import { addDays, dayName, longDate, weekday } from '../../../lib/format';
import { pay } from '../../../lib/pay';
import { useLoad } from '../../../lib/useLoad';
import { color } from '../../../theme';
import type { ChildMembership } from '../../../types';

/** The plan of one child: buy, renew, change or cancel it. */
export default function ChildMembershipScreen() {
  const { id, plan: wanted } = useLocalSearchParams<{ id: string; plan?: string }>();
  const path = `/children/${id}/membership`;
  const { data, error, reload, setData, refreshing, onRefresh } = useLoad<ChildMembership>(path);
  const [open, setOpen] = useState<'change' | 'cancel' | null>(null);
  const [renewing, setRenewing] = useState(!!wanted);
  const toast = useToast();

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const { membership, player, problem } = data;
  const running = !!membership?.is_running;
  // Someone who has just paid does not want to see the plans again.
  const calm = running && membership.state === 'active' && !renewing;

  const act = async (action: 'change' | 'cancel' | 'keep', message: string, body?: Record<string, unknown>) => {
    setData(await api<ChildMembership>('POST', `${path}/${action}`, body));
    setOpen(null);
    toast(message);
  };

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.brand} colors={[color.brand]} />}>
      {membership ? (
        <>
          <View className="mb-3"><MemberPass membership={membership} /></View>
          <Body muted className="mb-5 px-1">{summary(data)}</Body>
          <MemberFacts membership={membership} />
        </>
      ) : (
        <>
          <Heading className="mb-1.5">A plan for {player.first_name}</Heading>
          <Body muted className="mb-5">{data.offer ? `The coach recommends the ${data.offer.level.toLowerCase()} level.` : 'Coaching and courts, all year round.'}</Body>
        </>
      )}

      {!membership && problem ? (
        <Empty icon={TicketCheck} title="Not yet" text={problem}>
          {data.stage === 'registered' ? <Button title="Find a free trial" onPress={() => router.navigate(`/book?view=find&player=${id}`)} /> : <Button title="Contact the club" kind="soft" onPress={() => router.push('/page/contact')} />}
        </Empty>
      ) : !problem && !calm ? (
        <Choose data={data} wanted={Number(wanted) || membership?.plan_id || null} path={path} />
      ) : null}

      {running && (
        <View className="mb-6 gap-2.5">
          {calm && !problem && <Button title="Pay the next period" kind="soft" icon={RefreshCw} onPress={() => setRenewing(true)} />}
          {membership.cancelled ? (
            <Button title="Keep membership" onPress={() => act('keep', 'The membership goes on').catch((e: Error) => toast(e.message, 'bad'))} />
          ) : (
            <>
              <Button title="Change plan" kind="soft" onPress={() => setOpen('change')} />
              <Button title="Cancel membership" kind="danger" onPress={() => setOpen('cancel')} />
            </>
          )}
        </View>
      )}

      {data.payments.length > 0 && (
        <View className={membership ? '' : 'mt-6'}>
          <Section className="mb-2.5">Last payments</Section>
          {data.payments.map((payment) => <PaymentRow key={payment.id} payment={payment} />)}
          <Button title="All payments" kind="plain" onPress={() => router.push('/payments')} />
        </View>
      )}

      {membership && <ChangeDialog data={data} open={open === 'change'} onClose={() => setOpen(null)} onChange={(plan_id) => act('change', 'Changed from the next payment', { plan_id })} />}
      <Confirm
        open={open === 'cancel'}
        onClose={() => setOpen(null)}
        title="Cancel the membership?"
        text={`The last day is ${data.last_day_if_cancelled ? dayName(data.last_day_if_cancelled) : 'today'}. Until then ${player.first_name} can come to all classes. Places after that day go to other children.`}
        action="Cancel membership"
        danger
        onConfirm={() => act('cancel', 'Membership cancelled')}
      />
    </Screen>
  );
}

function summary({ membership, player }: ChildMembership) {
  if (!membership) return '';
  const { state, price, period, cancelled, auto_renews, next_plan, ends_on } = membership;
  if (cancelled) return state === 'cancelled' ? 'This membership has ended. You can start again at any time.' : `Cancelled. ${player.first_name} can come to all classes until the last day.`;
  const next = next_plan ? ` It changes to ${next_plan} with the next payment.` : '';
  if (state === 'overdue') return `The payment for the next period is missing. Please pay ${price} so ${player.first_name} keeps the place in the class.`;
  if (state === 'due') return `It ends soon. Renew it for ${price} and ${player.first_name} keeps the place in the class.${next}`;
  if (state === 'expired') return 'This membership has ended. You can start again at any time.';
  return `${price} ${period}.${auto_renews ? ` The card is charged again on ${longDate(addDays(ends_on, 1))}.` : ''}${next}`;
}

/** Plan, class and first day, then the payment. */
function Choose({ data, wanted, path }: { data: ChildMembership; wanted: number | null; path: string }) {
  const { membership, plans, classes, earliest_start: today, pays_online: online, player } = data;
  const [plan, setPlan] = useState((plans.find((item) => item.name === membership?.next_plan) ?? plans.find((item) => item.id === wanted) ?? plans[0])?.id);
  const [batch, setBatch] = useState('none');
  const [start, setStart] = useState(today);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const chosen = plans.find((item) => item.id === plan);
  if (!chosen) return <Body muted className="mb-7">There are no plans on sale right now.</Body>;

  // A renewal goes on after the paid time, so there is no day to choose.
  const starts = !membership?.is_running;
  const monday = Array.from({ length: 7 }, (_, index) => addDays(today, index + 1)).find((date) => weekday(date) === 'Monday')!;
  const month = `${addDays(`${today.slice(0, 7)}-28`, 4).slice(0, 7)}-01`;
  const days = [...new Set([today, monday, month])].sort();

  const buy = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await pay(path, { plan_id: chosen.id, programme_id: batch === 'none' ? null : Number(batch), starts_on: starts ? start : null });
    } catch (error) {
      setMessage((error as Error).message);
    }
    setBusy(false);
  };

  return (
    <View className="mb-6">
      <Section className="mb-2.5">{membership ? 'Renew' : 'Choose a plan'}</Section>
      <PlanList plans={plans} chosen={chosen.id} onChoose={setPlan} />
      {classes.length > 0 && (
        <View className="mt-5">
          <Cards
            label={membership?.classes.length ? 'Add a weekly class' : 'Weekly class'}
            value={batch}
            onChange={setBatch}
            options={[{ value: 'none', text: membership?.classes.length ? 'No other class' : 'Choose later', note: null }, ...classes.map((item) => ({ value: String(item.id), text: item.name, note: [`${item.days}, ${item.times}`, [item.location, item.coach].filter(Boolean).join(', ')].join('\n') }))]}
          />
        </View>
      )}
      {starts && <View className={classes.length ? '' : 'mt-5'}><Pills label="First day" value={start} onChange={setStart} options={days.map((date) => ({ value: date, text: date === today ? 'Today' : dayName(date) }))} /></View>}
      {message && <FormMessage text={message} />}
      <Button title={online ? `Pay ${chosen.price}` : 'Ask for this plan'} icon={online ? CreditCard : undefined} onPress={buy} busy={busy} className="mt-2" />
      <Small className="mt-3 text-center">
        {!online ? 'You pay at the club. The membership starts when we have the money.' : chosen.renews ? `${chosen.price} ${chosen.period} by card, until you cancel.` : `One payment for ${player.first_name}, on the secure payment page.`}
      </Small>
    </View>
  );
}

function ChangeDialog({ data, open, onClose, onChange }: { data: ChildMembership; open: boolean; onClose: () => void; onChange: (plan: number) => Promise<void> }) {
  const [plan, setPlan] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const others = data.plans.filter((item) => item.id !== data.membership!.plan_id || data.membership!.next_plan);

  const save = async () => {
    setBusy(true);
    setError(null);
    await onChange(Number(plan)).catch((e: Error) => setError(e.message));
    setBusy(false);
  };

  return (
    <Dialog open={open} onClose={onClose} title="Change plan" footer={<Button title="Change plan" onPress={save} busy={busy} disabled={!plan} />}>
      <Body muted className="mb-4">The new plan starts with the next payment, after {longDate(data.membership!.ends_on)}.</Body>
      {error && <FormMessage text={error} />}
      <Cards label="New plan" value={plan} onChange={setPlan} options={others.map((item) => ({ value: String(item.id), text: item.name, note: `${item.price} ${item.period}` }))} />
    </Dialog>
  );
}
