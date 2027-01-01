import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccess } from '../access';
import { useApi } from '../api';
import { useChoices } from '../choices';
import { Filter, Filters, PageHead, useListQuery } from '../components/list';
import { Loading, Problem } from '../components/ui';
import { addDays, monday, today } from '../format';
import type { Session } from '../types';
import { ProgrammeForm } from './ProgrammeForm';

export function Calendar() {
  const list = useListQuery();
  const { params, set } = list;
  const from = params.get('week') ?? monday(today());
  const filters = ['kind', 'location_id', 'coach_id'].map((key) => (params.get(key) ? `&${key}=${params.get(key)}` : '')).join('');
  const { data, error, loading, reload } = useApi<{ data: Session[] }>(`/calendar?from=${from}&to=${addDays(from, 6)}${filters}`);
  const { coaches, locations } = useChoices();
  const { may } = useAccess();
  const [adding, setAdding] = useState(false);
  const label = (iso: string, options: Intl.DateTimeFormatOptions) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', options);
  const thisWeek = monday(today());
  const go = (week: string) => set({ week: week === thisWeek ? null : week });

  return (
    <>
      <PageHead title="Calendar" sub={`${label(from, { day: 'numeric', month: 'long' })} to ${label(addDays(from, 6), { day: 'numeric', month: 'long', year: 'numeric' })}`}>
        <div className="stepper">
          <button className="icon-button" onClick={() => go(addDays(from, -7))} aria-label="Week before"><ChevronLeft size={20} aria-hidden="true" /></button>
          <button className="button" onClick={() => go(thisWeek)} disabled={from === thisWeek}>This week</button>
          <button className="icon-button" onClick={() => go(addDays(from, 7))} aria-label="Next week"><ChevronRight size={20} aria-hidden="true" /></button>
        </div>
        {may('schedule', true) && <button className="button primary" onClick={() => setAdding(true)}><Plus size={18} aria-hidden="true" />Add class or trial</button>}
      </PageHead>
      <Filters list={list}>
        <Filter label="Classes and trials" value={params.get('kind')} onChange={(kind) => set({ kind })} options={[['class', 'Classes'], ['trial', 'Trials']]} />
        <Filter label="Any location" value={params.get('location_id')} onChange={(location_id) => set({ location_id })} options={locations} />
        <Filter label="Any coach" value={params.get('coach_id')} onChange={(coach_id) => set({ coach_id })} options={coaches} />
      </Filters>

      {error ? <Problem message={error} retry={reload} /> : !data ? <Loading /> : (
        <div className={loading ? 'panel week busy' : 'panel week'}>
          {Array.from({ length: 7 }, (_, index) => addDays(from, index)).map((date) => {
            const sessions = data.data.filter((session) => session.date === date);
            return (
              <section key={date} className={date === today() ? 'today' : ''}>
                <h2>{label(date, { weekday: 'short' })} <span>{label(date, { day: 'numeric' })}</span></h2>
                <div>
                  {sessions.map((session) => (
                    <Link key={session.id} to={`/sessions/${session.id}`} className={`slot ${session.kind} ${session.cancelled ? 'cancelled' : ''}`}>
                      <time>{session.times.split(' to ')[0]}</time>
                      <strong>{session.name}</strong>
                      <span>{session.coach ?? 'No coach yet'}</span>
                      <span>{session.cancelled ? 'Cancelled' : session.seats_left === 0 ? 'Full' : `${session.seats_taken} of ${session.capacity} booked`}</span>
                    </Link>
                  ))}
                  {sessions.length === 0 && <p>No sessions</p>}
                </div>
              </section>
            );
          })}
        </div>
      )}
      <p className="legend"><i className="class" />Class<i className="trial" />Trial</p>
      {adding && <ProgrammeForm onClose={() => setAdding(false)} onSaved={reload} />}
    </>
  );
}
