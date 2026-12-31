import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApi } from '../api';
import { Empty, Export, Filter, PageHead, Pager, SearchBox, useListQuery } from '../components/list';
import { Loading, Problem, Status } from '../components/ui';
import { day } from '../format';
import type { Membership, Paged, Plan } from '../types';
import { PlayerPicker } from './PlayerPicker';

export function Members() {
  const { params, set, query } = useListQuery();
  const { data, error, loading, reload } = useApi<Paged<Membership>>(`/memberships${query}`);
  const plans = useApi<{ data: Plan[] }>('/plans');
  const [adding, setAdding] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <PageHead title="Members" sub={data && `${data.meta.total} ${data.meta.total === 1 ? 'membership' : 'memberships'}`}>
        <Export list="members" query={query} />
        <button className="button primary" onClick={() => setAdding(true)}>Give a player a plan</button>
      </PageHead>
      <div className="filters">
        <SearchBox value={params.get('search') ?? ''} onChange={(search) => set({ search })} placeholder="Player, parent, email or Membership ID" />
        <Filter label="Any status" value={params.get('state')} onChange={(state) => set({ state })} options={[['active', 'Active'], ['due', 'Renewal due'], ['overdue', 'Payment overdue'], ['upcoming', 'Starts soon'], ['expired', 'Expired'], ['cancelled', 'Cancelled']]} />
        <Filter label="Any plan" value={params.get('plan_id')} onChange={(plan_id) => set({ plan_id })} options={(plans.data?.data ?? []).map((plan) => [String(plan.id), plan.name])} />
      </div>

      {error ? <Problem message={error} retry={reload} /> : !data ? <Loading /> : data.data.length === 0 ? (
        <Empty title="No memberships found" text={params.size ? 'Try a different search or filter.' : 'A membership starts when a plan is paid.'} />
      ) : (
        <section className={loading ? 'panel busy' : 'panel'}>
          <table className="cards">
            <thead><tr><th>Player</th><th>Plan</th><th>Paid until</th><th className="wide">Class</th><th>Status</th></tr></thead>
            <tbody>
              {data.data.map((membership) => (
                <tr key={membership.id}>
                  <td><Link to={`/players/${membership.player.id}`}>{membership.player.name}</Link><small>{membership.code}</small></td>
                  <td>{membership.plan}<small>{membership.price} {membership.period}</small></td>
                  <td>{day(membership.ends_on)}<small>{membership.cancelled ? `Cancelled, last day ${day(membership.last_day!)}` : membership.auto_renews ? 'Renews by itself' : ''}</small></td>
                  <td className="wide">{membership.classes.map((entry) => entry.name).join(', ') || 'None'}{membership.level_name && <small>{membership.level_name}</small>}</td>
                  <td><Status text={membership.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager meta={data.meta} onPage={(page) => set({ page: String(page) })} />
        </section>
      )}
      {adding && <PlayerPicker title="Give a player a plan" save="Continue" note="Choose the player. The plan and the payment come next." onClose={() => setAdding(false)} submit={async (player) => { navigate(`/players/${player.id}?plan=new`); }} />}
    </>
  );
}
