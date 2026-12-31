import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApi } from '../api';
import { Empty, Filter, PageHead, Pager, SearchBox, useListQuery } from '../components/list';
import { Avatar, Loading, Problem, Status } from '../components/ui';
import type { AdminPlayer, ListItem, Paged } from '../types';
import { PlayerForm } from './PlayerForm';

const AGES: [string, string][] = [['0-6', 'Under 7'], ['7-9', '7 to 9'], ['10-12', '10 to 12'], ['13-17', '13 to 17'], ['18-120', '18 and over']];

export function Players() {
  const { params, set, query } = useListQuery();
  const { data, error, loading, reload } = useApi<Paged<AdminPlayer>>(`/players${query}`);
  const locations = useApi<{ data: ListItem[] }>('/locations');
  const [adding, setAdding] = useState(false);
  const navigate = useNavigate();
  const ages = params.get('age_min') ? `${params.get('age_min')}-${params.get('age_max')}` : null;

  return (
    <>
      <PageHead title="Players" sub={data && `${data.meta.total} ${data.meta.total === 1 ? 'player' : 'players'}`}>
        <button className="button primary" onClick={() => setAdding(true)}>Add player</button>
      </PageHead>
      <div className="filters">
        <SearchBox value={params.get('search') ?? ''} onChange={(search) => set({ search })} placeholder="Name, parent or Player ID" />
        <Filter label="Any location" value={params.get('location_id')} onChange={(location_id) => set({ location_id })} options={(locations.data?.data ?? []).map((item) => [String(item.id), item.name])} />
        <Filter label="Any age" value={ages} options={AGES} onChange={(value) => set({ age_min: value?.split('-')[0] ?? null, age_max: value?.split('-')[1] ?? null })} />
        <Filter label="Any status" value={params.get('status')} onChange={(status) => set({ status })} options={[['active', 'Active'], ['inactive', 'Deactivated']]} />
        <Filter label="Any step" value={params.get('stage')} onChange={(stage) => set({ stage })} options={[['registered', 'Player Registered'], ['provisional', 'Provisional Member'], ['offered', 'Membership Offered'], ['closed', 'Journey Closed'], ['member', 'Active Member'], ['lapsed', 'Membership Expired']]} />
      </div>

      {error ? <Problem message={error} retry={reload} /> : !data ? <Loading /> : data.data.length === 0 ? (
        <Empty title="No players found" text={params.size ? 'Try a different search or filter.' : 'Players appear here when a parent adds a child in the app, or you can add one.'} />
      ) : (
        <section className={loading ? 'panel busy' : 'panel'}>
          <table>
            <thead><tr><th>Player</th><th>Age</th><th className="wide">Parent</th><th className="wide">Location</th><th>Status</th></tr></thead>
            <tbody>
              {data.data.map((player) => (
                <tr key={player.id}>
                  <td><Link className="person" to={`/players/${player.id}`}><Avatar name={player.name} id={player.id} photo={player.photo_url} /><span>{player.name}<small>{player.code}</small></span></Link></td>
                  <td>{player.age}</td>
                  <td className="wide"><Link className="quiet" to={`/parents/${player.parent.id}`}>{player.parent.name}</Link></td>
                  <td className="wide">{player.location?.name}<small>{player.sport?.name}</small></td>
                  <td><Status text={player.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager meta={data.meta} onPage={(page) => set({ page: String(page) })} />
        </section>
      )}
      {adding && <PlayerForm onClose={() => setAdding(false)} onSaved={(player) => navigate(`/players/${player.id}`)} />}
    </>
  );
}
