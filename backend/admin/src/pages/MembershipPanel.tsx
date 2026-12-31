import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { FormDrawer, Input, Select, Status, useToast } from '../components/ui';
import { day, today } from '../format';
import type { AdminPlayer, Payment, PlayerMembership } from '../types';
import { METHODS, PaymentDrawer, PaymentTable } from './Payments';
import { LEVELS } from './ProgrammeForm';

/** The plan of a player, and what the club can do with it. */
export function MembershipPanel({ player, data, onChange }: { player: AdminPlayer; data: PlayerMembership; onChange: () => void }) {
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState<'plan' | 'edit' | 'change' | 'cancel' | null>(params.has('plan') ? 'plan' : null);
  const toast = useToast();

  const { membership, plans, classes, pays_online, last_day_if_cancelled, offer } = data;
  const close = () => {
    setOpen(null);
    if (params.has('plan')) setParams({}, { replace: true });
  };
  const act = async (path: string, body: unknown, message: string) => {
    await api(path.startsWith('PATCH ') ? 'PATCH' : 'POST', path.replace('PATCH ', ''), body);
    toast(message);
    onChange();
  };
  const running = membership?.is_running;
  const planNames = plans.map((plan): [number, string] => [plan.id, `${plan.name}, ${plan.price} ${plan.period}`]);

  return (
    <section className="panel journey">
      <div className="panel-head">
        <h2>Membership</h2>
        <div className="actions">
          {running && !membership.cancelled && <button className="button small" onClick={() => setOpen('cancel')}>Cancel</button>}
          {running && membership.cancelled && <button className="button small" onClick={() => act(`/memberships/${membership.id}/keep`, {}, 'The membership goes on').catch((e: Error) => toast(e.message))}>Take back the cancellation</button>}
          {running && !membership.cancelled && <button className="button small" onClick={() => setOpen('change')}>Change plan</button>}
          {membership && <button className="button small" onClick={() => setOpen('edit')}>Edit</button>}
          {!(running && membership.auto_renews) && <button className="button small primary" onClick={() => setOpen('plan')} disabled={!player.is_active}>{membership ? 'Renew' : 'Give a plan'}</button>}
        </div>
      </div>

      {!membership ? <p className="note">{player.name} has no plan yet. The parent can buy one in the app after an approved trial, or you can give one here.</p> : (
        <dl className="facts two">
          <div><dt>Status</dt><dd><Status text={membership.status} /></dd></div>
          <div><dt>Membership ID</dt><dd>{membership.code}</dd></div>
          <div><dt>Plan</dt><dd>{membership.plan}<small>{membership.price} {membership.period}{membership.next_plan && `. ${membership.next_plan} from the next payment on`}</small></dd></div>
          <div><dt>Paid until</dt><dd>{day(membership.ends_on)}<small>{membership.cancelled ? `Cancelled, last day ${day(membership.last_day!)}` : membership.auto_renews ? 'The card is charged by itself' : `Started ${day(membership.starts_on)}`}</small></dd></div>
          <div><dt>Class</dt><dd>{membership.classes.length === 0 ? 'None' : membership.classes.map((entry) => <Link className="line" key={entry.id} to={`/classes/${entry.id}`}>{entry.name}<small>{entry.days} {entry.times}{entry.coach && `, ${entry.coach}`}</small></Link>)}</dd></div>
          <div><dt>Level</dt><dd>{membership.level_name ?? 'Not set'}{membership.session_limit !== null && <small>{membership.sessions_used} of {membership.session_limit} sessions booked in this period</small>}</dd></div>
        </dl>
      )}

      {open === 'plan' && (
        <FormDrawer title={membership ? `Renew for ${player.name}` : `A plan for ${player.name}`} save="Save" onClose={close} submit={async (values) => {
          await act(`/players/${player.id}/membership`, values, values.method === 'request' ? 'The family has a message with the payment' : 'The membership is paid');
        }}>
          <Select label="Plan" name="plan_id" defaultValue={membership?.plan_id ?? ''} placeholder="Choose" options={planNames} />
          <Input label="First day" name="starts_on" type="date" defaultValue={running ? '' : today()} hint={running ? `Empty: it goes on after ${day(membership.ends_on)}, so no paid day is lost.` : 'Today, or the day the plan really started.'} optional />
          <Select label="Weekly class" name="programme_id" defaultValue="" placeholder={membership?.classes.length ? 'Keep the class as it is' : 'No class for now'} options={classes.map((entry) => [entry.id, `${entry.name}, ${entry.days} ${entry.times}`])} hint="Only classes for this age with a free place." optional />
          <Select label="Level" name="level" defaultValue={membership?.level ?? ''} placeholder={offer ? `${offer.level}, as the coach recommends` : 'As in the class'} options={LEVELS} optional />
          <h3>Payment</h3>
          <Select label="How is it paid?" name="method" placeholder="Choose" options={[...METHODS.map(([key, text]): [string, string] => [key, `Paid already: ${text.toLowerCase()}`]), ['request', pays_online ? 'Send the family a payment link' : 'Ask the family to pay at the club']]} hint="With a request, nothing starts until the money has arrived." />
          <Input label="Reference" name="reference" placeholder="Bank reference or receipt number" maxLength={120} optional />
        </FormDrawer>
      )}
      {open === 'edit' && membership && (
        <FormDrawer title="Edit the membership" save="Save changes" onClose={close} submit={(values) => act(`PATCH /memberships/${membership.id}`, values, 'Changes saved')}>
          <Select label="Level" name="level" defaultValue={membership.level ?? ''} placeholder="Not set" options={LEVELS} optional />
          <Input label="Paid until" name="ends_on" type="date" min={membership.starts_on} defaultValue={membership.ends_on} readOnly={membership.auto_renews} hint={membership.auto_renews ? 'Stripe takes these payments, so the date follows them.' : 'For example, to give someone a free week. No payment is written down.'} />
        </FormDrawer>
      )}
      {open === 'change' && membership && (
        <FormDrawer title="Change the plan" save="Change plan" onClose={close} submit={(values) => act(`/memberships/${membership.id}/change`, values, 'The plan changes with the next payment')}>
          <p className="note plain">The new plan and its price count from the next payment on. Until {day(membership.ends_on)} nothing changes.</p>
          <Select label="New plan" name="plan_id" placeholder="Choose" options={planNames.filter(([id]) => id !== membership.plan_id || membership.next_plan)} />
        </FormDrawer>
      )}
      {open === 'cancel' && membership && (
        <FormDrawer title="Cancel the membership" save="Cancel membership" onClose={close} submit={(values) => act(`/memberships/${membership.id}/cancel`, values, 'The membership is cancelled')}>
          <p className="note plain">Bookings after the last day are cancelled and the family gets a message.{membership.auto_renews && ' Stripe takes no payment after that day.'}</p>
          <Input label="Last day" name="last_day" type="date" min={today()} defaultValue={last_day_if_cancelled ?? today()} hint={membership.auto_renews ? 'With one full calendar month of notice, as in the terms.' : 'The last day that is paid.'} />
        </FormDrawer>
      )}
    </section>
  );
}

