import { CalendarRange, CalendarX, Pencil, Plus, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAccess } from '../access';
import { api, ApiError, useApi } from '../api';
import { LEVELS, useChoices, withCurrent } from '../choices';
import { PageHead, Stats, Table } from '../components/list';
import { Avatar, Choice, Confirm, FormDrawer, Input, Loading, Menu, Problem, Select, Status, TextArea, useToast } from '../components/ui';
import { day, monday, phone } from '../format';
import type { Assessment, Attendance, Kind, RosterBooking, Session } from '../types';
import { BookingPaid } from './Payments';
import { PlayerPicker } from './PlayerPicker';

export const KindTag = ({ kind }: { kind: Kind }) => <span className={`tag ${kind}`}>{kind === 'trial' ? 'Trial' : 'Class'}</span>;

/** One date: who is booked, attendance and the results of a trial. */
export function SessionPage() {
  const { id } = useParams();
  const { data, error, reload } = useApi<{ data: { session: Session; bookings: RosterBooking[] | null } }>(`/calendar/${id}`);
  const [open, setOpen] = useState<'edit' | 'cancel' | 'player' | null>(null);
  const [assessing, setAssessing] = useState<RosterBooking | null>(null);
  const [paying, setPaying] = useState<RosterBooking | null>(null);
  const [cancelling, setCancelling] = useState<RosterBooking | null>(null);
  const { coaches } = useChoices();
  const { may } = useAccess();
  const toast = useToast();

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const { session, bookings } = data.data;
  const coming = new Date(session.starts_at) > new Date();
  const canEdit = may('schedule', true) && !session.cancelled && !session.is_over;
  const canBook = may('bookings', true);
  // A trial is for new players, and they book it themselves on the website or in the app.
  const canAdd = canBook && may('people') && session.kind === 'class' && !session.cancelled && !session.is_over;

  const act = async (work: Promise<unknown>, message: string) => {
    try {
      await work;
      toast(message);
    } catch (e) {
      toast((e as Error).message);
    }
    reload();
  };
  const mark = (booking: RosterBooking, attendance: Attendance | null) => act(api('PUT', `/bookings/${booking.id}/attendance`, { attendance }), attendance ? `${booking.player.first_name} is marked ${attendance}` : 'Attendance removed');

  return (
    <>
      <PageHead title={session.name} back={[`/calendar?week=${monday(session.date)}`, 'Calendar']} sub={<><KindTag kind={session.kind} /> {day(session.date)}, {session.times}{session.cancelled && <Status text="Cancelled" />}</>}>
        {canEdit && <button className="button" onClick={() => setOpen('edit')}><Pencil size={17} aria-hidden="true" />Change this date</button>}
        {canAdd && <button className="button primary" onClick={() => setOpen('player')}><Plus size={18} aria-hidden="true" />Add player</button>}
        <Menu label="More actions" className="icon-button framed" actions={[
          { label: 'All dates', icon: CalendarRange, to: `/classes/${session.programme_id}` },
          canEdit && coming && { label: 'Cancel this date', icon: CalendarX, danger: true, onSelect: () => setOpen('cancel') },
        ]} />
      </PageHead>

      {session.cancelled && <p className="banner bad">This date was cancelled.{session.cancel_reason && ` ${session.cancel_reason}`} The families know about it.</p>}
      <Stats items={[
        { label: 'Booked', value: `${session.seats_taken} of ${session.capacity}`, note: session.seats_left === 0 ? 'No place left' : `${session.seats_left} ${session.seats_left === 1 ? 'place' : 'places'} free` },
        { label: 'Coach', value: session.coach ?? 'Not decided yet', note: `${session.level} level` },
        { label: 'Location', value: session.location.name, note: session.location.address },
      ]} />

      {bookings && (
        <section className="panel">
          <div className="panel-head"><h2>Players</h2></div>
          {bookings.length === 0 ? <p className="note">Nobody has booked yet.</p> : (
            <Table
              rows={bookings}
              to={may('people') && ((booking) => `/players/${booking.player.id}`)}
              faded={(booking) => !booking.is_live}
              columns={[
                { head: 'Player', kind: 'main', cell: ({ player }) => <><Avatar name={player.name} id={player.id} photo={player.photo_url} /><span>{player.name}<small>Age {player.age}</small></span></> },
                { head: 'Contact', cell: ({ player }) => <>{player.parent.name}<small>{player.parent.mobile ? <a href={`tel:${player.parent.mobile}`}>{phone(player.parent.mobile)}</a> : player.parent.email}</small></> },
                { head: 'Status', kind: 'status', cell: (booking) => <><Status text={booking.status} /><small>{booking.code}{booking.owes_payment && `, ${booking.price} to pay`}</small></> },
                {
                  head: 'Actions',
                  kind: 'actions',
                  cell: (booking) => booking.is_live && (canBook || booking.assessment) && (
                    <>
                      {canBook && booking.owes_payment && <button className="button small" onClick={() => setPaying(booking)}>Paid</button>}
                      {canBook && session.can_mark && !booking.assessment && (
                        <span className="segment" role="group" aria-label={`Attendance of ${booking.player.name}`}>
                          {(['present', 'absent'] as const).map((value) => (
                            <button key={value} aria-pressed={booking.attendance === value} onClick={() => mark(booking, booking.attendance === value ? null : value)}>{value === 'present' ? 'Present' : 'Absent'}</button>
                          ))}
                        </span>
                      )}
                      {session.kind === 'trial' && booking.attendance === 'present' && (booking.assessment || canBook) && <button className={`button small ${booking.assessment ? '' : 'primary'}`} onClick={() => setAssessing(booking)}>{booking.assessment ? 'See result' : 'Add result'}</button>}
                      {canBook && !booking.attendance && <button className="button small" onClick={() => setCancelling(booking)} aria-label={`Cancel ${booking.player.name}`}>Cancel</button>}
                    </>
                  ),
                },
              ]}
            />
          )}
        </section>
      )}

      {open === 'edit' && (
        <FormDrawer title="Change this date" save="Save changes" onClose={() => setOpen(null)} submit={async (values) => {
          await api('PUT', `/calendar/${session.id}`, values);
          toast('Changes saved');
          reload();
        }}>
          <p className="lead">Only {day(session.date)} changes. For every date, open the class itself.</p>
          <Select label="Coach" name="coach_id" defaultValue={session.coach_id ?? ''} options={withCurrent(coaches, session.coach_id, session.coach)} placeholder="Not decided yet" optional />
          <Input label="Places" name="capacity" type="number" min={1} max={200} placeholder="10" defaultValue={session.capacity} />
        </FormDrawer>
      )}
      {open === 'cancel' && (
        <FormDrawer title="Cancel this date" save="Cancel this date" onClose={() => setOpen(null)} submit={async (values) => {
          await api('POST', `/calendar/${session.id}/cancel`, values);
          toast('Date cancelled');
          reload();
        }}>
          <p className="lead">{session.seats_taken === 0 ? 'Nobody has booked, so no family needs a message.' : `${session.seats_taken} ${session.seats_taken === 1 ? 'booking is' : 'bookings are'} cancelled, and the families get a message.`}</p>
          <TextArea label="Reason" name="reason" placeholder="For example: the courts are flooded" maxLength={200} hint="The families read this." optional />
        </FormDrawer>
      )}
      {open === 'player' && (
        <PlayerPicker title="Add player" save="Book the place" note="You can also book players outside the age group and after booking has closed." onClose={() => setOpen(null)} submit={async (player) => {
          await api('POST', '/bookings', { session_id: session.id, player_id: player.id });
          toast(`${player.name} is booked`);
          reload();
        }} />
      )}
      {paying && <BookingPaid booking={paying} onClose={() => setPaying(null)} onSaved={reload} />}
      {cancelling && (
        <Confirm title={`Cancel the booking of ${cancelling.player.name}?`} text="The place is free again and the family gets a message." action="Cancel booking" danger onClose={() => setCancelling(null)} onConfirm={async () => {
          await api('POST', `/bookings/${cancelling.id}/cancel`);
          toast('Booking cancelled');
          reload();
        }} />
      )}
      {assessing && <AssessmentForm booking={assessing} onClose={() => setAssessing(null)} onSaved={reload} />}
    </>
  );
}

