import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useAccess } from '../access';
import { useApi } from '../api';
import { ColumnChart } from '../components/ColumnChart';
import { count, Export, Facts, PageHead, Stats, useListQuery } from '../components/list';
import { Loading, Problem } from '../components/ui';
import { money } from '../format';
import type { MembershipState } from '../types';

type Figures = {
  parents: number; players: number; new_members: number; classes: number; bookings: number; attendance: number | null; capacity_used: number | null;
  trials: { booked: number; attended: number; approved: number; converted: number };
  results: { approved: number; not_approved: number };
  payments: { received_pence: number; received: number; failed: number; pending: number; refunded: number };
  enquiries: Record<'new' | 'contacted' | 'booked' | 'closed', number>;
};
type Report = {
  unit: Unit; from: string; label: string; previous: string; next: string | null; figures: Figures; before: Figures;
  now: { members: number; states: { state: MembershipState; label: string; count: number }[]; provisional: number; renewing: number; expiring: number; pending_pence: number };
  chart: { label: string; name: string; date: string; received_pence: number; bookings: number; players: number }[];
};
type Unit = 'day' | 'week' | 'month' | 'year';

const UNITS: [Unit, string][] = [['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['year', 'Year']];
const LISTS = [['members', 'Members'], ['bookings', 'Bookings'], ['payments', 'Payments']] as const;
const percent = (value: number | null) => (value === null ? 'None' : `${value}%`);

/** A few numbers side by side, the largest fills the row. */
export function Bars({ items }: { items: [label: string, value: number][] }) {
  const most = Math.max(1, ...items.map(([, value]) => value));
  return <dl className="bars">{items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd><i style={{ width: `${(value / most) * 100}%` }} className={value ? '' : 'none'} /><b>{value}</b></dd></div>)}</dl>;
}

export function Reports() {
  const { params, set, query } = useListQuery();
  const { data, error, loading, reload } = useApi<{ data: Report }>(`/reports${query}`);
  const { may } = useAccess();

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const { unit, label, previous, next, figures, before, now, chart, from } = data.data;
  const choose = (date: string | null) => set({ date });
  const than = (value: string | number) => `${value} the ${unit} before`;
  const lists = LISTS.filter(([list]) => may(list));

  return (
    <div className={loading ? 'stack busy' : 'stack'}>
      <PageHead title="Reports" sub={label}>
        <div className="segment" role="group" aria-label="Period">
          {UNITS.map(([key, text]) => <button key={key} aria-pressed={unit === key} onClick={() => set({ unit: key })}>{text}</button>)}
        </div>
        <div className="stepper">
          <button className="icon-button" onClick={() => choose(previous)} aria-label={`The ${unit} before`}><ChevronLeft size={20} aria-hidden="true" /></button>
          <button className="button" onClick={() => choose(null)} disabled={!params.has('date')}>{unit === 'day' ? 'Today' : `This ${unit}`}</button>
          <button className="icon-button" onClick={() => next && choose(next)} disabled={!next} aria-label={`The ${unit} after`}><ChevronRight size={20} aria-hidden="true" /></button>
        </div>
      </PageHead>

      <Stats items={[
        { label: 'Money received', value: money(figures.payments.received_pence), note: than(money(before.payments.received_pence)) },
        { label: 'Bookings', value: figures.bookings, note: than(before.bookings) },
        { label: 'New members', value: figures.new_members, note: than(before.new_members) },
        { label: 'New players', value: figures.players, note: than(before.players) },
      ]} />

      <div className="columns even">
        <ColumnChart title="Money received" total={money(chart.reduce((sum, point) => sum + point.received_pence, 0))} points={chart.map((point) => ({ ...point, value: point.received_pence / 100 }))} chosen={from} format={(pounds) => money(pounds * 100)} onChoose={choose} />
        <ColumnChart title="Bookings" total={String(chart.reduce((sum, point) => sum + point.bookings, 0))} points={chart.map((point) => ({ ...point, value: point.bookings }))} chosen={from} format={String} onChoose={choose} />

        <section className="panel">
          <div className="panel-head"><h2>Trials in this {unit}</h2></div>
          <Bars items={[['Booked', figures.trials.booked], ['Attended', figures.trials.attended], ['Approved', figures.trials.approved], ['Became members', figures.trials.converted]]} />
        </section>
        <section className="panel">
          <div className="panel-head"><h2>Memberships today</h2><span>{count(now.members, 'member')}</span></div>
          <Bars items={now.states.map((state) => [state.label, state.count])} />
        </section>

        <section className="panel">
          <div className="panel-head"><h2>Classes and people</h2></div>
          <Facts items={[
            ['Classes held', figures.classes],
            ['Attendance', percent(figures.attendance), 'Of all players who were marked'],
            ['Places used', percent(figures.capacity_used), 'Of all places in classes and trials'],
            ['New parents', figures.parents],
            ['Provisional members', now.provisional, 'Today'],
            ['Trial results', `${figures.results.approved} approved, ${figures.results.not_approved} not approved`],
          ]} />
        </section>
        <section className="panel">
          <div className="panel-head"><h2>Payments and requests</h2></div>
          <Facts items={[
            ['Received', money(figures.payments.received_pence), count(figures.payments.received, 'payment')],
            ['Failed', figures.payments.failed],
            ['Waiting', figures.payments.pending, `${money(now.pending_pence)} in total today`],
            ['Refunded', figures.payments.refunded],
            ['Renew by themselves', now.renewing, `${now.expiring} more end in the next 30 days`],
            ['Free session requests', `${figures.enquiries.new} new, ${figures.enquiries.contacted} contacted, ${figures.enquiries.booked} booked, ${figures.enquiries.closed} closed`],
          ]} />
        </section>
      </div>

      {lists.length > 0 && (
        <section className="panel">
          <div className="panel-head"><h2>Full lists for Excel</h2></div>
          <ul className="rows">{lists.map(([list, name]) => <li key={list}><span>{name}</span><Export list={list} query="" /></li>)}</ul>
          <p className="note">For a part of a list, set the filters on its own page and save it there.</p>
        </section>
      )}
    </div>
  );
}
