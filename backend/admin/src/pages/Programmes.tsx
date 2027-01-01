import { Pencil, Plus, Power } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAccess } from '../access';
import { api, useApi } from '../api';
import { useChoices } from '../choices';
import { Facts, Filter, Filters, PagedTable, PageHead, useListQuery } from '../components/list';
import { Confirm, Loading, Menu, Problem, Status, useToast } from '../components/ui';
import { day, money } from '../format';
import type { Paged, Programme, ProgrammeDetail as Detail } from '../types';
import { PlayerLink, PlayerPicker } from './PlayerPicker';
import { ProgrammeForm } from './ProgrammeForm';
import { KindTag } from './SessionPage';

export function Programmes() {
  const list = useListQuery();
  const { params, set, query } = list;
  const programmes = useApi<Paged<Programme>>(`/programmes${query}`);
  const [adding, setAdding] = useState(false);
  const { locations } = useChoices();
  const { may } = useAccess();
  const navigate = useNavigate();

  return (
    <>
      <PageHead title="Classes and trials" sub="Everything families can book">
        {may('schedule', true) && <button className="button primary" onClick={() => setAdding(true)}><Plus size={18} aria-hidden="true" />Add class or trial</button>}
      </PageHead>
      <Filters list={list} search="Name or coach">
        <Filter label="Classes and trials" value={params.get('kind')} onChange={(kind) => set({ kind })} options={[['class', 'Classes'], ['trial', 'Trials']]} />
        <Filter label="Any location" value={params.get('location_id')} onChange={(location_id) => set({ location_id })} options={locations} />
        <Filter label="Any status" value={params.get('status')} onChange={(status) => set({ status })} options={[['active', 'Active'], ['inactive', 'Switched off']]} />
      </Filters>
      <PagedTable
        list={programmes}
        onPage={(page) => set({ page })}
        empty={['Nothing found', params.size ? 'Try a different search or filter.' : 'Add your first class or trial. Families can book it straight away.']}
        to={(item) => `/classes/${item.id}`}
        columns={[
          { head: 'Name', kind: 'main', cell: (item) => <span>{item.name}<small><KindTag kind={item.kind} /> {item.ages}</small></span> },
          { head: 'When', cell: (item) => <>{item.days}<small>{item.times}</small></> },
          { head: 'Location', cell: (item) => item.location },
          { head: 'Coach', room: 'some', cell: (item) => item.coach ?? 'Not decided yet' },
          { head: 'Places', room: 'much', cell: (item) => <>{item.capacity}{item.players_count > 0 && <small>{item.players_count} every week</small>}</> },
          { head: 'Status', kind: 'status', cell: (item) => <Status text={item.status} /> },
        ]}
      />
      {adding && <ProgrammeForm onClose={() => setAdding(false)} onSaved={(programme) => navigate(`/classes/${programme.id}`)} />}
    </>
  );
}

const before = (hours: number) => (hours === 0 ? 'The start' : hours % 24 === 0 ? `${hours / 24} ${hours === 24 ? 'day' : 'days'} before` : `${hours} hours before`);

export function ProgrammeDetail() {
  const { id } = useParams();
  const { data, error, reload } = useApi<{ data: Detail }>(`/programmes/${id}`);
  const [open, setOpen] = useState<'edit' | 'status' | 'player' | null>(null);
  const [leaving, setLeaving] = useState<NonNullable<Detail['players']>[number] | null>(null);
  const { may } = useAccess();
  const toast = useToast();

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const item = data.data;
  const canEdit = may('schedule', true);
  const canBook = may('bookings', true);

  return (
    <>
      <PageHead title={item.name} back={['/classes', 'Classes and trials']} sub={<><KindTag kind={item.kind} /> <Status text={item.status} /></>}>
        {canEdit && <button className="button primary" onClick={() => setOpen('edit')}><Pencil size={17} aria-hidden="true" />Edit</button>}
        <Menu label="More actions" className="icon-button framed" actions={[canEdit && { label: item.is_active ? 'Switch off' : 'Switch on', icon: Power, danger: item.is_active, onSelect: () => setOpen('status') }]} />
      </PageHead>
      <div className="columns even">
        <section className="panel">
          <div className="panel-head"><h2>Details</h2></div>
          <Facts items={[
            ['When', `${item.days}, ${item.times}`, item.ends_on && item.weekly && `Until ${day(item.ends_on)}`],
            ['Location', item.location],
            ['Coach', item.coach ?? 'Not decided yet'],
            ['Sport and level', `${item.sport}, ${item.level_name}`],
            ['Ages', item.ages],
            ['Places', `${item.capacity} on each date`],
            item.kind === 'trial'
              ? ['Price', item.free_places === null || !item.price_pence ? 'Free' : `First ${item.free_places} places free, then ${money(item.price_pence)}`]
              : ['Who can book', item.open_to === 'members' ? 'Active members' : 'Everyone', item.open_to === 'all' && item.price_pence > 0 && `Guests pay ${money(item.price_pence)}`],
            ['Booking closes', before(item.booking_hours)],
            ['Cancel or move', `Until ${before(item.cancel_hours).toLowerCase()}`],
            item.description && ['Description', <span className="text">{item.description}</span>],
          ]} />
        </section>
        <div className="stack">
          {item.players && item.kind === 'class' && item.weekly && (
            <section className="panel">
              <div className="panel-head"><h2>Players every week</h2>{canBook && may('people') && <button className="button small" onClick={() => setOpen('player')}><Plus size={16} aria-hidden="true" />Add player</button>}</div>
              {item.players.length === 0 ? <p className="note">Players you add here get a place on every date.</p> : (
                <ul className="rows">
                  {item.players.map((player) => (
                    <li key={player.id}>
                      <span><PlayerLink id={player.id} name={player.name} /><small>Age {player.age}. {player.status}</small></span>
                      {canBook && <button className="button small" onClick={() => setLeaving(player)} aria-label={`Remove ${player.name}`}>Remove</button>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
          <section className="panel">
            <div className="panel-head"><h2>Coming dates</h2></div>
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
