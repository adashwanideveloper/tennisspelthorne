import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAccess } from '../access';
import { useApi } from '../api';
import { count, Filter, Filters, PagedTable, PageHead, useListQuery } from '../components/list';
import { Avatar, Email, Status } from '../components/ui';
import { date, phone } from '../format';
import type { Paged, Parent } from '../types';
import { ParentForm } from './ParentForm';

export function Parents() {
  const list = useListQuery();
  const { params, set, query } = list;
  const parents = useApi<Paged<Parent>>(`/parents${query}`);
  const [adding, setAdding] = useState(false);
  const { may } = useAccess();
  const navigate = useNavigate();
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
        to={(parent) => `/parents/${parent.id}`}
        columns={[
          { head: 'Parent', kind: 'main', cell: (parent) => <><Avatar name={parent.name} id={parent.id} /><span>{parent.name}<small>{parent.code}</small></span></> },
          { head: 'Contact', cell: (parent) => <><Email address={parent.email} /><small>{phone(parent.mobile)}</small></> },
          { head: 'Children', cell: (parent) => parent.players_count },
          { head: 'Joined', room: 'some', cell: (parent) => date(parent.joined_on) },
          { head: 'Status', kind: 'status', cell: (parent) => <Status text={parent.status} /> },
        ]}
      />
      {adding && <ParentForm onClose={() => setAdding(false)} onSaved={(parent) => navigate(`/parents/${parent.id}`)} />}
    </>
  );
}
