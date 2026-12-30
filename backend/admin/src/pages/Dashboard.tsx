import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApi } from '../api';
import { PageHead } from '../components/list';
import { Avatar, Loading, Problem } from '../components/ui';
import { date } from '../format';
import type { AdminPlayer } from '../types';
import { ParentForm } from './ParentForm';
import { PlayerForm } from './PlayerForm';

type Data = {
  parents: { active: number; new_this_month: number };
  players: { active: number; new_this_month: number };
  coaches: { active: number; inactive: number };
  plans: { active: number; inactive: number };
  age_groups: { label: string; count: number }[];
  newest_players: AdminPlayer[];
};

export function Dashboard() {
  const { data, error, reload } = useApi<{ data: Data }>('/dashboard');
  const [adding, setAdding] = useState<'parent' | 'player' | null>(null);
  const navigate = useNavigate();

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const { parents, players, coaches, plans, age_groups, newest_players } = data.data;
  const largest = Math.max(1, ...age_groups.map((group) => group.count));

  const score = [
    { label: 'Parents', value: parents.active, note: `${parents.new_this_month} joined this month`, to: '/parents' },
    { label: 'Players', value: players.active, note: `${players.new_this_month} joined this month`, to: '/players' },
    { label: 'Coaches', value: coaches.active, note: coaches.inactive ? `${coaches.inactive} deactivated` : 'All active', to: '/coaches' },
    { label: 'Plans on sale', value: plans.active, note: plans.inactive ? `${plans.inactive} switched off` : 'All on sale', to: '/plans' },
  ];

  return (
    <>
      <PageHead title={new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}>
        <button className="button" onClick={() => setAdding('player')}>Add player</button>
        <button className="button primary" onClick={() => setAdding('parent')}>Add parent</button>
      </PageHead>

      <div className="score">
        {score.map((item) => (
          <Link key={item.label} to={item.to}>
            <span>{item.label}</span>
            <strong>{item.value}</strong>
            <small>{item.note}</small>
          </Link>
        ))}
      </div>

      <div className="split">
        <section className="panel">
          <h2>Newest players</h2>
          <table>
            <thead><tr><th>Player</th><th>Age</th><th className="wide">Parent</th><th className="wide">Location</th><th>Joined</th></tr></thead>
            <tbody>
              {newest_players.map((player) => (
                <tr key={player.id}>
                  <td><Link className="person" to={`/players/${player.id}`}><Avatar name={player.name} id={player.id} photo={player.photo_url} />{player.name}</Link></td>
                  <td>{player.age}</td>
                  <td className="wide">{player.parent.name}</td>
                  <td className="wide">{player.location?.name}</td>
                  <td>{date(player.joined_on)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {newest_players.length === 0 && <p className="note">Players appear here once a parent adds a child in the app.</p>}
        </section>

        <section className="panel">
          <h2>Players by age</h2>
          <dl className="bars">
            {age_groups.map((group) => (
              <div key={group.label}>
                <dt>{group.label}</dt>
                <dd><i style={{ width: `${(group.count / largest) * 100}%` }} /><b>{group.count}</b></dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      {adding === 'parent' && <ParentForm onClose={() => setAdding(null)} onSaved={(parent) => navigate(`/parents/${parent.id}`)} />}
      {adding === 'player' && <PlayerForm onClose={() => setAdding(null)} onSaved={(player) => navigate(`/players/${player.id}`)} />}
    </>
  );
}
