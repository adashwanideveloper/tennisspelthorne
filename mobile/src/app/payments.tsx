import { RefreshControl } from 'react-native';
import { PaymentRow } from '../components/PaymentRow';
import { Empty, Grid, Loading, Problem, Screen } from '../components/Screen';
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
    <Screen wide title="Payments" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.brand} colors={[color.brand]} />}>
      {data.length === 0 && <Empty icon={ReceiptText} title="No payments yet" text="Your payments and their receipts appear here." />}
      {open.length > 0 && <Section className="mb-2.5">To pay</Section>}
      <Grid>{open.map((payment) => <PaymentRow key={payment.id} payment={payment} />)}</Grid>
      {open.length > 0 && done.length > 0 && <Section className="mb-2.5 mt-3.5">Before</Section>}
      <Grid>{done.map((payment) => <PaymentRow key={payment.id} payment={payment} />)}</Grid>
    </Screen>
  );
}
