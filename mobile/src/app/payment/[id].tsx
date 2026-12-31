import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { IconTile } from '../../components/Icon';
import { Fact, Group } from '../../components/Rows';
import { FormMessage, Loading, Problem, Screen } from '../../components/Screen';
import { useToast } from '../../components/Toast';
import { Body, Heading } from '../../components/Type';
import { Banknote, CalendarCheck, CalendarDays, Check, CreditCard, Hourglass, ReceiptText, TicketCheck, Undo2, X, type LucideIcon } from '../../icons';
import { longDate } from '../../lib/format';
import { pay } from '../../lib/pay';
import { useSession } from '../../lib/session';
import { useLoad } from '../../lib/useLoad';
import { useOptions } from '../../lib/useOptions';
import { openSite } from '../../lib/website';
import { color } from '../../theme';
import type { Payment } from '../../types';

const LOOK: Record<Payment['status'], { icon: LucideIcon; tint: string; ink: string; title: string }> = {
  paid: { icon: Check, tint: 'bg-lime', ink: color.ink, title: 'Paid. Thank you!' },
  pending: { icon: Hourglass, tint: 'bg-brand-tint', ink: color.brand, title: 'Waiting for your payment' },
  failed: { icon: X, tint: 'bg-[#FDEEED]', ink: color.red, title: 'The payment did not work' },
  refunded: { icon: Undo2, tint: 'bg-mist', ink: color.slate, title: 'You got this money back' },
  cancelled: { icon: X, tint: 'bg-mist', ink: color.slate, title: 'This payment is no longer needed' },
};

/** One payment: its result after the payment page, a way to pay it now, and the receipt. */
export default function PaymentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: payment, error, reload } = useLoad<Payment>(`/payments/${id}`);
  const { reloadPlayers } = useSession();
  const online = useOptions()?.pays_online;
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const toast = useToast();
  const status = payment?.status;

  // The bank can need a moment, and the person may still be on the payment page.
  useEffect(() => {
    if (status !== 'pending') return;
    let left = 40;
    const timer = setInterval(() => (left-- > 0 ? void reload() : clearInterval(timer)), 4000);
    const state = AppState.addEventListener('change', (next) => next === 'active' && void reload());
    return () => {
      clearInterval(timer);
      state.remove();
    };
  }, [status, reload]);

  const before = useRef(status);
  useEffect(() => {
    if (before.current === 'pending' && status === 'paid') {
      toast('Payment received');
      void reloadPlayers();
    }
    before.current = status;
  }, [status, toast, reloadPlayers]);

  if (!payment) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const look = LOOK[payment.status];

  const start = async () => {
    setBusy(true);
    setProblem(null);
    await pay(`/payments/${payment.id}/pay`, {}, 'replace').catch((e: Error) => setProblem(e.message));
    setBusy(false);
    void reload();
  };

  return (
    <Screen message={problem}>
      <View className="mb-7 mt-3 items-center" accessibilityLiveRegion="polite">
        <IconTile icon={look.icon} size={84} tint={look.tint} ink={look.ink} />
        <Heading className="mt-5 text-center text-[25px] leading-[31px]">{look.title}</Heading>
        <Text className="mt-1 text-[40px] leading-[50px] font-bold tracking-[-1px] text-ink" maxFontSizeMultiplier={1.3}>{payment.amount}</Text>
        <Body muted className="text-center">{payment.description}</Body>
      </View>

      {payment.is_open && (online
        ? <Button title={payment.status === 'failed' ? 'Try again' : `Pay ${payment.amount} now`} icon={CreditCard} onPress={start} busy={busy} className="mb-7" />
        : <FormMessage calm text={`Please pay at the club. ${payment.for === 'membership' ? 'The membership starts' : 'Your booking counts as paid'} when we have the money.`} />)}

      <Group>
        <Fact icon={ReceiptText} label="Payment ID" value={payment.code} />
        <Fact icon={CalendarDays} label={payment.paid_at ? 'Paid on' : 'Made on'} value={longDate((payment.paid_at ?? payment.created_at).slice(0, 10))} />
        {payment.method_label && <Fact icon={Banknote} label="Paid with" value={payment.method_label} />}
        {payment.period_from && payment.period_to && <Fact icon={CalendarCheck} label="For the time" value={`${longDate(payment.period_from)} to ${longDate(payment.period_to)}`} />}
        {payment.refunded_at && <Fact icon={Undo2} label="Refunded on" value={longDate(payment.refunded_at.slice(0, 10))} />}
      </Group>

      <View className="gap-2.5">
        {payment.paid_at && <Button title="Open the receipt" kind="soft" icon={ReceiptText} onPress={() => openSite(payment.path)} />}
        {payment.booking_id && <Button title="See the booking" kind="plain" onPress={() => router.navigate(`/booking/${payment.booking_id}`)} />}
        {payment.for === 'membership' && payment.player && <Button title="See the membership" kind="plain" icon={TicketCheck} onPress={() => router.navigate(`/child/${payment.player!.id}/membership`)} />}
      </View>
    </Screen>
  );
}
