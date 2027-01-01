import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAccess } from '../access';
import { useApi } from '../api';
import { useChoices } from '../choices';
import { count, Filter, Filters, PagedTable, PageHead, useListQuery } from '../components/list';
import { Avatar, Status } from '../components/ui';
import type { AdminPlayer, Paged } from '../types';
import { PlayerForm } from './PlayerForm';

const AGES: [string, string][] = [['0-6', 'Under 7'], ['7-9', '7 to 9'], ['10-12', '10 to 12'], ['13-17', '13 to 17'], ['18-120', '18 and over']];

export function Players() {
  const list = useListQuery();
  const { params, set, query } = list;
  const players = useApi<Paged<AdminPlayer>>(`/players${query}`);
  const { locations } = useChoices();
  const [adding, setAdding] = useState(false);
  const { may } = useAccess();
  const navigate = useNavigate();
  const ages = params.get('age_min') ? `${params.get('age_min')}-${params.get('age_max')}` : null;
  const total = players.data?.meta.total;

  return (
    <>
      <PageHead title="Players" sub={total !== undefined && count(total, 'player')}>
        {may('people', true) && <button className="button primary" onClick={() => setAdding(true)}><Plus size={18} aria-hidden="true" />Add player</button>}
      </PageHead>
      <Filters list={list} search="Name, parent or Player ID">
        <Filter label="Any location" value={params.get('location_id')} onChange={(location_id) => set({ location_id })} options={locations} />
        <Filter label="Any age" value={ages} options={AGES} onChange={(value) => set({ age_min: value?.split('-')[0] ?? null, age_max: value?.split('-')[1] ?? null })} />
        <Filter label="Any status" value={params.get('status')} onChange={(status) => set({ status })} options={[['active', 'Active'], ['inactive', 'Deactivated']]} />
        <Filter label="Any step" value={params.get('stage')} onChange={(stage) => set({ stage })} options={[['registered', 'Player Registered'], ['provisional', 'Provisional Member'], ['offered', 'Membership Offered'], ['closed', 'Journey Closed'], ['member', 'Active Member'], ['lapsed', 'Membership Expired']]} />
      </Filters>
      <PagedTable
        list={players}
        onPage={(page) => set({ page })}
        empty={['No players found', params.size ? 'Try a different search or filter.' : 'Players appear here when a parent adds a child in the app, or you can add one.']}
        to={(player) => `/players/${player.id}`}
        columns={[
          { head: 'Player', kind: 'main', cell: (player) => <><Avatar name={player.name} id={player.id} photo={player.photo_url} /><span>{player.name}<small>{player.code}</small></span></> },
          { head: 'Age', cell: (player) => player.age },
          { head: 'Parent', cell: (player) => <Link className="quiet" to={`/parents/${player.parent.id}`}>{player.parent.name}</Link> },
          { head: 'Location', room: 'some', cell: (player) => <>{player.location?.name}<small>{player.sport?.name}</small></> },
          { head: 'Status', kind: 'status', cell: (player) => <Status text={player.status} /> },
        ]}
      />
      {adding && <PlayerForm onClose={() => setAdding(false)} onSaved={(player) => navigate(`/players/${player.id}`)} />}
    </>
  );
}
