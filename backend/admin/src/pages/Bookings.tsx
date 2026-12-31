import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../api';
import { Empty, Export, Filter, PageHead, Pager, SearchBox, useListQuery } from '../components/list';
import { Avatar, Loading, Problem, Status } from '../components/ui';
import { date, day } from '../format';
import type { Paged, RosterBooking } from '../types';
import { BookingPaid } from './Payments';
import { AssessmentForm, KindTag } from './SessionPage';

export function Bookings() {
  const { params, set, query } = useListQuery();
  const { data, error, loading, reload } = useApi<Paged<RosterBooking>>(`/bookings${query}`);
  const [assessing, setAssessing] = useState<RosterBooking | null>(null);
  const [paying, setPaying] = useState<RosterBooking | null>(null);

  return (
    <>
      <PageHead title="Bookings" sub={data && `${data.meta.total} ${data.meta.total === 1 ? 'booking' : 'bookings'}`}>
        <Export list="bookings" query={query} />
        <Link className="button" to="/calendar">Open the calendar</Link>
      </PageHead>
      <div className="filters">
        <SearchBox value={params.get('search') ?? ''} onChange={(search) => set({ search })} placeholder="Player, parent, class or booking ID" />
        <Filter label="Classes and trials" value={params.get('kind')} onChange={(kind) => set({ kind })} options={[['class', 'Classes'], ['trial', 'Trials']]} />
        <Filter label="Any date" value={params.get('when')} onChange={(when) => set({ when })} options={[['coming', 'Coming'], ['past', 'Past']]} />
        <Filter label="Any status" value={params.get('status')} onChange={(status) => set({ status })} options={[['booked', 'Booked'], ['present', 'Present'], ['absent', 'Absent'], ['cancelled', 'Cancelled'], ['to_assess', 'Result missing'], ['to_pay', 'To pay']]} />
      </div>

      {error ? <Problem message={error} retry={reload} /> : !data ? <Loading /> : data.data.length === 0 ? (
        <Empty title="No bookings found" text={params.size ? 'Try a different search or filter.' : 'Bookings appear here when a family books in the app.'} />
      ) : (
        <section className={loading ? 'panel busy' : 'panel'}>
          <table className="cards">
            <thead><tr><th>Player</th><th>Session</th><th className="wide">Location</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {data.data.map((booking) => (
                <tr key={booking.id}>
                  <td><Link className="person" to={`/players/${booking.player.id}`}><Avatar name={booking.player.name} id={booking.player.id} photo={booking.player.photo_url} /><span>{booking.player.name}<small>{booking.code}</small></span></Link></td>
                  <td><Link className="quiet" to={`/sessions/${booking.session.id}`}>{booking.session.name}</Link><small>{day(booking.session.date)}, {booking.session.times}</small></td>
                  <td className="wide">{booking.session.location.name}<small>{booking.session.coach}</small></td>
                  <td><Status text={booking.status} />{booking.owes_payment && <small>{booking.price} to pay</small>}</td>
                  <td className="row-actions">
                    {booking.status === 'Assessment Pending' && <button className="button small primary" onClick={() => setAssessing(booking)}>Add result</button>}
                    {booking.owes_payment && <button className="button small" onClick={() => setPaying(booking)}>Paid</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager meta={data.meta} onPage={(page) => set({ page: String(page) })} />
        </section>
      )}
      {assessing && <AssessmentForm booking={assessing} onClose={() => setAssessing(null)} onSaved={reload} />}
      {paying && <BookingPaid booking={paying} onClose={() => setPaying(null)} onSaved={reload} />}
    </>
  );
}

export function Results() {
  const { params, set, query } = useListQuery();
  const { data, error, loading, reload } = useApi<Paged<RosterBooking>>(`/assessments${query}`);
  const waiting = useApi<Paged<RosterBooking>>('/bookings?status=to_assess&per_page=1');
  const [assessing, setAssessing] = useState<RosterBooking | null>(null);
  const missing = waiting.data?.meta.total ?? 0;

  return (
    <>
      <PageHead title="Trial results" sub={missing > 0 ? <Link to="/bookings?status=to_assess">{missing} {missing === 1 ? 'player is' : 'players are'} waiting for a result</Link> : 'Nobody is waiting for a result'} />
      <div className="filters">
        <SearchBox value={params.get('search') ?? ''} onChange={(search) => set({ search })} placeholder="Player, parent or booking ID" />
        <Filter label="Any result" value={params.get('result')} onChange={(result) => set({ result })} options={[['approved', 'Approved'], ['not_approved', 'Not Approved']]} />
      </div>
      {error ? <Problem message={error} retry={reload} /> : !data ? <Loading /> : data.data.length === 0 ? (
        <Empty title="No results found" text={params.size ? 'Try a different search or filter.' : 'Results appear here once a coach has assessed a trial.'} />
      ) : (
        <section className={loading ? 'panel busy' : 'panel'}>
          <table className="cards">
            <thead><tr><th>Player</th><th>Result</th><th className="wide">Level</th><th className="wide">Coach</th><th className="wide">Date</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {data.data.map((booking) => (
                <tr key={booking.id}>
                  <td><Link className="person" to={`/players/${booking.player.id}`}><Avatar name={booking.player.name} id={booking.player.id} photo={booking.player.photo_url} /><span>{booking.player.name}<small><KindTag kind="trial" /> {booking.session.name}</small></span></Link></td>
                  <td><Status text={booking.assessment!.result} /></td>
                  <td className="wide">{booking.assessment!.level_name ?? 'None'}</td>
                  <td className="wide">{booking.assessment!.coach ?? 'The club'}</td>
                  <td className="wide">{date(booking.assessment!.date)}</td>
                  <td className="row-actions"><button className="button small" onClick={() => setAssessing(booking)}>See result</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager meta={data.meta} onPage={(page) => set({ page: String(page) })} />
        </section>
      )}
      {assessing && <AssessmentForm booking={assessing} onClose={() => setAssessing(null)} onSaved={reload} />}
    </>
  );
}
