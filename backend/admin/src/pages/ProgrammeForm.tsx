import { useState } from 'react';
import { api, ApiError } from '../api';
import { Choice, FormDrawer, Input, Select, TextArea, useToast } from '../components/ui';
import { today } from '../format';
import type { Kind, Programme } from '../types';
import { useChoices } from './PlayerPicker';

export const LEVELS: [string, string][] = [['beginner', 'Beginner'], ['improver', 'Improver'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']];
/** A coach who is switched off stays in the list of the classes they already have. */
export const withCurrent = (options: [string, string][], id?: number | null, name?: string | null) => (id && name && !options.some(([key]) => key === String(id)) ? [...options, [String(id), name] as [string, string]] : options);

const HOURS: [string, string][] = [['0', 'Until the start'], ['2', '2 hours before'], ['6', '6 hours before'], ['12', '12 hours before'], ['24', '1 day before'], ['48', '2 days before'], ['72', '3 days before'], ['168', '1 week before']];

export function ProgrammeForm({ programme, onClose, onSaved }: { programme?: Programme; onClose: () => void; onSaved: (programme: Programme) => void }) {
  const toast = useToast();
  const choices = useChoices();
  const [openTo, setOpenTo] = useState(programme?.open_to ?? 'members');
  const [kind, setKind] = useState<Kind>(programme?.kind ?? 'trial');
  const [weekly, setWeekly] = useState(programme?.weekly ?? true);
  const hours = (value: number | undefined) => (value === undefined || HOURS.some(([key]) => key === String(value)) ? HOURS : [...HOURS, [String(value), `${value} hours before`] as [string, string]]);

  if (!choices.ready) return null;

  return (
    <FormDrawer
      title={programme ? `Edit ${programme.name}` : 'Add class or trial'}
      save={programme ? 'Save changes' : 'Add to the calendar'}
      onClose={onClose}
      submit={async ({ price, repeats, ...values }) => {
        if (price && !/^\d+(\.\d{1,2})?$/.test(price)) throw new ApiError('Please check the highlighted fields.', 422, { price: 'Enter a price such as 10 or 7.50.' });
        const body = { open_to: 'all', ...values, weekly: repeats === 'weekly', price_pence: price ? Math.round(Number(price) * 100) : 0 };
        const { data } = await api<{ data: Programme }>(programme ? 'PUT' : 'POST', programme ? `/programmes/${programme.id}` : '/programmes', body);
        toast(programme ? 'Changes saved' : `${data.name} is in the calendar`);
        onSaved(data);
      }}
    >
      <Choice label="What is it?" name="kind" value={kind} onChange={(value) => setKind(value as Kind)} options={[['trial', 'Beginner trial'], ['class', 'Class']]} />
      <Input label="Name" name="name" placeholder={kind === 'trial' ? 'Junior Trial' : 'Junior Beginners'} defaultValue={programme?.name} maxLength={120} />
      <TextArea label="Description" name="description" placeholder="What happens, and what to bring" defaultValue={programme?.description ?? ''} hint="Parents read this in the app." maxLength={1000} optional />
      <div className="pair">
        <Select label="Sport" name="sport_id" defaultValue={programme?.sport_id ?? ''} options={choices.sports} placeholder="Choose" />
        <Select label="Level" name="level" defaultValue={programme?.level ?? 'beginner'} options={LEVELS} />
      </div>
      <Select label="Location" name="location_id" defaultValue={programme?.location_id ?? ''} options={choices.locations} placeholder="Choose" />
      <Select label="Coach" name="coach_id" defaultValue={programme?.coach_id ?? ''} options={withCurrent(choices.coaches, programme?.coach_id, programme?.coach)} placeholder="Not decided yet" optional />

      <h3>When</h3>
      <Choice label="How often?" name="repeats" value={weekly ? 'weekly' : 'once'} onChange={(value) => setWeekly(value === 'weekly')} options={[['weekly', 'Every week'], ['once', 'One time']]} />
      <div className="pair">
        <Input label={weekly ? 'First day' : 'Day'} name="starts_on" type="date" min={programme ? undefined : today()} defaultValue={programme?.starts_on} hint={weekly ? 'The class is always on this weekday.' : undefined} />
        {weekly && <Input label="Last day" name="ends_on" type="date" defaultValue={programme?.ends_on ?? ''} hint="Empty: goes on until you stop it." optional />}
      </div>
      <div className="pair">
        <Input label="Start time" name="start_time" type="time" defaultValue={programme?.start_time} />
        <Input label="Length in minutes" name="duration_minutes" type="number" min={15} max={480} placeholder="60" defaultValue={programme?.duration_minutes ?? 60} />
      </div>

      <h3>Who and how many</h3>
      <div className="pair">
        <Input label="Youngest age" name="age_min" type="number" min={2} max={99} placeholder="7" defaultValue={programme?.age_min} />
        <Input label="Oldest age" name="age_max" type="number" min={2} max={99} placeholder="12" defaultValue={programme?.age_max} hint="99 means no limit." />
      </div>
      <div className="pair">
        <Input label="Places" name="capacity" type="number" min={1} max={200} placeholder="10" defaultValue={programme?.capacity} />
        {kind === 'class' && <Select label="Who can book" name="open_to" value={openTo} onChange={(event) => setOpenTo(event.target.value as Programme['open_to'])} options={[['members', 'Active members'], ['all', 'Everyone']]} />}
      </div>
      {kind === 'trial' && (
        <div className="pair">
          <Input label="Free places" name="free_places" type="number" min={0} max={200} placeholder="5" defaultValue={programme ? (programme.free_places ?? '') : 5} hint="On each date. Empty: all are free." optional />
          <Input label="Price after that" name="price" inputMode="decimal" placeholder="10.00" defaultValue={programme?.price_pence ? (programme.price_pence / 100).toFixed(2) : ''} hint="In pounds. Paid online or at the club." optional />
        </div>
      )}
      {kind === 'class' && openTo === 'all' && (
        <Input label="Price for guests" name="price" inputMode="decimal" placeholder="8.00" defaultValue={programme?.price_pence ? (programme.price_pence / 100).toFixed(2) : ''} hint="In pounds for each session. Members pay nothing. Empty: free for everyone." optional />
      )}
      <h3>Booking rules for parents</h3>
      <div className="pair">
        <Select label="Book" name="booking_hours" defaultValue={programme?.booking_hours ?? 2} options={hours(programme?.booking_hours)} />
        <Select label="Cancel or move" name="cancel_hours" defaultValue={programme?.cancel_hours ?? 24} options={hours(programme?.cancel_hours)} />
      </div>
    </FormDrawer>
  );
}
