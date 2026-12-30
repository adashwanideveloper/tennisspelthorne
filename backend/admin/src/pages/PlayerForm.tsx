import { useState } from 'react';
import { api, useApi } from '../api';
import { SearchBox } from '../components/list';
import { FormDrawer, Input, Select, TextArea, useToast } from '../components/ui';
import { genders, phone } from '../format';
import type { AdminPlayer, ListItem, Paged, Parent } from '../types';

/** `parent` is known when adding from a parent's page; otherwise it is picked in the form. */
export function PlayerForm({ player, parent, onClose, onSaved }: { player?: AdminPlayer; parent?: Parent; onClose: () => void; onSaved: (player: AdminPlayer) => void }) {
  const toast = useToast();
  const [chosen, setChosen] = useState<Parent | null>(parent ?? null);
  const sports = useApi<{ data: ListItem[] }>('/sports');
  const locations = useApi<{ data: ListItem[] }>('/locations');

  const options = (list: ListItem[] | undefined, current?: number): [number, string][] =>
    (list ?? []).filter((item) => item.is_active || item.id === current).map((item) => [item.id, item.name]);

  return (
    <FormDrawer
      title={player ? 'Edit player' : 'Add player'}
      save={player ? 'Save changes' : 'Add player'}
      onClose={onClose}
      submit={async (values) => {
        const { data } = await api<{ data: AdminPlayer }>(player ? 'PUT' : 'POST', player ? `/players/${player.id}` : '/players', { ...values, parent_id: chosen?.id });
        toast(player ? 'Changes saved' : `${data.name} added`);
        onSaved(data);
      }}
    >
      {!player && (parent ? <p className="note plain">Adding to {parent.name} ({parent.code})</p> : <ParentPicker value={chosen} onChange={setChosen} />)}
      <div className="pair">
        <Input label="First name" name="first_name" placeholder="Anna" defaultValue={player?.first_name} />
        <Input label="Last name" name="last_name" placeholder="Smith" key={chosen?.id} defaultValue={player?.last_name ?? chosen?.last_name} />
      </div>
      <div className="pair">
        <Input label="Date of birth" name="date_of_birth" type="date" max={new Date().toISOString().slice(0, 10)} defaultValue={player?.date_of_birth} />
        <Select label="Gender" name="gender" placeholder="Choose" defaultValue={player?.gender ?? ''} options={Object.entries(genders)} />
      </div>
      {sports.data && locations.data && (
        <div className="pair">
          <Select label="Sport" name="sport_id" placeholder="Choose" defaultValue={player?.sport?.id ?? ''} options={options(sports.data.data, player?.sport?.id)} />
          <Select label="Location" name="location_id" placeholder="Choose" defaultValue={player?.location?.id ?? ''} options={options(locations.data.data, player?.location?.id)} />
        </div>
      )}
      <Input label="Playing experience" name="experience" placeholder="For example: school club for one year" defaultValue={player?.experience ?? ''} optional />
      <h3>Emergency contact</h3>
      <Input label="Name" name="emergency_name" placeholder="Full name" defaultValue={player?.emergency_name ?? ''} />
      <div className="pair">
        <Input label="Phone" name="emergency_phone" placeholder="07700 900456" type="tel" defaultValue={phone(player?.emergency_phone ?? null)} />
        <Input label="Relationship" name="emergency_relationship" placeholder="Grandparent" defaultValue={player?.emergency_relationship ?? ''} optional />
      </div>
      <h3>Club record</h3>
      <div className="pair">
        <Input label="School year" name="school_year" placeholder="Year 4" defaultValue={player?.school_year ?? ''} optional />
        <Input label="Old membership number" name="legacy_membership_number" placeholder="From the old system" defaultValue={player?.legacy_membership_number ?? ''} optional />
      </div>
      <TextArea label="Club notes" name="notes" placeholder="For example: left-handed, prefers mornings" defaultValue={player?.notes ?? ''} hint="Only the club can see these." optional />
    </FormDrawer>
  );
}

function ParentPicker({ value, onChange }: { value: Parent | null; onChange: (parent: Parent | null) => void }) {
  const [search, setSearch] = useState('');
  const results = useApi<Paged<Parent>>(`/parents?per_page=5&search=${encodeURIComponent(search)}`);

  if (value) {
    return <p className="picked"><span>{value.name}<small>{value.code}</small></span><button type="button" className="button small" onClick={() => onChange(null)}>Change parent</button></p>;
  }

  return (
    <div className="field">
      <label>Parent</label>
      <SearchBox value={search} onChange={setSearch} placeholder="Find the parent by name, email or Parent ID" />
      <ul className="picker">
        {results.data?.data.map((parent) => (
          <li key={parent.id}><button type="button" onClick={() => onChange(parent)}>{parent.name}<small>{parent.code}, {parent.email}</small></button></li>
        ))}
        {results.data?.data.length === 0 && <li className="note">No parent found. Add the parent first.</li>}
      </ul>
    </div>
  );
}
