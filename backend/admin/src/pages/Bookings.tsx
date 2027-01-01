import { CalendarDays } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccess } from '../access';
import { useApi } from '../api';
import { count, Export, Filter, Filters, PagedTable, PageHead, useListQuery } from '../components/list';
import { Avatar, Status } from '../components/ui';
import { date, day } from '../format';
import type { Paged, RosterBooking } from '../types';
import { BookingPaid } from './Payments';
import { AssessmentForm } from './SessionPage';

/** Opens the page of the player, for roles that include it. */
function usePlayerPage() {
  const { may } = useAccess();
  return may('people') && ((booking: RosterBooking) => `/players/${booking.player.id}`);
}

export function Bookings() {
  const list = useListQuery();
  const { params, set, query } = list;
  const bookings = useApi<Paged<RosterBooking>>(`/bookings${query}`);
  const [assessing, setAssessing] = useState<RosterBooking | null>(null);
  const [paying, setPaying] = useState<RosterBooking | null>(null);
  const { may } = useAccess();
  const total = bookings.data?.meta.total;

  return (
    <>
      <PageHead title="Bookings" sub={total !== undefined && count(total, 'booking')}>
        <Export list="bookings" query={query} />
        {may('schedule') && <Link className="button" to="/calendar"><CalendarDays size={18} aria-hidden="true" />Calendar</Link>}
      </PageHead>
      <Filters list={list} search="Player, parent or class">
        <Filter label="Classes and trials" value={params.get('kind')} onChange={(kind) => set({ kind })} options={[['class', 'Classes'], ['trial', 'Trials']]} />
        <Filter label="Any date" value={params.get('when')} onChange={(when) => set({ when })} options={[['coming', 'Coming'], ['past', 'Past']]} />
        <Filter label="Any status" value={params.get('status')} onChange={(status) => set({ status })} options={[['booked', 'Booked'], ['present', 'Present'], ['absent', 'Absent'], ['cancelled', 'Cancelled'], ['to_assess', 'Result missing'], ['to_pay', 'To pay']]} />
      </Filters>
      <PagedTable
        list={bookings}
        onPage={(page) => set({ page })}
        empty={['No bookings found', params.size ? 'Try a different search or filter.' : 'Bookings appear here when a family books a class or trial.']}
        to={usePlayerPage()}
        columns={[
          { head: 'Player', kind: 'main', cell: (booking) => <><Avatar name={booking.player.name} id={booking.player.id} photo={booking.player.photo_url} /><span>{booking.player.name}<small>{booking.code}</small></span></> },
          { head: 'Session', cell: (booking) => <>{may('schedule') ? <Link className="quiet" to={`/sessions/${booking.session.id}`}>{booking.session.name}</Link> : booking.session.name}<small>{day(booking.session.date)}, {booking.session.times}</small></> },
          { head: 'Location', room: 'some', cell: (booking) => <>{booking.session.location.name}<small>{booking.session.coach}</small></> },
          { head: 'Status', kind: 'status', cell: (booking) => <><Status text={booking.status} />{booking.owes_payment && <small>{booking.price} to pay</small>}</> },
          may('bookings', true) && {
            head: 'Actions',
            kind: 'actions',
            cell: (booking) => (booking.status === 'Assessment Pending' || booking.owes_payment) && (
              <>
                {booking.status === 'Assessment Pending' && <button className="button small primary" onClick={() => setAssessing(booking)}>Add result</button>}
                {booking.owes_payment && <button className="button small" onClick={() => setPaying(booking)}>Paid</button>}
              </>
            ),
          },
        ]}
      />
      {assessing && <AssessmentForm booking={assessing} onClose={() => setAssessing(null)} onSaved={bookings.reload} />}
      {paying && <BookingPaid booking={paying} onClose={() => setPaying(null)} onSaved={bookings.reload} />}
    </>
  );
}

export function Results() {
  const list = useListQuery();
  const { params, set, query } = list;
  const results = useApi<Paged<RosterBooking>>(`/assessments${query}`);
  const waiting = useApi<Paged<RosterBooking>>('/bookings?status=to_assess&per_page=1');
  const [assessing, setAssessing] = useState<RosterBooking | null>(null);
  const missing = waiting.data?.meta.total ?? 0;

  return (
    <>
      <PageHead title="Trial results" sub={missing > 0 ? <Link to="/bookings?status=to_assess">{count(missing, 'player is', 'players are')} waiting for a result</Link> : 'Nobody is waiting for a result'} />
      <Filters list={list} search="Player, parent or booking ID">
        <Filter label="Any result" value={params.get('result')} onChange={(result) => set({ result })} options={[['approved', 'Approved'], ['not_approved', 'Not Approved']]} />
      </Filters>
      <PagedTable
        list={results}
        onPage={(page) => set({ page })}
        empty={['No results found', params.size ? 'Try a different search or filter.' : 'Results appear here once a coach has assessed a trial.']}
        onOpen={setAssessing}
        columns={[
          { head: 'Player', kind: 'main', cell: (booking) => <><Avatar name={booking.player.name} id={booking.player.id} photo={booking.player.photo_url} /><span>{booking.player.name}<small>{booking.session.name}</small></span></> },
          { head: 'Result', kind: 'status', cell: (booking) => <Status text={booking.assessment!.result} /> },
          { head: 'Level', cell: (booking) => booking.assessment!.level_name ?? 'None' },
          { head: 'Coach', room: 'some', cell: (booking) => booking.assessment!.coach ?? 'The club' },
          { head: 'Date', cell: (booking) => date(booking.assessment!.date) },
        ]}
      />
      {assessing && <AssessmentForm booking={assessing} onClose={() => setAssessing(null)} onSaved={results.reload} />}
    </>
  );
}
