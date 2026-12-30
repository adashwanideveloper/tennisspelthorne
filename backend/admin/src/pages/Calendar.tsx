import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../api';
import { Filter, PageHead, useListQuery } from '../components/list';
import { Icon, Loading, Problem } from '../components/ui';
import { addDays, monday, today } from '../format';
import type { Session } from '../types';
import { useChoices } from './PlayerPicker';
import { ProgrammeForm } from './ProgrammeForm';

export function Calendar() {
  const { params, set } = useListQuery();
  const from = params.get('week') ?? monday(today());
  const filters = ['kind', 'location_id', 'coach_id'].map((key) => (params.get(key) ? `&${key}=${params.get(key)}` : '')).join('');
  const { data, error, loading, reload } = useApi<{ data: Session[] }>(`/calendar?from=${from}&to=${addDays(from, 6)}${filters}`);
  const { coaches, locations } = useChoices();
  const [adding, setAdding] = useState(false);
  const label = (iso: string, options: Intl.DateTimeFormatOptions) => new Date(`${iso}T12:00`).toLocaleDateString('en-GB', options);
  const go = (week: string) => set({ week: week === monday(today()) ? null : week });

  return (
    <>
      <PageHead title="Calendar" sub={`${label(from, { day: 'numeric', month: 'long' })} to ${label(addDays(from, 6), { day: 'numeric', month: 'long', year: 'numeric' })}`}>
        <div className="week-nav">
          <button className="icon-button" onClick={() => go(addDays(from, -7))} aria-label="Week before"><Icon name="back" /></button>
          <button className="button" onClick={() => go(monday(today()))}>This week</button>
          <button className="icon-button" onClick={() => go(addDays(from, 7))} aria-label="Next week"><Icon name="next" /></button>
        </div>
        <button className="button primary" onClick={() => setAdding(true)}>Add class or trial</button>
      </PageHead>
      <div className="filters">
        <Filter label="Classes and trials" value={params.get('kind')} onChange={(kind) => set({ kind })} options={[['class', 'Classes'], ['trial', 'Trials']]} />
        <Filter label="Any location" value={params.get('location_id')} onChange={(location_id) => set({ location_id })} options={locations} />
        <Filter label="Any coach" value={params.get('coach_id')} onChange={(coach_id) => set({ coach_id })} options={coaches} />
      </div>

      {error ? <Problem message={error} retry={reload} /> : !data ? <Loading /> : (
        <div className={loading ? 'week busy' : 'week'}>
          {Array.from({ length: 7 }, (_, index) => addDays(from, index)).map((date) => {
            const sessions = data.data.filter((session) => session.date === date);
            return (
              <section key={date} className={date === today() ? 'today' : sessions.length ? '' : 'free'}>
                <h2>{label(date, { weekday: 'short' })} <span>{label(date, { day: 'numeric' })}</span></h2>
                {sessions.map((session) => (
                  <Link key={session.id} to={`/sessions/${session.id}`} className={`slot ${session.kind} ${session.cancelled ? 'cancelled' : ''}`}>
                    <time>{session.times.split(' to ')[0]}</time>
                    <strong>{session.name}</strong>
                    <span>{session.coach ?? 'No coach yet'}</span>
                    <span>{session.cancelled ? 'Cancelled' : session.seats_left === 0 ? 'Full' : `${session.seats_taken} of ${session.capacity} booked`}</span>
                  </Link>
                ))}
                {sessions.length === 0 && <p>No sessions</p>}
              </section>
            );
          })}
        </div>
      )}
      {adding && <ProgrammeForm onClose={() => setAdding(false)} onSaved={reload} />}
    </>
  );
}
