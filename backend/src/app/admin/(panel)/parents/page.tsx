'use client';

import { Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ParentForm } from '@/admin/ParentForm';
import { useAccess } from '@/admin/access';
import { useApi } from '@/admin/api';
import { count, Filter, Filters, PagedTable, PageHead, useListQuery } from '@/admin/list';
import { Avatar, Email, Status } from '@/admin/ui';
import { date, phone } from '@/shared/format';
import type { Paged, Parent } from '@/shared/types';

export default function Parents() {
  const list = useListQuery();
  const { params, set, query } = list;
  const parents = useApi<Paged<Parent>>(`/parents${query}`);
  const [adding, setAdding] = useState(false);
  const { may } = useAccess();
  const router = useRouter();
  const total = parents.data?.meta.total;

  return (
    <>
      <PageHead title="Parents" sub={total !== undefined && count(total, 'account')}>
        {may('people', true) && <button className="button primary" onClick={() => setAdding(true)}><Plus size={18} aria-hidden="true" />Add parent</button>}
      </PageHead>
      <Filters list={list} search="Name, child, email or mobile">
        <Filter label="Any status" value={params.get('status')} onChange={(status) => set({ status })} options={[['active', 'Active'], ['unverified', 'Not verified'], ['inactive', 'Deactivated']]} />
      </Filters>
      <PagedTable
        list={parents}
        onPage={(page) => set({ page })}
        empty={['No parents found', params.size ? 'Try a different search or status.' : 'Parents appear here when they register in the app, or you can add one.']}
        href={(parent) => `/admin/parents/${parent.id}`}
        columns={[
          { head: 'Parent', kind: 'main', cell: (parent) => <><Avatar name={parent.name} id={parent.id} /><span>{parent.name}<small>{parent.code}</small></span></> },
          { head: 'Contact', cell: (parent) => <><Email address={parent.email} /><small>{phone(parent.mobile)}</small></> },
          { head: 'Children', cell: (parent) => parent.players_count },
          { head: 'Joined', room: 'some', cell: (parent) => date(parent.joined_on) },
          { head: 'Status', kind: 'status', cell: (parent) => <Status text={parent.status} /> },
        ]}
      />
      {adding && <ParentForm onClose={() => setAdding(false)} onSaved={(parent) => router.push(`/admin/parents/${parent.id}`)} />}
    </>
  );
}
