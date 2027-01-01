import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAccess } from '../access';
import { useApi } from '../api';
import { useChoices } from '../choices';
import { count, Export, Filter, Filters, PagedTable, PageHead, useListQuery } from '../components/list';
import { Avatar, Status } from '../components/ui';
import { day } from '../format';
import type { Membership, Paged } from '../types';
import { PlayerPicker } from './PlayerPicker';

export function Members() {
  const list = useListQuery();
  const { params, set, query } = list;
  const members = useApi<Paged<Membership>>(`/memberships${query}`);
  const { plans } = useChoices();
  const [adding, setAdding] = useState(false);
  const { may } = useAccess();
  const navigate = useNavigate();
  const total = members.data?.meta.total;

  return (
    <>
      <PageHead title="Members" sub={total !== undefined && count(total, 'membership')}>
        <Export list="members" query={query} />
        {may('members', true) && may('people') && <button className="button primary" onClick={() => setAdding(true)}><Plus size={18} aria-hidden="true" />Give a plan</button>}
      </PageHead>
      <Filters list={list} search="Player, parent, email or ID">
        <Filter label="Any status" value={params.get('state')} onChange={(state) => set({ state })} options={[['active', 'Active'], ['due', 'Renewal due'], ['overdue', 'Payment overdue'], ['upcoming', 'Starts soon'], ['expired', 'Expired'], ['cancelled', 'Cancelled']]} />
        <Filter label="Any plan" value={params.get('plan_id')} onChange={(plan_id) => set({ plan_id })} options={plans} />
      </Filters>
      <PagedTable
        list={members}
        onPage={(page) => set({ page })}
        empty={['No memberships found', params.size ? 'Try a different search or filter.' : 'A membership starts when a plan is paid.']}
        to={may('people') && ((membership) => `/players/${membership.player.id}`)}
        columns={[
          { head: 'Player', kind: 'main', cell: (membership) => <><Avatar name={membership.player.name} id={membership.player.id} /><span>{membership.player.name}<small>{membership.code}</small></span></> },
          { head: 'Plan', cell: (membership) => <>{membership.plan}<small>{membership.price} {membership.period}</small></> },
          { head: 'Paid until', cell: (membership) => <>{day(membership.ends_on)}<small>{membership.cancelled ? `Cancelled, last day ${day(membership.last_day!)}` : membership.auto_renews ? 'Renews by itself' : ''}</small></> },
          { head: 'Class', room: 'some', cell: (membership) => <>{membership.classes.map((entry) => entry.name).join(', ') || 'None'}{membership.level_name && <small>{membership.level_name}</small>}</> },
          { head: 'Status', kind: 'status', cell: (membership) => <Status text={membership.status} /> },
        ]}
      />
      {adding && <PlayerPicker title="Give a player a plan" save="Continue" note="Choose the player. The plan and the payment come next." onClose={() => setAdding(false)} submit={async (player) => { navigate(`/players/${player.id}?plan=new`); }} />}
    </>
  );
}
