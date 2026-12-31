import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, useApi } from '../api';
import { Empty, Export, Filter, PageHead, Pager, SearchBox, useListQuery } from '../components/list';
import { Confirm, FormDrawer, Input, Loading, Problem, Select, Status, useToast } from '../components/ui';
import { date, day, money, today } from '../format';
import type { Paged, Payment, RosterBooking } from '../types';

/** How the club takes money itself. */
export const METHODS: [string, string][] = [['cash', 'Cash'], ['bank_transfer', 'Bank transfer'], ['card_at_club', 'Card at the club'], ['other', 'Other']];

export function Payments() {
  const { params, set, query } = useListQuery();
  const { data, error, loading, reload } = useApi<Paged<Payment> & { paid_pence: number }>(`/payments${query}`);
  const [open, setOpen] = useState<Payment | null>(null);

  return (
    <>
      <PageHead title="Payments" sub={data && `${data.meta.total} ${data.meta.total === 1 ? 'payment' : 'payments'}, ${money(data.paid_pence)} received`}>
        <Export list="payments" query={query} />
      </PageHead>
      <div className="filters">
        <SearchBox value={params.get('search') ?? ''} onChange={(search) => set({ search })} placeholder="Name, payment ID or transaction ID" />
        <Filter label="Any status" value={params.get('status')} onChange={(status) => set({ status })} options={[['paid', 'Paid'], ['pending', 'Waiting for payment'], ['failed', 'Payment failed'], ['refunded', 'Refunded'], ['cancelled', 'Cancelled']]} />
        <Filter label="Any method" value={params.get('method')} onChange={(method) => set({ method })} options={[['online', 'Card, online'], ...METHODS]} />
        <div className="period">
        <label className="from-to">From <input type="date" value={params.get('from') ?? ''} max={params.get('to') ?? undefined} onChange={(event) => set({ from: event.target.value || null })} /></label>
        <label className="from-to">to <input type="date" value={params.get('to') ?? ''} min={params.get('from') ?? undefined} onChange={(event) => set({ to: event.target.value || null })} /></label>
        </div>
      </div>

      {error ? <Problem message={error} retry={reload} /> : !data ? <Loading /> : data.data.length === 0 ? (
        <Empty title="No payments found" text={params.size ? 'Try a different search or filter.' : 'Payments for plans and sessions appear here.'} />
      ) : (
        <section className={loading ? 'panel busy' : 'panel'}>
          <PaymentTable payments={data.data} onOpen={setOpen} />
          <Pager meta={data.meta} onPage={(page) => set({ page: String(page) })} />
        </section>
      )}
      {open && <PaymentDrawer payment={open} onClose={() => setOpen(null)} onSaved={reload} />}
    </>
  );
}

export function PaymentTable({ payments, onOpen }: { payments: Payment[]; onOpen: (payment: Payment) => void }) {
  return (
    <table className="cards">
      <thead><tr><th>For</th><th>Amount</th><th className="wide">Paid by</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead>
      <tbody>
        {payments.map((payment) => (
          <tr key={payment.id}>
            <td><strong>{payment.description}</strong><small>{payment.code}, {date(payment.paid_at ?? payment.created_at)}</small></td>
            <td>{payment.amount}<small>{payment.method_label}</small></td>
            <td className="wide">{payment.payer}<small>{payment.email}</small></td>
            <td><Status text={payment.status_label} /></td>
            <td className="row-actions"><button className="button small" onClick={() => onOpen(payment)} aria-label={`Open ${payment.code}`}>Open</button></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function PaymentDrawer({ payment, onClose, onSaved }: { payment: Payment; onClose: () => void; onSaved: () => void }) {
  const [asking, setAsking] = useState<'refund' | 'cancel' | null>(null);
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

  return (
    <FormDrawer title={payment.code} save={payment.is_open ? 'Mark as paid' : 'Close'} onClose={onClose} submit={async (values) => {
      if (!payment.is_open) return;
      await api('POST', `/payments/${payment.id}/paid`, values);
      done('Marked as paid');
    }}>
      <dl className="facts in-drawer">
        <div><dt>For</dt><dd>{payment.description}</dd></div>
        <div><dt>Amount</dt><dd>{payment.amount}</dd></div>
        <div><dt>Status</dt><dd><Status text={payment.status_label} /></dd></div>
        {payment.player && <div><dt>Player</dt><dd><Link to={`/players/${payment.player.id}`} onClick={onClose}>{payment.player.name}</Link></dd></div>}
        <div><dt>Paid by</dt><dd>{payment.payer}{payment.email && <small>{payment.email}</small>}</dd></div>
        {payment.method_label && <div><dt>Method</dt><dd>{payment.method_label}</dd></div>}
        {payment.reference && <div><dt>Transaction ID</dt><dd>{payment.reference}</dd></div>}
        {payment.paid_at && <div><dt>Paid on</dt><dd>{date(payment.paid_at)}</dd></div>}
        {payment.refunded_at && <div><dt>Refunded on</dt><dd>{date(payment.refunded_at)}</dd></div>}
        {payment.period_from && payment.period_to && <div><dt>Period</dt><dd>{day(payment.period_from)} to {day(payment.period_to)}</dd></div>}
        <div><dt>{payment.is_open ? 'Payment page' : 'Receipt'}</dt><dd><a href={payment.path} target="_blank" rel="noreferrer">Open in a new tab</a></dd></div>
      </dl>
      {payment.is_open && (
        <>
          <h3>We have the money</h3>
          <PaidFields full />
          <button type="button" className="link" onClick={() => setAsking('cancel')}>We no longer wait for this payment</button>
        </>
      )}
      {payment.status === 'paid' && <button type="button" className="link" onClick={() => setAsking('refund')}>Money was given back</button>}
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
      <p className="note plain">{booking.session.name}, {day(booking.session.date)}, {booking.session.times}. The family gets a receipt.</p>
      <PaidFields />
    </FormDrawer>
  );
}
