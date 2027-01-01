import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAccess } from '../access';
import { useApi } from '../api';
import { count, join, PageHead, Stats } from '../components/list';
import { Avatar, Loading, Problem, Status } from '../components/ui';
import { date, money } from '../format';
import { MENU } from '../menu';
import type { AdminPlayer, MembershipState, Session } from '../types';
import { Bars } from './Reports';
import { Seats } from './Programmes';

/** Every part needs its own permission: null means that the role of this user does not include it. */
type Data = {
  people: {
    parents: { active: number; new_this_month: number };
    players: { active: number; new_this_month: number };
    stages: { stage: string; label: string; count: number }[];
    age_groups: { label: string; count: number }[];
    newest: AdminPlayer[];
  } | null;
  today: Session[] | null;
  bookings: { next_week: number; trials_booked: number; to_mark: number; to_assess: number; to_pay: number } | null;
  memberships: Record<MembershipState, number> | null;
  payments: { received_this_month_pence: number; failed: number } | null;
  new_requests: number | null;
  orders_to_arrange: number | null;
};

export function Dashboard() {
  const { data, error, reload } = useApi<{ data: Data }>('/dashboard');
  const { me, may } = useAccess();

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const { people, today, bookings, memberships, payments, new_requests, orders_to_arrange } = data.data;

  const numbers = [
    people && { label: 'Parents', value: people.parents.active, note: `${people.parents.new_this_month} joined this month`, to: '/parents' },
    memberships && { label: 'Members', value: memberships.active + memberships.due + memberships.overdue + memberships.upcoming, note: people ? `Of ${people.players.active} players` : 'With a running membership', to: '/members' },
    bookings && { label: 'Bookings in 7 days', value: bookings.next_week, note: `${count(bookings.trials_booked, 'trial')} booked`, to: '/bookings?when=coming&status=booked' },
    payments && { label: 'Received this month', value: money(payments.received_this_month_pence), note: payments.failed ? `${count(payments.failed, 'payment')} failed` : 'No failed payments', to: '/payments?status=paid' },
  ].filter((item) => !!item);

  const waiting = [
    { number: new_requests, text: ['new request for a free session', 'new requests for a free session'], to: '/free-sessions?status=new' },
    { number: orders_to_arrange, text: ['membership from the website to be paid', 'memberships from the website to be paid'], to: '/orders?status=requested' },
    { number: memberships?.overdue, text: ['membership payment is overdue', 'membership payments are overdue'], to: '/members?state=overdue' },
    { number: memberships?.due, text: ['membership ends within a week', 'memberships end within a week'], to: '/members?state=due' },
    { number: bookings?.to_assess, text: ['trial waits for a result', 'trials wait for a result'], to: '/bookings?status=to_assess' },
    { number: bookings?.to_mark, text: ['session has no attendance yet', 'sessions have no attendance yet'], to: '/bookings?when=past&status=booked' },
    { number: bookings?.to_pay, text: ['booking to be paid', 'bookings to be paid'], to: '/bookings?status=to_pay' },
  ];
  const todo = waiting.filter((item) => !!item.number);
  const hasTodo = waiting.some((item) => typeof item.number === 'number');
  const pages = MENU.flatMap((entry) => entry.items ?? []).filter((item) => item.section && may(item.section));

  return (
    <>
      <PageHead title="Dashboard" sub={new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} />
      {numbers.length > 0 && <Stats items={numbers} />}

      <div className={today || people ? 'columns' : 'columns even'}>
        {(today || people) && (
          <div className="stack">
            {today && (
              <section className="panel">
                <div className="panel-head"><h2>Today on court</h2><Link to="/calendar">Calendar</Link></div>
                {today.length === 0 ? <p className="note">There are no sessions today.</p> : (
                  <ul className="rows">
                    {today.map((session) => (
                      <li key={session.id}>
                        <span><Link className="quiet" to={`/sessions/${session.id}`}>{session.name}</Link><small>{join(session.times, session.location.name, session.coach)}</small></span>
                        {session.cancelled ? <Status text="Cancelled" /> : <Seats taken={session.seats_taken} capacity={session.capacity} />}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
            {people && (
              <section className="panel">
                <div className="panel-head"><h2>Newest players</h2><Link to="/players">All players</Link></div>
                {people.newest.length === 0 ? <p className="note">Players appear here once a parent adds a child in the app.</p> : (
                  <ul className="rows links">
                    {people.newest.map((player) => (
                      <li key={player.id}>
                        <Link to={`/players/${player.id}`}>
                          <Avatar name={player.name} id={player.id} photo={player.photo_url} />
                          <span>{player.name}<small>Age {player.age}, parent {player.parent.name}</small></span>
                          <small>{date(player.joined_on)}</small>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
            {people && (
              <section className="panel">
                <div className="panel-head"><h2>Players by age</h2></div>
                <Bars items={people.age_groups.map((group) => [group.label, group.count])} />
              </section>
            )}
          </div>
        )}
        <div className="stack">
          {hasTodo && (
            <section className="panel first">
              <div className="panel-head"><h2>To do</h2></div>
              {todo.length === 0 ? <p className="note">Everything is done.</p> : (
                <ul className="rows links">
                  {todo.map((item) => <li key={item.to}><Link to={item.to}><b className="number">{item.number}</b><span>{item.text[item.number === 1 ? 0 : 1]}</span><ChevronRight size={18} aria-hidden="true" /></Link></li>)}
                </ul>
              )}
            </section>
          )}
          {people && (
            <section className="panel">
              <div className="panel-head"><h2>From trial to member</h2></div>
              <ul className="rows links">
                {people.stages.map((stage) => <li key={stage.stage}><Link to={`/players?stage=${stage.stage}&status=active`}><span>{stage.label}</span><b>{stage.count}</b></Link></li>)}
              </ul>
            </section>
          )}
        </div>
        {numbers.length === 0 && !today && pages.length > 0 && (
          <section className="panel">
            <div className="panel-head"><h2>Your pages</h2></div>
            <ul className="rows links">{pages.map((page) => <li key={page.to}><Link to={page.to}><span>{page.label}</span><ChevronRight size={18} aria-hidden="true" /></Link></li>)}</ul>
          </section>
        )}
      </div>
      {numbers.length === 0 && !today && !hasTodo && pages.length === 0 && <section className="panel"><p className="note">Your role ({me.role}) has no pages yet. An Admin with full access can change that under Settings, Team and roles.</p></section>}
    </>
  );
}