export const MARKS = [['fitness', 'Fitness'], ['skill', 'Skill'], ['coordination', 'Coordination'], ['stamina', 'Stamina'], ['discipline', 'Discipline'], ['learning', 'Learning ability']] as const;
const POINTS: [string, string][] = [1, 2, 3, 4, 5].map((points) => [String(points), String(points)]);

export function AssessmentForm({ booking, onClose, onSaved }: { booking: RosterBooking; onClose: () => void; onSaved: () => void }) {
  const [saved, setSaved] = useState<Assessment | null>(booking.assessment);
  const [approved, setApproved] = useState(saved ? (saved.approved ? '1' : '0') : '');
  const [uploading, setUploading] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const { may } = useAccess();
  const toast = useToast();
  const readOnly = !may('bookings', true);

  const upload = async (file: File) => {
    const form = new FormData();
    form.append('file', file);
    setUploading(true);
    try {
      const { data } = await api<{ data: Assessment['files'][number] }>('POST', `/bookings/${booking.id}/files`, form);
      setSaved((current) => current && { ...current, files: [...current.files, data] });
      onSaved();
    } catch (e) {
      toast((e as ApiError).fields?.file ?? (e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <FormDrawer title={`Trial result of ${booking.player.name}`} save="Save result" readOnly={readOnly} onClose={onClose} submit={async (values) => {
      await api('PUT', `/bookings/${booking.id}/assessment`, { ...values, approved: values.approved === '1' });
      toast('Result saved');
      onSaved();
    }}>
      <p className="lead">1 means just starting, 5 means excellent. The family can read the points and the remarks.</p>
      <div className="marks">
        {MARKS.map(([name, label]) => <Choice key={name} label={label} name={name} defaultValue={saved ? String(saved[name]) : undefined} options={POINTS} />)}
      </div>
      <TextArea label="Remarks" name="remarks" rows={5} placeholder="What went well, and what to work on" defaultValue={saved?.remarks} maxLength={3000} />
      <Choice label="Result" name="approved" value={approved} onChange={setApproved} options={[['1', 'Approved'], ['0', 'Not approved']]} />
      {approved === '1' && <Select label="Training level" name="level" defaultValue={saved?.level ?? ''} options={LEVELS} placeholder="Choose" hint="The family gets an offer with the plans and the classes at this level." />}
      <h3>Files</h3>
      {!saved ? <p className="lead">Photos, videos and documents can be added once the result is saved. Only the club sees them.</p> : (
        <>
          <Files files={saved.files} onRemove={readOnly ? undefined : async (file) => {
            await api('DELETE', `/files/${file.id}`).then(() => setSaved({ ...saved, files: saved.files.filter((entry) => entry.id !== file.id) }), (e: Error) => toast(e.message));
            onSaved();
          }} />
          <input ref={picker} type="file" hidden accept="image/*,video/mp4,video/quicktime,video/webm,.pdf,.doc,.docx" onChange={(event) => { const file = event.target.files?.[0]; if (file) upload(file); event.target.value = ''; }} />
          {!readOnly && <button type="button" className="button" disabled={uploading} onClick={() => picker.current?.click()}><Upload size={17} aria-hidden="true" />{uploading ? 'Uploading' : 'Add file'}</button>}
        </>
      )}
    </FormDrawer>
  );
}

export function Files({ files, onRemove }: { files: Assessment['files']; onRemove?: (file: Assessment['files'][number]) => void }) {
  if (files.length === 0) return <p className="lead">No files. Only the club sees them.</p>;
  return (
    <ul className="files">
      {files.map((file) => (
        <li key={file.id}>
          <a href={file.url} target="_blank" rel="noreferrer">{file.name}</a><small>{file.size > 1048576 ? `${(file.size / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`}</small>
          {onRemove && <button type="button" className="icon-button" onClick={() => onRemove(file)} aria-label={`Remove ${file.name}`}><X size={18} aria-hidden="true" /></button>}
        </li>
      ))}
    </ul>
  );
}
