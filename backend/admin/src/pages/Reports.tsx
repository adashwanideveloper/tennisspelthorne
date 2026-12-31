import { useApi } from '../api';
import { ColumnChart } from '../components/ColumnChart';
import { Export, PageHead, useListQuery } from '../components/list';
import { Icon, Loading, Problem } from '../components/ui';
import { money, today } from '../format';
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
const percent = (value: number | null) => (value === null ? 'None' : `${value}%`);

export function Reports() {
  const { params, set, query } = useListQuery();
  const { data, error, loading, reload } = useApi<{ data: Report }>(`/reports${query}`);

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const { unit, label, previous, next, figures, before, now, chart, from } = data.data;
  const choose = (date: string | null) => set({ date });
  const than = (value: string | number) => `${value} the ${unit} before`;

  const score = [
    { label: 'Money received', value: money(figures.payments.received_pence), note: than(money(before.payments.received_pence)) },
    { label: 'Bookings', value: figures.bookings, note: than(before.bookings) },
    { label: 'New members', value: figures.new_members, note: than(before.new_members) },
    { label: 'New players', value: figures.players, note: than(before.players) },
  ];
  const trials: [string, number][] = [['Booked', figures.trials.booked], ['Attended', figures.trials.attended], ['Approved', figures.trials.approved], ['Became members', figures.trials.converted]];
  const mostTrials = Math.max(1, ...trials.map(([, count]) => count));
  const mostStates = Math.max(1, ...now.states.map((state) => state.count));

  return (
    <div className={loading ? 'report busy' : 'report'}>
      <PageHead title="Reports" sub={label}>
        <div className="segment" role="group" aria-label="Period">
          {UNITS.map(([key, text]) => <button key={key} aria-pressed={unit === key} onClick={() => set({ unit: key })}>{text}</button>)}
        </div>
        <div className="week-nav">
          <button className="icon-button" onClick={() => choose(previous)} aria-label={`The ${unit} before`}><Icon name="back" /></button>
          <button className="button small" onClick={() => choose(null)} disabled={!params.has('date')}>{unit === 'day' ? 'Today' : `This ${unit}`}</button>
          <button className="icon-button" onClick={() => next && choose(next)} disabled={!next} aria-label={`The ${unit} after`}><Icon name="next" /></button>
        </div>
      </PageHead>

      <div className="score">
        {score.map((item) => <div key={item.label}><span>{item.label}</span><strong>{item.value}</strong><small>{item.note}</small></div>)}
      </div>

      <div className="split even">
        <ColumnChart title="Money received" total={money(chart.reduce((sum, point) => sum + point.received_pence, 0))} points={chart.map((point) => ({ ...point, value: point.received_pence / 100 }))} chosen={from} format={(pounds) => money(pounds * 100)} onChoose={choose} />
        <ColumnChart title="Bookings" total={String(chart.reduce((sum, point) => sum + point.bookings, 0))} points={chart.map((point) => ({ ...point, value: point.bookings }))} chosen={from} format={String} onChoose={choose} />
      </div>

      <div className="split even">
        <section className="panel">
          <h2>Trials in this {unit}</h2>
          <dl className="bars">{trials.map(([name, count]) => <div key={name}><dt>{name}</dt><dd><i style={{ minWidth: count ? undefined : 0, width: `${(count / mostTrials) * 100}%` }} /><b>{count}</b></dd></div>)}</dl>
        </section>
        <section className="panel">
          <div className="panel-head"><h2>Memberships today</h2><span>{now.members} members</span></div>
          <dl className="bars">{now.states.map(({ state, label: name, count }) => <div key={state}><dt>{name}</dt><dd><i style={{ minWidth: count ? undefined : 0, width: `${(count / mostStates) * 100}%` }} /><b>{count}</b></dd></div>)}</dl>
        </section>
      </div>

      <div className="split even">
        <section className="panel">
          <h2>Classes and people</h2>
          <dl className="facts">
            <div><dt>Classes held</dt><dd>{figures.classes}</dd></div>
            <div><dt>Attendance</dt><dd>{percent(figures.attendance)}<small>Of all players who were marked</small></dd></div>
            <div><dt>Places used</dt><dd>{percent(figures.capacity_used)}<small>Of all places in classes and trials</small></dd></div>
            <div><dt>New parents</dt><dd>{figures.parents}</dd></div>
            <div><dt>Provisional members</dt><dd>{now.provisional}<small>Today</small></dd></div>
            <div><dt>Trial results</dt><dd>{figures.results.approved} approved, {figures.results.not_approved} not approved</dd></div>
          </dl>
        </section>
        <section className="panel">
          <h2>Payments and requests</h2>
          <dl className="facts">
            <div><dt>Received</dt><dd>{money(figures.payments.received_pence)}<small>{figures.payments.received} {figures.payments.received === 1 ? 'payment' : 'payments'}</small></dd></div>
            <div><dt>Failed</dt><dd>{figures.payments.failed}</dd></div>
            <div><dt>Waiting</dt><dd>{figures.payments.pending}<small>{money(now.pending_pence)} in total today</small></dd></div>
            <div><dt>Refunded</dt><dd>{figures.payments.refunded}</dd></div>
            <div><dt>Renew by themselves</dt><dd>{now.renewing}<small>{now.expiring} more end in the next 30 days</small></dd></div>
            <div><dt>Free session requests</dt><dd>{figures.enquiries.new} new, {figures.enquiries.contacted} contacted, {figures.enquiries.booked} booked, {figures.enquiries.closed} closed</dd></div>
          </dl>
        </section>
      </div>

      <section className="panel saves">
        <h2>Full lists for Excel</h2>
        <ul className="rows">
          <li><span>Members</span><div className="actions"><Export list="members" query="" /></div></li>
          <li><span>Bookings</span><div className="actions"><Export list="bookings" query="" /></div></li>
          <li><span>Payments</span><div className="actions"><Export list="payments" query="" /></div></li>
        </ul>
        <p className="note">For a part of a list, set the filters on its own page and save it there. Today is {new Date(`${today()}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.</p>
      </section>
    </div>
  );
}