/** Payments and bookings of a player. */
export function PlayerHistory({ data, onChange }: { data: PlayerMembership; onChange: () => void }) {
  const [open, setOpen] = useState<Payment | null>(null);
  const [all, setAll] = useState(false);
  const { payments, bookings, attendance } = data;
  const marked = attendance.present + attendance.absent;

  return (
    <div className="stack history">
      <section className="panel">
        <h2>Payments</h2>
        {payments.length === 0 ? <p className="note">No payments yet.</p> : <PaymentTable payments={payments} onOpen={setOpen} />}
      </section>
      <section className="panel">
        <div className="panel-head"><h2>Bookings</h2>{marked > 0 && <span>Present at {attendance.present} of {marked}</span>}</div>
        {bookings.length === 0 ? <p className="note">No bookings yet.</p> : (
          <ul className="rows">
            {(all ? bookings : bookings.slice(0, 8)).map((booking) => (
              <li key={booking.id}><span><Link className="quiet" to={`/sessions/${booking.session.id}`}>{booking.session.name}</Link><small>{day(booking.session.date)}, {booking.session.times}. {booking.code}</small></span><Status text={booking.status} /></li>
            ))}
          </ul>
        )}
        {!all && bookings.length > 8 && <p className="note"><button className="link" onClick={() => setAll(true)}>Show all {bookings.length}</button></p>}
      </section>
      {open && <PaymentDrawer payment={open} onClose={() => setOpen(null)} onSaved={onChange} />}
    </div>
  );
}
