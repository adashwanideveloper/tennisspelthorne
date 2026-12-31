import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, useApi } from '../api';
import { Empty, Filter, PageHead, Pager, SearchBox, useListQuery } from '../components/list';
import { FormDrawer, Input, Loading, Problem, Select, Status, useToast } from '../components/ui';
import { billing, date, day, genders, money, phone } from '../format';
import type { Order, OrderDetail, Paged } from '../types';
import { METHODS } from './Payments';

export function Orders() {
  const { params, set, query } = useListQuery();
  const { data, error, loading, reload } = useApi<Paged<Order>>(`/orders${query}`);
  const [open, setOpen] = useState<Order | null>(null);

  return (
    <>
      <PageHead title="Sold on the website" sub="Memberships from the form on our website and on others" />
      <div className="filters">
        <SearchBox value={params.get('search') ?? ''} onChange={(search) => set({ search })} placeholder="Name, email, plan or order number" />
        <Filter label="Any status" value={params.get('status')} onChange={(status) => set({ status })} options={[['active', 'Paid'], ['requested', 'Payment to arrange'], ['pending', 'Not paid'], ['payment_failed', 'Payment failed'], ['cancelled', 'Cancelled']]} />
      </div>

      {error ? <Problem message={error} retry={reload} /> : !data ? <Loading /> : data.data.length === 0 ? (
        <Empty title="No memberships found" text={params.size ? 'Try a different search or status.' : 'When someone buys a membership on the website, it appears here.'} />
      ) : (
        <section className={loading ? 'panel busy' : 'panel'}>
          <table>
            <thead><tr><th>Name</th><th>Plan</th><th className="wide">Contact</th><th className="wide">Date</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {data.data.map((order) => (
                <tr key={order.id}>
                  <td><strong>{order.name}</strong><small>{order.code}</small></td>
                  <td>{order.plan_name}<small>{money(order.price_pence)}, {billing[order.billing_type].toLowerCase()}</small></td>
                  <td className="wide">{phone(order.phone)}<small>{order.email}</small></td>
                  <td className="wide">{date(order.created_at)}</td>
                  <td><Status text={order.status_label} /></td>
                  <td className="row-actions"><button className="button small" onClick={() => setOpen(order)} aria-label={`Open the membership of ${order.name}`}>Open</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager meta={data.meta} onPage={(page) => set({ page: String(page) })} />
        </section>
      )}

      {open && <OrderDrawer order={open} onClose={() => setOpen(null)} onSaved={reload} />}
    </>
  );
}

function OrderDrawer({ order, onClose, onSaved }: { order: Order; onClose: () => void; onSaved: () => void }) {
  const { data, error, reload } = useApi<{ data: OrderDetail }>(`/orders/${order.id}`);
  const toast = useToast();
  const detail = data?.data;
  const isDone = order.status === 'active' || order.status === 'cancelled';
  const [status, setStatus] = useState('');
  const yes = (value: boolean) => (value ? 'Yes' : 'No');

  return (
    <FormDrawer title={order.name} save={isDone ? 'Close' : 'Save changes'} onClose={onClose} submit={async (values) => {
      if (isDone) return;
      await api('PUT', `/orders/${order.id}`, values);
      toast('Changes saved');
      onSaved();
    }}>
      {error ? <Problem message={error} retry={reload} /> : !detail ? <Loading /> : (
        <>
          <dl className="facts in-drawer">
            <div><dt>Plan</dt><dd>{order.plan_name}, {money(order.price_pence)}</dd></div>
            {order.starts_on && <div><dt>Start</dt><dd>{day(order.starts_on)}</dd></div>}
            {order.source && <div><dt>From</dt><dd>{order.source}</dd></div>}
            {order.player_id && <div><dt>Player</dt><dd><Link to={`/players/${order.player_id}`}>Open the player</Link></dd></div>}
            <div><dt>Born</dt><dd>{date(detail.date_of_birth)}</dd></div>
            <div><dt>Gender</dt><dd>{genders[detail.gender]}</dd></div>
            {detail.school_year && <div><dt>School year</dt><dd>{detail.school_year}</dd></div>}
            {detail.guardian_name && <div><dt>Parent or guardian</dt><dd>{detail.guardian_name}</dd></div>}
            <div><dt>Email</dt><dd><a href={`mailto:${detail.email}`}>{detail.email}</a></dd></div>
            <div><dt>Phone</dt><dd>{[detail.phone, detail.home_phone].filter(Boolean).map((number) => phone(number)).join(', ')}</dd></div>
            <div><dt>Emergency contact</dt><dd>{detail.emergency_name}, {phone(detail.emergency_phone)}</dd></div>
            <div><dt>Medical conditions</dt><dd className="text">{detail.medical}</dd></div>
            <div><dt>Photos allowed</dt><dd>{yes(detail.photo_consent)}</dd></div>
            <div><dt>News and offers</dt><dd>{yes(detail.marketing_consent)}</dd></div>
            <div><dt>LTA registration</dt><dd>{yes(detail.lta_registration)}</dd></div>
          </dl>
          {isDone ? <p className="note plain">{order.status === 'active' ? 'This membership is paid. Change, renew or cancel it on the page of the player.' : 'This order is cancelled.'}</p> : (
            <>
              <Select label="What happened?" name="status" value={status} onChange={(event) => setStatus(event.target.value)} placeholder="Choose" options={[['active', 'We have the money'], ['cancelled', 'The person no longer wants it']]} />
              {status === 'active' && (
                <>
                  <Select label="How was it paid?" name="method" placeholder="Choose" options={METHODS} hint="The membership starts, and the family gets an account and a confirmation." />
                  <Input label="Reference" name="reference" placeholder="Bank reference or receipt number" maxLength={120} optional />
                </>
              )}
            </>
          )}
        </>
      )}
    </FormDrawer>
  );
}
