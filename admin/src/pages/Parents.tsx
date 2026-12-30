import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApi } from '../api';
import { Empty, Filter, PageHead, Pager, SearchBox, useListQuery } from '../components/list';
import { Loading, Problem, Status } from '../components/ui';
import { date, phone } from '../format';
import type { Paged, Parent } from '../types';
import { ParentForm } from './ParentForm';

export function Parents() {
  const { params, set, query } = useListQuery();
  const { data, error, loading, reload } = useApi<Paged<Parent>>(`/parents${query}`);
  const [adding, setAdding] = useState(false);
  const navigate = useNavigate();

  return (
    <>
      <PageHead title="Parents" sub={data && `${data.meta.total} ${data.meta.total === 1 ? 'account' : 'accounts'}`}>
        <button className="button primary" onClick={() => setAdding(true)}>Add parent</button>
      </PageHead>
      <div className="filters">
        <SearchBox value={params.get('search') ?? ''} onChange={(search) => set({ search })} placeholder="Name, child, email, mobile or Parent ID" />
        <Filter label="Any status" value={params.get('status')} onChange={(status) => set({ status })} options={[['active', 'Active'], ['unverified', 'Not verified'], ['inactive', 'Deactivated']]} />
      </div>

      {error ? <Problem message={error} retry={reload} /> : !data ? <Loading /> : data.data.length === 0 ? (
        <Empty title="No parents found" text={params.size ? 'Try a different search or status.' : 'Parents appear here when they register in the app, or you can add one.'} />
      ) : (
        <section className={loading ? 'panel busy' : 'panel'}>
          <table>
            <thead><tr><th>Parent</th><th className="wide">Contact</th><th>Children</th><th className="wide">Joined</th><th>Status</th></tr></thead>
            <tbody>
              {data.data.map((parent) => (
                <tr key={parent.id}>
                  <td><Link to={`/parents/${parent.id}`}>{parent.name}</Link><small>{parent.code}</small></td>
                  <td className="wide">{parent.email}<small>{phone(parent.mobile)}</small></td>
                  <td>{parent.players_count}</td>
                  <td className="wide">{date(parent.joined_on)}</td>
                  <td><Status text={parent.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager meta={data.meta} onPage={(page) => set({ page: String(page) })} />
        </section>
      )}
      {adding && <ParentForm onClose={() => setAdding(false)} onSaved={(parent) => navigate(`/parents/${parent.id}`)} />}
    </>
  );
}
