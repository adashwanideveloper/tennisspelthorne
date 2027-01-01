import { Ban, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccess } from '../access';
import { api, useApi } from '../api';
import { count, Export, Facts, Filter, Filters, PagedTable, PageHead, Table, useListQuery, type Column } from '../components/list';
import { Confirm, Email, FormDrawer, Input, Select, Status, useToast } from '../components/ui';
import { date, day, money, today } from '../format';
import type { Paged, Payment, RosterBooking } from '../types';

/** How the club takes money itself. */
export const METHODS: [string, string][] = [['cash', 'Cash'], ['bank_transfer', 'Bank transfer'], ['card_at_club', 'Card at the club'], ['other', 'Other']];

const COLUMNS: Column<Payment>[] = [
  { head: 'For', kind: 'main', cell: (payment) => <span>{payment.description}<small>{payment.code}, {date(payment.paid_at ?? payment.created_at)}</small></span> },
  { head: 'Amount', cell: (payment) => <>{payment.amount}<small>{payment.method_label}</small></> },
  { head: 'Paid by', room: 'some', cell: (payment) => <>{payment.payer}{payment.email && <small><Email address={payment.email} /></small>}</> },
  { head: 'Status', kind: 'status', cell: (payment) => <Status text={payment.status_label} /> },
];

export function Payments() {
  const list = useListQuery();
  const { params, set, query } = list;
  const payments = useApi<Paged<Payment> & { paid_pence: number }>(`/payments${query}`);
  const [open, setOpen] = useState<Payment | null>(null);
  const facts = payments.data;

  return (
    <>
      <PageHead title="Payments" sub={facts && `${count(facts.meta.total, 'payment')}, ${money(facts.paid_pence)} received`}>
        <Export list="payments" query={query} />
      </PageHead>
      <Filters list={list} search="Name, payment or transaction ID">
        <Filter label="Any status" value={params.get('status')} onChange={(status) => set({ status })} options={[['paid', 'Paid'], ['pending', 'Waiting for payment'], ['failed', 'Payment failed'], ['refunded', 'Refunded'], ['cancelled', 'Cancelled']]} />
        <Filter label="Any method" value={params.get('method')} onChange={(method) => set({ method })} options={[['online', 'Card, online'], ...METHODS]} />
        <label className="from-to"><span>From</span><input type="date" value={params.get('from') ?? ''} max={params.get('to') ?? undefined} onChange={(event) => set({ from: event.target.value || null })} /></label>
        <label className="from-to"><span>to</span><input type="date" value={params.get('to') ?? ''} min={params.get('from') ?? undefined} onChange={(event) => set({ to: event.target.value || null })} /></label>
      </Filters>
      <PagedTable list={payments} onPage={(page) => set({ page })} empty={['No payments found', params.size ? 'Try a different search or filter.' : 'Payments for plans and sessions appear here.']} onOpen={setOpen} columns={COLUMNS} />
      {open && <PaymentDrawer payment={open} onClose={() => setOpen(null)} onSaved={payments.reload} />}
    </>
  );
}

/** The payments of one player. */
export const PaymentTable = ({ payments, onOpen }: { payments: Payment[]; onOpen: (payment: Payment) => void }) => <Table rows={payments} columns={COLUMNS} onOpen={onOpen} />;

export function PaymentDrawer({ payment, onClose, onSaved }: { payment: Payment; onClose: () => void; onSaved: () => void }) {
  const [asking, setAsking] = useState<'refund' | 'cancel' | null>(null);
  const { may } = useAccess();
  const toast = useToast();
  const done = (message: string) => {
    toast(message);
    onSaved();
  };

  if (asking) {
    return asking === 'refund' ? (
      <Confirm title={`Refund ${payment.amount}?`} text="Give the money back first. This only writes it down and tells the family. The membership or booking stays: cancel it separately if needed." action="Mark as refunded" danger onClose={onClose} onConfirm={async () => {
        await api('POST', `/payments/${payment.id}/refund`);
        done('Marked as refunded');
      }} />
    ) : (
      <Confirm title="Stop waiting for this payment?" text="Its payment link stops working." action="Cancel the payment" danger onClose={onClose} onConfirm={async () => {
        await api('POST', `/payments/${payment.id}/cancel`);
        done('Payment cancelled');
      }} />
    );
  }

  const canChange = may('payments', true);

  return (
    <FormDrawer title={payment.code} save={payment.is_open && canChange ? 'Mark as paid' : undefined} onClose={onClose} submit={async (values) => {
      await api('POST', `/payments/${payment.id}/paid`, values);
      done('Marked as paid');
    }}>
      <Facts className="in-drawer" items={[
        ['For', payment.description],
        ['Amount', payment.amount],
        ['Status', <Status text={payment.status_label} />],
        payment.player && ['Player', may('people') ? <Link to={`/players/${payment.player.id}`} onClick={onClose}>{payment.player.name}</Link> : payment.player.name],
        ['Paid by', payment.payer, payment.email && <Email address={payment.email} />],
        payment.method_label && ['Method', payment.method_label],
        payment.reference && ['Transaction ID', payment.reference],
        payment.paid_at && ['Paid on', date(payment.paid_at)],
        payment.refunded_at && ['Refunded on', date(payment.refunded_at)],
        payment.period_from && payment.period_to && ['Period', `${day(payment.period_from)} to ${day(payment.period_to)}`],
        [payment.is_open ? 'Payment page' : 'Receipt', <a href={payment.path} target="_blank" rel="noreferrer">Open in a new tab</a>],
      ]} />
      {payment.is_open && canChange && (
        <>
          <h3>We have the money</h3>
          <PaidFields full />
          <button type="button" className="link" onClick={() => setAsking('cancel')}><Ban size={16} aria-hidden="true" />We no longer wait for this payment</button>
        </>
      )}
      {payment.status === 'paid' && canChange && <button type="button" className="link" onClick={() => setAsking('refund')}><Undo2 size={16} aria-hidden="true" />Money was given back</button>}
    </FormDrawer>
  );
}

function PaidFields({ full }: { full?: boolean }) {
  return (
    <>
      <Select label="How was it paid?" name="method" placeholder="Choose" options={METHODS} />
      {full && <Input label="Reference" name="reference" placeholder="Bank reference or receipt number" maxLength={120} optional />}
      {full && <Input label="Paid on" name="paid_on" type="date" max={today()} defaultValue={today()} />}
    </>
  );
}

/** A trial or class that was paid at the club. */
export function BookingPaid({ booking, onClose, onSaved }: { booking: RosterBooking; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  return (
    <FormDrawer title={`${booking.price} from ${booking.player.name}`} save="Mark as paid" onClose={onClose} submit={async (values) => {
      await api('PUT', `/bookings/${booking.id}/paid`, { ...values, paid: true });
      toast('Marked as paid');
      onSaved();
    }}>
      <p className="lead">{booking.session.name}, {day(booking.session.date)}, {booking.session.times}. The family gets a receipt.</p>
      <PaidFields />
    </FormDrawer>
  );
}
