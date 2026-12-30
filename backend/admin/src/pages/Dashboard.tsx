import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApi } from '../api';
import { PageHead } from '../components/list';
import { Avatar, Loading, Problem, Status } from '../components/ui';
import { date } from '../format';
import type { AdminPlayer, Session } from '../types';
import { ParentForm } from './ParentForm';
import { PlayerForm } from './PlayerForm';
import { Seats } from './Programmes';

type Data = {
  parents: { active: number; new_this_month: number };
  players: { active: number; new_this_month: number };
  coaches: { active: number; inactive: number };
  plans: { active: number; inactive: number };
  today: Session[];
  bookings: { next_week: number; trials_booked: number; to_mark: number; to_assess: number; to_pay: number };
  stages: { stage: string; label: string; count: number }[];
  age_groups: { label: string; count: number }[];
  newest_players: AdminPlayer[];
};

export function Dashboard() {
  const { data, error, reload } = useApi<{ data: Data }>('/dashboard');
  const [adding, setAdding] = useState<'parent' | 'player' | null>(null);
  const navigate = useNavigate();

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const { parents, players, coaches, age_groups, newest_players, bookings, stages, today } = data.data;
  const largest = Math.max(1, ...age_groups.map((group) => group.count));

  const score = [
    { label: 'Parents', value: parents.active, note: `${parents.new_this_month} joined this month`, to: '/parents' },
    { label: 'Players', value: players.active, note: `${players.new_this_month} joined this month`, to: '/players' },
    { label: 'Bookings', value: bookings.next_week, note: `In the next 7 days, ${bookings.trials_booked} ${bookings.trials_booked === 1 ? 'trial' : 'trials'} booked`, to: '/bookings?when=coming&status=booked' },
    { label: 'Coaches', value: coaches.active, note: coaches.inactive ? `${coaches.inactive} deactivated` : 'All active', to: '/coaches' },
  ];
  const todo = [
    { count: bookings.to_assess, text: bookings.to_assess === 1 ? 'trial waits for a result' : 'trials wait for a result', to: '/bookings?status=to_assess' },
    { count: bookings.to_mark, text: bookings.to_mark === 1 ? 'session has no attendance yet' : 'sessions have no attendance yet', to: '/bookings?when=past&status=booked' },
    { count: bookings.to_pay, text: bookings.to_pay === 1 ? 'booking to be paid at the club' : 'bookings to be paid at the club', to: '/bookings?status=to_pay' },
  ].filter((item) => item.count > 0);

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
          <div className="panel-head"><h2>Today on court</h2><Link to="/calendar">Calendar</Link></div>
          {today.length === 0 ? <p className="note">There are no sessions today.</p> : (
            <ul className="rows">
              {today.map((session) => (
                <li key={session.id}>
                  <span><Link className="quiet" to={`/sessions/${session.id}`}>{session.name}</Link><small>{session.times}, {session.location.name}{session.coach && `, ${session.coach}`}</small></span>
                  {session.cancelled ? <Status text="Cancelled" /> : <Seats taken={session.seats_taken} capacity={session.capacity} />}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="panel">
          <h2>To do</h2>
          {todo.length === 0 ? <p className="note">Everything is done.</p> : (
            <ul className="rows todo">
              {todo.map((item) => <li key={item.to}><Link to={item.to}><b>{item.count}</b>{item.text}</Link></li>)}
            </ul>
          )}
        </section>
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

        <div className="stack">
        <section className="panel">
          <h2>From trial to member</h2>
          <ul className="rows">
            {stages.map((stage) => <li key={stage.stage}><Link className="quiet" to={`/players?stage=${stage.stage}&status=active`}>{stage.label}</Link><b>{stage.count}</b></li>)}
          </ul>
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
      </div>

      {adding === 'parent' && <ParentForm onClose={() => setAdding(null)} onSaved={(parent) => navigate(`/parents/${parent.id}`)} />}
      {adding === 'player' && <PlayerForm onClose={() => setAdding(null)} onSaved={(player) => navigate(`/players/${player.id}`)} />}
    </>
  );
}
