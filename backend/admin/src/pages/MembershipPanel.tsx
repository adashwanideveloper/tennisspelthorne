import { ArrowLeftRight, CalendarX, Pencil, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAccess } from '../access';
import { api } from '../api';
import { LEVELS } from '../choices';
import { Facts } from '../components/list';
import { FormDrawer, Input, Menu, Select, Status, useToast } from '../components/ui';
import { date, day, today } from '../format';
import type { AdminPlayer, Payment, PlayerMembership } from '../types';
import { METHODS, PaymentDrawer } from './Payments';

/** The plan of a player, and what the club can do with it. */
export function MembershipPanel({ player, data, onChange }: { player: AdminPlayer; data: PlayerMembership; onChange: () => void }) {
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState<'plan' | 'edit' | 'change' | 'cancel' | null>(params.has('plan') ? 'plan' : null);
  const { may } = useAccess();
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
    <section className="panel">
      <div className="panel-head">
        <h2>Membership</h2>
        {may('members', true) && (
          <div className="actions">
            {!(running && membership.auto_renews) && <button className="button small primary" onClick={() => setOpen('plan')} disabled={!player.is_active}>{membership ? 'Renew' : 'Give a plan'}</button>}
            <Menu label="More actions for the membership" actions={[
              membership && { label: 'Edit', icon: Pencil, onSelect: () => setOpen('edit') },
              running && !membership.cancelled && { label: 'Change plan', icon: ArrowLeftRight, onSelect: () => setOpen('change') },
              running && !membership.cancelled && { label: 'Cancel membership', icon: CalendarX, danger: true, onSelect: () => setOpen('cancel') },
              running && membership.cancelled && { label: 'Take back the cancellation', icon: Undo2, onSelect: () => act(`/memberships/${membership.id}/keep`, {}, 'The membership goes on').catch((e: Error) => toast(e.message)) },
            ]} />
          </div>
        )}
      </div>

      {!membership ? <p className="note">{player.name} has no plan yet. The parent can buy one in the app after an approved trial{may('members', true) && ', or you can give one here'}.</p> : (
        <Facts className="two" items={[
          ['Status', <Status text={membership.status} />],
          ['Number', membership.code],
          ['Plan', membership.plan, `${membership.price} ${membership.period}${membership.next_plan ? `. ${membership.next_plan} from the next payment on` : ''}`],
          ['Paid until', day(membership.ends_on), membership.cancelled ? `Cancelled, last day ${day(membership.last_day!)}` : membership.auto_renews ? 'The card is charged by itself' : `Started ${day(membership.starts_on)}`],
          ['Class', membership.classes.length === 0 ? 'None' : membership.classes.map((entry) => <span className="line" key={entry.id}>{may('schedule') ? <Link to={`/classes/${entry.id}`}>{entry.name}</Link> : entry.name}<small>{entry.days} {entry.times}{entry.coach && `, ${entry.coach}`}</small></span>)],
          ['Level', membership.level_name ?? 'Not set', membership.session_limit !== null && `${membership.sessions_used} of ${membership.session_limit} sessions booked in this period`],
        ]} />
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
          <p className="lead">The new plan and its price count from the next payment on. Until {day(membership.ends_on)} nothing changes.</p>
          <Select label="New plan" name="plan_id" placeholder="Choose" options={planNames.filter(([id]) => id !== membership.plan_id || membership.next_plan)} />
        </FormDrawer>
      )}
      {open === 'cancel' && membership && (
        <FormDrawer title="Cancel the membership" save="Cancel membership" onClose={close} submit={(values) => act(`/memberships/${membership.id}/cancel`, values, 'The membership is cancelled')}>
          <p className="lead">Bookings after the last day are cancelled and the family gets a message.{membership.auto_renews && ' Stripe takes no payment after that day.'}</p>
          <Input label="Last day" name="last_day" type="date" min={today()} defaultValue={last_day_if_cancelled ?? today()} hint={membership.auto_renews ? 'With one full calendar month of notice, as in the terms.' : 'The last day that is paid.'} />
        </FormDrawer>
      )}
    </section>
  );
}

/** Payments and bookings of a player, each for roles that include them. */
export function PlayerHistory({ data, onChange }: { data: PlayerMembership; onChange: () => void }) {
  const [open, setOpen] = useState<Payment | null>(null);
  const [all, setAll] = useState(false);
  const { may } = useAccess();
  const { payments, bookings, attendance } = data;
  const marked = attendance ? attendance.present + attendance.absent : 0;

  return (
    <>
      {payments && (
        <section className="panel">
          <div className="panel-head"><h2>Payments</h2></div>
          {payments.length === 0 ? <p className="note">No payments yet.</p> : (
            <ul className="rows links">
              {payments.map((payment) => (
                <li key={payment.id}>
                  <button type="button" onClick={() => setOpen(payment)}>
                    <span>{payment.description}<small>{payment.amount}{payment.method_label && `, ${payment.method_label.toLowerCase()}`}, {date(payment.paid_at ?? payment.created_at)}. {payment.code}</small></span>
                    <Status text={payment.status_label} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {bookings && (
        <section className="panel">
          <div className="panel-head"><h2>Bookings</h2>{marked > 0 && <span>Present at {attendance!.present} of {marked}</span>}</div>
          {bookings.length === 0 ? <p className="note">No bookings yet.</p> : (
            <ul className="rows">
              {(all ? bookings : bookings.slice(0, 6)).map((booking) => (
                <li key={booking.id}><span>{may('schedule') ? <Link className="quiet" to={`/sessions/${booking.session.id}`}>{booking.session.name}</Link> : booking.session.name}<small>{day(booking.session.date)}, {booking.session.times}. {booking.code}</small></span><Status text={booking.status} /></li>
              ))}
            </ul>
          )}
          {!all && bookings.length > 6 && <p className="more-rows"><button className="link" onClick={() => setAll(true)}>Show all {bookings.length}</button></p>}
        </section>
      )}
      {open && <PaymentDrawer payment={open} onClose={() => setOpen(null)} onSaved={onChange} />}
    </>
  );
}
