import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccess } from '../access';
import { api, useApi } from '../api';
import { Facts, Filter, Filters, PagedTable, PageHead, useListQuery } from '../components/list';
import { Email, FormDrawer, Input, Loading, Problem, Select, Status, useToast } from '../components/ui';
import { billing, date, day, genders, money, phone } from '../format';
import type { Order, OrderDetail, Paged } from '../types';
import { METHODS } from './Payments';

export function Orders() {
  const list = useListQuery();
  const { params, set, query } = list;
  const orders = useApi<Paged<Order>>(`/orders${query}`);
  const [open, setOpen] = useState<Order | null>(null);

  return (
    <>
      <PageHead title="Sold on the website" sub="Memberships from the form on our website and on others" />
      <Filters list={list} search="Name, email, plan or number">
        <Filter label="Any status" value={params.get('status')} onChange={(status) => set({ status })} options={[['active', 'Paid'], ['requested', 'Payment to arrange'], ['pending', 'Not paid'], ['payment_failed', 'Payment failed'], ['cancelled', 'Cancelled']]} />
      </Filters>
      <PagedTable
        list={orders}
        onPage={(page) => set({ page })}
        empty={['No memberships found', params.size ? 'Try a different search or status.' : 'When someone buys a membership on the website, it appears here.']}
        onOpen={setOpen}
        columns={[
          { head: 'Name', kind: 'main', cell: (order) => <span>{order.name}<small>{order.code}</small></span> },
          { head: 'Plan', cell: (order) => <>{order.plan_name}<small>{money(order.price_pence)}, {billing[order.billing_type].toLowerCase()}</small></> },
          { head: 'Contact', cell: (order) => <>{phone(order.phone)}<small><Email address={order.email} /></small></> },
          { head: 'Date', room: 'some', cell: (order) => date(order.created_at) },
          { head: 'Status', kind: 'status', cell: (order) => <Status text={order.status_label} /> },
        ]}
      />
      {open && <OrderDrawer order={open} onClose={() => setOpen(null)} onSaved={orders.reload} />}
    </>
  );
}

function OrderDrawer({ order, onClose, onSaved }: { order: Order; onClose: () => void; onSaved: () => void }) {
  const { data, error, reload } = useApi<{ data: OrderDetail }>(`/orders/${order.id}`);
  const { may } = useAccess();
  const toast = useToast();
  const detail = data?.data;
  const isDone = order.status === 'active' || order.status === 'cancelled';
  const canChange = may('orders', true);
  const [status, setStatus] = useState('');
  const yes = (value: boolean) => (value ? 'Yes' : 'No');

  return (
    <FormDrawer title={order.name} save={isDone || !canChange ? undefined : 'Save changes'} onClose={onClose} submit={async (values) => {
      await api('PUT', `/orders/${order.id}`, values);
      toast('Changes saved');
      onSaved();
    }}>
      {error ? <Problem message={error} retry={reload} /> : !detail ? <Loading /> : (
        <>
          <Facts className="in-drawer" items={[
            ['Plan', `${order.plan_name}, ${money(order.price_pence)}`],
            order.starts_on && ['Start', day(order.starts_on)],
            order.source && ['From', order.source],
            order.player_id && may('people') && ['Player', <Link to={`/players/${order.player_id}`}>Open the player</Link>],
            ['Born', date(detail.date_of_birth)],
            ['Gender', genders[detail.gender]],
            detail.school_year && ['School year', detail.school_year],
            detail.guardian_name && ['Parent or guardian', detail.guardian_name],
            ['Email', <Email address={detail.email} link />],
            ['Phone', [detail.phone, detail.home_phone].filter(Boolean).map((number) => phone(number)).join(', ')],
            ['Emergency contact', `${detail.emergency_name}, ${phone(detail.emergency_phone)}`],
            ['Medical conditions', <span className="text">{detail.medical}</span>],
            ['Photos allowed', yes(detail.photo_consent)],
            ['News and offers', yes(detail.marketing_consent)],
            ['LTA registration', yes(detail.lta_registration)],
          ]} />
          {isDone ? <p className="lead">{order.status === 'active' ? 'This membership is paid. Change, renew or cancel it on the page of the player.' : 'This order is cancelled.'}</p> : canChange && (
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
