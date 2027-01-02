'use client';

import { useState } from 'react';
import { useAccess } from '@/admin/access';
import { api, useApi } from '@/admin/api';
import { Facts, Filter, Filters, PagedTable, PageHead, useListQuery } from '@/admin/list';
import { Email, FormDrawer, Loading, Problem, Select, Status, useToast } from '@/admin/ui';
import { billing, date, genders, money, phone } from '@/shared/format';
import { ORDER_STATUSES, type Order, type OrderDetail, type Paged } from '@/shared/types';

const STATUSES = Object.entries(ORDER_STATUSES);

export default function Orders() {
  const list = useListQuery();
  const { params, set, query } = list;
  const orders = useApi<Paged<Order>>(`/orders${query}`);
  const [open, setOpen] = useState<Order | null>(null);

  return (
    <>
      <PageHead title="Sold on the website" sub="Memberships from the form on the website" />
      <Filters list={list} search="Name, email, plan or number">
        <Filter label="Any status" value={params.get('status')} onChange={(status) => set({ status })} options={STATUSES} />
      </Filters>
      <PagedTable
        list={orders}
        onPage={(page) => set({ page })}
        empty={['No memberships found', params.size ? 'Try a different search or status.' : 'When someone chooses a membership on the website, it appears here.']}
        onOpen={setOpen}
        columns={[
          { head: 'Name', kind: 'main', cell: (order) => <span>{order.name}<small>{order.code}</small></span> },
          { head: 'Plan', cell: (order) => <>{order.plan_name}<small>{money(order.price_pence)}, {billing[order.billing_type].toLowerCase()}</small></> },
          { head: 'Contact', cell: (order) => <>{phone(order.phone)}<small><Email address={order.email} /></small></> },
          { head: 'Date', room: 'some', cell: (order) => date(order.created_at) },
          { head: 'Status', kind: 'status', cell: (order) => <Status text={ORDER_STATUSES[order.status]} /> },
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
  const yes = (value: boolean) => (value ? 'Yes' : 'No');

  return (
    <FormDrawer title={order.name} save={detail && 'Save changes'} readOnly={!may('orders', true)} onClose={onClose} submit={async (values) => {
      await api('PUT', `/orders/${order.id}`, values);
      toast('Changes saved');
      onSaved();
    }}>
      {error ? <Problem message={error} retry={reload} /> : !detail ? <Loading /> : (
        <>
          <Facts className="in-drawer" items={[
            ['Plan', `${detail.plan_name}, ${money(detail.price_pence)}`],
            ['Start', date(detail.starts_on)],
            ['Born', date(detail.date_of_birth)],
            ['Gender', genders[detail.gender]],
            detail.school_year && ['School year', detail.school_year],
            detail.guardian_name && ['Parent or guardian', detail.guardian_name],
            ['Email', <Email address={detail.email} link />],
            ['Phone', [detail.phone, detail.home_phone].filter((number) => !!number).map((number) => phone(number)).join(', ')],
            ['Emergency contact', `${detail.emergency_name}, ${phone(detail.emergency_phone)}`],
            ['Medical conditions', <span className="text">{detail.medical}</span>],
            ['Photos allowed', yes(detail.photo_consent)],
            ['News and offers', yes(detail.marketing_consent)],
            ['LTA registration', yes(detail.lta_registration)],
          ]} />
          <Select label="Payment" name="status" defaultValue={detail.status} options={STATUSES} hint="Set it to paid when you have the money by cash, card or bank transfer." />
        </>
      )}
    </FormDrawer>
  );
}
