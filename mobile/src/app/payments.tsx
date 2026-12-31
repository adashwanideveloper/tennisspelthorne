import { RefreshControl } from 'react-native';
import { PaymentRow } from '../components/PaymentRow';
import { Empty, Loading, Problem, Screen } from '../components/Screen';
import { Section } from '../components/Type';
import { ReceiptText } from '../icons';
import { useLoad } from '../lib/useLoad';
import { color } from '../theme';
import type { Payment } from '../types';

/** Everything the family has paid or still has to pay, with receipts. */
export default function Payments() {
  const { data, error, reload, refreshing, onRefresh } = useLoad<Payment[]>('/payments');
  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const open = data.filter((payment) => payment.is_open);
  const done = data.filter((payment) => !payment.is_open);

  return (
    <Screen title="Payments" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.brand} colors={[color.brand]} />}>
      {data.length === 0 && <Empty icon={ReceiptText} title="No payments yet" text="Your payments and their receipts appear here." />}
      {open.length > 0 && <Section className="mb-3">To pay</Section>}
      {open.map((payment) => <PaymentRow key={payment.id} payment={payment} />)}
      {open.length > 0 && done.length > 0 && <Section className="mb-3 mt-5">Before</Section>}
      {done.map((payment) => <PaymentRow key={payment.id} payment={payment} />)}
    </Screen>
  );
}
