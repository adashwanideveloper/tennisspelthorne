import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAccess } from '../access';
import { api, useApi } from '../api';
import { Facts } from '../components/list';
import { Confirm, FormDrawer, Input, Status, useToast } from '../components/ui';
import { date, day, today } from '../format';
import type { AdminPlayer, Journey } from '../types';
import { Files } from './SessionPage';

const STEPS = ['Registered', 'Trial', 'Result', 'Member'];
const STEP = { registered: 0, provisional: 1, offered: 2, closed: 2, member: 3, lapsed: 3 };

/** From registration to membership: the trial, its result, the offer, and what the club can do now. */
export function JourneyPanel({ player, version, onChange }: { player: AdminPlayer; version: number; onChange: () => void }) {
  const { data } = useApi<{ data: Journey }>(`/players/${player.id}/journey`, version);
  const { may } = useAccess();
  const [open, setOpen] = useState<'trial' | 'offer' | null>(null);
  const toast = useToast();
  const journey = data?.data;
  const { trial, assessment, offer } = journey ?? {};
  const canChange = may('bookings', true);
  const done = (message: string) => {
    toast(message);
    onChange();
  };

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Journey</h2>
        {canChange && (player.stage === 'closed' || player.stage === 'offered') && <button className="button small" onClick={() => setOpen('trial')}>Allow another trial</button>}
      </div>
      <ol className="steps">
        {STEPS.map((step, index) => <li key={step} className={index < STEP[player.stage] ? 'done' : index === STEP[player.stage] ? 'now' : ''} aria-current={index === STEP[player.stage] ? 'step' : undefined}>{index === 2 && player.stage === 'closed' ? 'Closed' : index === 3 && player.stage === 'lapsed' ? 'Expired' : step}</li>)}
      </ol>
      {(trial || assessment) && (
        <Facts items={[
          trial && ['Trial', may('schedule') ? <Link to={`/sessions/${trial.session.id}`}>{trial.session.name}</Link> : trial.session.name, `${day(trial.session.date)}, ${trial.session.times}. ${trial.code}`],
          trial && ['Trial status', <Status text={trial.status} />],
          assessment && ['Points', <span className="points">{assessment.marks.map((mark) => <span key={mark.label}>{mark.label} <b>{mark.points}</b></span>)}</span>],
          assessment && ['Remarks', <span className="text">{assessment.remarks}</span>, `${assessment.coach ?? 'The club'}, ${date(assessment.date)}`],
          assessment && assessment.files.length > 0 && ['Files', <Files files={assessment.files} />],
          offer && ['Offer', `${offer.level} level, ${offer.code}`, <>{offer.has_expired ? 'Ended' : 'Valid until'} {date(offer.expires_on)} {canChange && <button className="link" onClick={() => setOpen('offer')}>Change date</button>}</>],
        ]} />
      )}
      {journey && !trial && !assessment && <p className="note">{player.stage === 'member' || player.stage === 'lapsed' ? 'Became a member without a trial in this system.' : 'No trial yet. The parent books it in the app.'}</p>}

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
