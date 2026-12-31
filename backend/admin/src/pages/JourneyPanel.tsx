import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, useApi } from '../api';
import { Confirm, FormDrawer, Input, Status, useToast } from '../components/ui';
import { date, day, today } from '../format';
import type { AdminPlayer, Journey } from '../types';
import { Files } from './SessionPage';

const STEPS = ['Registered', 'Trial', 'Result', 'Member'];
const STEP = { registered: 0, provisional: 1, offered: 2, closed: 2, member: 3, lapsed: 3 };

/** From registration to membership: the trial, its result, the offer, and what the club can do now. */
export function JourneyPanel({ player, onChange }: { player: AdminPlayer; onChange: () => void }) {
  const { data, reload } = useApi<{ data: Journey }>(`/players/${player.id}/journey`);
  const [open, setOpen] = useState<'trial' | 'offer' | null>(null);
  const toast = useToast();
  const journey = data?.data;
  const done = (message: string) => {
    toast(message);
    onChange();
    reload();
  };

  return (
    <section className="panel journey">
      <div className="panel-head">
        <h2>Journey</h2>
        <div className="actions">
          {(player.stage === 'closed' || player.stage === 'offered') && <button className="button small" onClick={() => setOpen('trial')}>Allow another trial</button>}
        </div>
      </div>
      <ol className="steps">
        {STEPS.map((step, index) => <li key={step} className={index < STEP[player.stage] ? 'done' : index === STEP[player.stage] ? 'now' : ''} aria-current={index === STEP[player.stage] ? 'step' : undefined}>{index === 2 && player.stage === 'closed' ? 'Closed' : index === 3 && player.stage === 'lapsed' ? 'Expired' : step}</li>)}
      </ol>
      {journey && (journey.trial || journey.assessment) && (
        <dl className="facts">
          {journey.trial && <div><dt>Trial</dt><dd><Link to={`/sessions/${journey.trial.session.id}`}>{journey.trial.session.name}</Link><small>{day(journey.trial.session.date)}, {journey.trial.session.times}. {journey.trial.code}</small></dd></div>}
          {journey.trial && <div><dt>Trial status</dt><dd><Status text={journey.trial.status} /></dd></div>}
          {journey.assessment && <div><dt>Points</dt><dd className="points">{journey.assessment.marks.map((mark) => <span key={mark.label}>{mark.label} <b>{mark.points}</b></span>)}</dd></div>}
          {journey.assessment && <div><dt>Remarks</dt><dd className="text">{journey.assessment.remarks}<small>{journey.assessment.coach}, {date(journey.assessment.date)}</small></dd></div>}
          {journey.assessment && journey.assessment.files.length > 0 && <div><dt>Files</dt><dd><Files files={journey.assessment.files} /></dd></div>}
          {journey.offer && <div><dt>Offer</dt><dd>{journey.offer.level} level, {journey.offer.code}<small>{journey.offer.has_expired ? 'Ended' : 'Valid until'} {date(journey.offer.expires_on)} <button className="link" onClick={() => setOpen('offer')}>Change date</button></small></dd></div>}
        </dl>
      )}
      {journey && !journey.trial && !journey.assessment && <p className="note">{player.stage === 'member' || player.stage === 'lapsed' ? 'Became a member without a trial in this system.' : 'No trial yet. The parent can book one in the app, or you can add the player in the calendar.'}</p>}

      {open === 'trial' && (
        <Confirm title={`Allow another trial for ${player.name}?`} text="The family gets a message and can book a new trial. An open offer ends." action="Allow another trial" onClose={() => setOpen(null)} onConfirm={async () => {
          await api('POST', `/players/${player.id}/another-trial`);
          done('Another trial can be booked');
        }} />
      )}
      {open === 'offer' && journey?.offer && (
        <FormDrawer title="Change the offer" save="Save date" onClose={() => setOpen(null)} submit={async (values) => {
          await api('PATCH', `/players/${player.id}/offers/${journey.offer!.id}`, values);
          done('Offer changed');
        }}>
          <Input label="Valid until" name="expires_on" type="date" min={today()} defaultValue={journey.offer.expires_on} />
        </FormDrawer>
      )}
    </section>
  );
}
