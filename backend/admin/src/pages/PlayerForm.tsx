import { useState } from 'react';
import { api, useApi } from '../api';
import { useChoices, withCurrent } from '../choices';
import { SearchBox } from '../components/list';
import { Avatar, Email, FormDrawer, Input, Select, TextArea, useToast } from '../components/ui';
import { genders, phone } from '../format';
import type { AdminPlayer, Paged, Parent } from '../types';

/** `parent` is known when adding from a parent's page; otherwise it is picked in the form. */
export function PlayerForm({ player, parent, onClose, onSaved }: { player?: AdminPlayer; parent?: Parent; onClose: () => void; onSaved: (player: AdminPlayer) => void }) {
  const toast = useToast();
  const [chosen, setChosen] = useState<Parent | null>(parent ?? null);
  const choices = useChoices();

  if (!choices.ready) return null;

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
      {!player && (parent ? <div className="picked"><Avatar name={parent.name} id={parent.id} /><span>{parent.name}<small>{parent.code}</small></span></div> : <ParentPicker value={chosen} onChange={setChosen} />)}
      <div className="pair">
        <Input label="First name" name="first_name" placeholder="Anna" defaultValue={player?.first_name} />
        <Input label="Last name" name="last_name" placeholder="Smith" key={chosen?.id} defaultValue={player?.last_name ?? chosen?.last_name} />
      </div>
      <div className="pair">
        <Input label="Date of birth" name="date_of_birth" type="date" max={new Date().toISOString().slice(0, 10)} defaultValue={player?.date_of_birth} />
        <Select label="Gender" name="gender" placeholder="Choose" defaultValue={player?.gender ?? ''} options={Object.entries(genders)} />
      </div>
      <div className="pair long">
        <Select label="Sport" name="sport_id" placeholder="Choose" defaultValue={player?.sport?.id ?? ''} options={withCurrent(choices.sports, player?.sport?.id, player?.sport?.name)} />
        <Select label="Location" name="location_id" placeholder="Choose" defaultValue={player?.location?.id ?? ''} options={withCurrent(choices.locations, player?.location?.id, player?.location?.name)} />
      </div>
      <Input label="Playing experience" name="experience" placeholder="For example: school club for one year" defaultValue={player?.experience ?? ''} optional />
      <h3>Emergency contact</h3>
      <Input label="Name" name="emergency_name" placeholder="Full name" defaultValue={player?.emergency_name ?? ''} />
      <div className="pair">
        <Input label="Phone" name="emergency_phone" placeholder="07700 900456" type="tel" defaultValue={phone(player?.emergency_phone ?? null)} />
        <Input label="Relationship" name="emergency_relationship" placeholder="Grandparent" defaultValue={player?.emergency_relationship ?? ''} optional />
      </div>
      <h3>Club record</h3>
      <div className="pair long">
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
    return <div className="picked"><Avatar name={value.name} id={value.id} /><span>{value.name}<small>{value.code}</small></span><button type="button" className="button small" onClick={() => onChange(null)}>Change</button></div>;
  }

  return (
    <div className="field">
      <label>Parent</label>
      <SearchBox value={search} onChange={setSearch} placeholder="Name, email or Parent ID" />
      <ul className="picker">
        {results.data?.data.map((parent) => (
          <li key={parent.id}><button type="button" onClick={() => onChange(parent)}><Avatar name={parent.name} id={parent.id} /><span>{parent.name}<small>{parent.code}, <Email address={parent.email} /></small></span></button></li>
        ))}
        {results.data?.data.length === 0 && <li className="note">No parent found. Add the parent first.</li>}
      </ul>
    </div>
  );
}
