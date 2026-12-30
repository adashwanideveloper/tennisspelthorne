import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, useApi } from '../api';
import { Empty, Filter, PageHead, Pager, SearchBox, useListQuery } from '../components/list';
import { Confirm, Icon, Loading, Problem, Status, useToast } from '../components/ui';
import { day, money } from '../format';
import type { Paged, Programme, ProgrammeDetail as Detail } from '../types';
import { PlayerPicker, useChoices } from './PlayerPicker';
import { ProgrammeForm } from './ProgrammeForm';
import { KindTag } from './SessionPage';

export function Programmes() {
  const { params, set, query } = useListQuery();
  const { data, error, loading, reload } = useApi<Paged<Programme>>(`/programmes${query}`);
  const [adding, setAdding] = useState(false);
  const { locations } = useChoices();
  const navigate = useNavigate();

  return (
    <>
      <PageHead title="Classes and trials" sub="Everything families can book in the app">
        <button className="button primary" onClick={() => setAdding(true)}>Add class or trial</button>
      </PageHead>
      <div className="filters">
        <SearchBox value={params.get('search') ?? ''} onChange={(search) => set({ search })} placeholder="Name or coach" />
        <Filter label="Classes and trials" value={params.get('kind')} onChange={(kind) => set({ kind })} options={[['class', 'Classes'], ['trial', 'Trials']]} />
        <Filter label="Any location" value={params.get('location_id')} onChange={(location_id) => set({ location_id })} options={locations} />
        <Filter label="Any status" value={params.get('status')} onChange={(status) => set({ status })} options={[['active', 'Active'], ['inactive', 'Switched off']]} />
      </div>

      {error ? <Problem message={error} retry={reload} /> : !data ? <Loading /> : data.data.length === 0 ? (
        <Empty title="Nothing found" text={params.size ? 'Try a different search or filter.' : 'Add your first class or trial. It appears in the app straight away.'} />
      ) : (
        <section className={loading ? 'panel busy' : 'panel'}>
          <table>
            <thead><tr><th>Name</th><th>When</th><th className="wide">Location</th><th className="wide">Coach</th><th className="wide">Places</th><th>Status</th></tr></thead>
            <tbody>
              {data.data.map((item) => (
                <tr key={item.id}>
                  <td><Link to={`/classes/${item.id}`}>{item.name}</Link><small><KindTag kind={item.kind} /> {item.ages}</small></td>
                  <td>{item.days}<small>{item.times}</small></td>
                  <td className="wide">{item.location}</td>
                  <td className="wide">{item.coach ?? 'Not decided yet'}</td>
                  <td className="wide">{item.capacity}{item.players_count > 0 && <small>{item.players_count} every week</small>}</td>
                  <td><Status text={item.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager meta={data.meta} onPage={(page) => set({ page: String(page) })} />
        </section>
      )}
      {adding && <ProgrammeForm onClose={() => setAdding(false)} onSaved={(programme) => navigate(`/classes/${programme.id}`)} />}
    </>
  );
}

const before = (hours: number) => (hours === 0 ? 'The start' : hours % 24 === 0 ? `${hours / 24} ${hours === 24 ? 'day' : 'days'} before` : `${hours} hours before`);

export function ProgrammeDetail() {
  const { id } = useParams();
  const { data, error, reload } = useApi<{ data: Detail }>(`/programmes/${id}`);
  const [open, setOpen] = useState<'edit' | 'status' | 'player' | null>(null);
  const [leaving, setLeaving] = useState<Detail['players'][number] | null>(null);
  const toast = useToast();

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const item = data.data;

  return (
    <>
      <Link className="back" to="/classes"><Icon name="back" />Classes and trials</Link>
      <PageHead title={item.name} sub={<><KindTag kind={item.kind} /> <Status text={item.status} /></>}>
        <button className="button" onClick={() => setOpen('status')}>{item.is_active ? 'Switch off' : 'Switch on'}</button>
        <button className="button primary" onClick={() => setOpen('edit')}>Edit</button>
      </PageHead>
      <div className="split even">
        <section className="panel">
          <h2>Details</h2>
          <dl className="facts">
            <div><dt>When</dt><dd>{item.days}, {item.times}{item.ends_on && item.weekly && <small>Until {day(item.ends_on)}</small>}</dd></div>
            <div><dt>Location</dt><dd>{item.location}</dd></div>
            <div><dt>Coach</dt><dd>{item.coach ?? 'Not decided yet'}</dd></div>
            <div><dt>Sport and level</dt><dd>{item.sport}, {item.level_name}</dd></div>
            <div><dt>Ages</dt><dd>{item.ages}</dd></div>
            <div><dt>Places</dt><dd>{item.capacity} on each date</dd></div>
            {item.kind === 'trial'
              ? <div><dt>Price</dt><dd>{item.free_places === null || !item.price_pence ? 'Free' : `First ${item.free_places} places free, then ${money(item.price_pence)}`}</dd></div>
              : <div><dt>Who can book</dt><dd>{item.open_to === 'members' ? 'Active members' : 'Everyone'}</dd></div>}
            <div><dt>Booking closes</dt><dd>{before(item.booking_hours)}</dd></div>
            <div><dt>Cancel or move</dt><dd>Until {before(item.cancel_hours).toLowerCase()}</dd></div>
            {item.description && <div><dt>Description</dt><dd className="text">{item.description}</dd></div>}
          </dl>
        </section>
        <div className="stack">
          {item.kind === 'class' && item.weekly && (
            <section className="panel">
              <div className="panel-head"><h2>Players every week</h2><button className="button small" onClick={() => setOpen('player')}>Add player</button></div>
              {item.players.length === 0 ? <p className="note">Players you add here get a place on every date.</p> : (
                <ul className="rows">
                  {item.players.map((player) => (
                    <li key={player.id}>
                      <span><Link className="quiet" to={`/players/${player.id}`}>{player.name}</Link><small>Age {player.age}. {player.status}</small></span>
                      <button className="button small" onClick={() => setLeaving(player)} aria-label={`Remove ${player.name}`}>Remove</button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
          <section className="panel">
            <h2>Coming dates</h2>
            {item.sessions.length === 0 ? <p className="note">There are no coming dates.</p> : (
              <ul className="rows">
                {item.sessions.map((session) => (
                  <li key={session.id}>
                    <span><Link className="quiet" to={`/sessions/${session.id}`}>{day(session.date)}</Link><small>{session.times}</small></span>
                    <Seats taken={session.seats_taken} capacity={session.capacity} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {open === 'edit' && <ProgrammeForm programme={item} onClose={() => setOpen(null)} onSaved={reload} />}
      {open === 'player' && (
        <PlayerPicker title="Add player" save="Add to the class" note={`The player gets a place in ${item.name} on every date. Dates that are full are left out.`} onClose={() => setOpen(null)} submit={async (player) => {
          const answer = await api<{ data: { booked: number; dates: number } }>('POST', `/programmes/${item.id}/players`, { player_id: player.id });
          toast(answer.data.booked === answer.data.dates ? `${player.name} is in the class` : `${player.name} is booked on ${answer.data.booked} of ${answer.data.dates} dates`);
          reload();
        }} />
      )}
      {leaving && (
        <Confirm title={`Remove ${leaving.name}?`} text="All coming dates of this class are taken out of the family's bookings. The places are free again." action="Remove" danger onClose={() => setLeaving(null)} onConfirm={async () => {
          await api('DELETE', `/programmes/${item.id}/players/${leaving.id}`);
          toast('Player removed from the class');
          reload();
        }} />
      )}
      {open === 'status' && (
        <Confirm
          title={`Switch ${item.is_active ? 'off' : 'on'} ${item.name}?`}
          text={item.is_active ? 'Families can no longer find or book it. Places that are booked stay booked. To cancel a date, open it in the calendar.' : 'Families can find and book it again.'}
          action={item.is_active ? 'Switch off' : 'Switch on'}
          danger={item.is_active}
          onClose={() => setOpen(null)}
          onConfirm={async () => {
            await api('PATCH', `/programmes/${item.id}/status`, { is_active: !item.is_active });
            toast(item.is_active ? 'Switched off' : 'Switched on');
            reload();
          }}
        />
      )}
    </>
  );
}

/** "6 of 10" with a small bar. */
export function Seats({ taken, capacity }: { taken: number; capacity: number }) {
  return <span className="seats"><i><b style={{ width: `${Math.min(100, (taken / Math.max(1, capacity)) * 100)}%` }} /></i>{taken} of {capacity}</span>;
}
