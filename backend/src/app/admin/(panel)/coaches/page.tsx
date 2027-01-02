'use client';

import { Pencil, Plus, Power } from 'lucide-react';
import { useState } from 'react';
import { useAccess } from '@/admin/access';
import { api, useApi } from '@/admin/api';
import { count, Filter, Filters, PagedTable, PageHead, useListQuery } from '@/admin/list';
import { Avatar, Confirm, Email, FormDrawer, Input, Menu, Status, TextArea, useToast } from '@/admin/ui';
import { phone } from '@/shared/format';
import type { Coach, Paged } from '@/shared/types';

export default function Coaches() {
  const list = useListQuery();
  const { params, set, query } = list;
  const coaches = useApi<Paged<Coach>>(`/coaches${query}`);
  const [editing, setEditing] = useState<Coach | 'new' | null>(null);
  const [switching, setSwitching] = useState<Coach | null>(null);
  const { may } = useAccess();
  const toast = useToast();
  const canEdit = may('coaches', true);
  const total = coaches.data?.meta.total;

  return (
    <>
      <PageHead title="Coaches" sub={total !== undefined && count(total, 'coach', 'coaches')}>
        {canEdit && <button className="button primary" onClick={() => setEditing('new')}><Plus size={18} aria-hidden="true" />Add coach</button>}
      </PageHead>
      <Filters list={list} search="Name, email or qualification">
        <Filter label="Any status" value={params.get('status')} onChange={(status) => set({ status })} options={[['active', 'Active'], ['inactive', 'Deactivated']]} />
      </Filters>
      <PagedTable
        list={coaches}
        onPage={(page) => set({ page })}
        empty={['No coaches found', params.size ? 'Try a different search or status.' : 'Add your first coach to get started.']}
        onOpen={canEdit ? setEditing : undefined}
        columns={[
          { head: 'Coach', kind: 'main', cell: (coach) => <><Avatar name={coach.name} id={coach.id} /><span>{coach.name}<small>{coach.code}</small></span></> },
          { head: 'Contact', cell: (coach) => <><Email address={coach.email} /><small>{phone(coach.mobile)}</small></> },
          { head: 'Qualification', cell: (coach) => coach.qualification },
          { head: 'About', room: 'much', cell: (coach) => coach.bio && <small className="about">{coach.bio}</small> },
          { head: 'Status', kind: 'status', cell: (coach) => <Status text={coach.status} /> },
          canEdit && { head: 'Actions', kind: 'actions', cell: (coach) => <Menu label={`Actions for ${coach.name}`} actions={[{ label: 'Edit', icon: Pencil, onSelect: () => setEditing(coach) }, { label: coach.is_active ? 'Deactivate' : 'Activate', icon: Power, danger: coach.is_active, onSelect: () => setSwitching(coach) }]} /> },
        ]}
      />

      {editing && <CoachForm coach={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSaved={coaches.reload} />}
      {switching && (
        <Confirm
          title={`${switching.is_active ? 'Deactivate' : 'Activate'} ${switching.name}?`}
          text={switching.is_active ? 'The coach can no longer log in. Nothing is deleted.' : 'The coach becomes available again.'}
          action={switching.is_active ? 'Deactivate' : 'Activate'}
          danger={switching.is_active}
          onClose={() => setSwitching(null)}
          onConfirm={async () => {
            await api('PATCH', `/coaches/${switching.id}/status`, { is_active: !switching.is_active });
            toast(switching.is_active ? 'Coach deactivated' : 'Coach activated');
            coaches.reload();
          }}
        />
      )}
    </>
  );
}

function CoachForm({ coach, onClose, onSaved }: { coach?: Coach; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  return (
    <FormDrawer
      title={coach ? 'Edit coach' : 'Add coach'}
      save={coach ? 'Save changes' : 'Add coach'}
      onClose={onClose}
      submit={async (values) => {
        await api(coach ? 'PUT' : 'POST', coach ? `/coaches/${coach.id}` : '/coaches', { ...values, send_invite: values.send_invite === 'on' });
        toast(coach ? 'Changes saved' : 'Coach added');
        onSaved();
      }}
    >
      <div className="pair">
        <Input label="First name" name="first_name" placeholder="Anna" defaultValue={coach?.first_name} />
        <Input label="Last name" name="last_name" placeholder="Smith" defaultValue={coach?.last_name} />
      </div>
      <Input label="Email" name="email" placeholder="name@example.com" type="email" defaultValue={coach?.email} />
      <Input label="Mobile" name="mobile" placeholder="07700 900123" type="tel" defaultValue={phone(coach?.mobile ?? null)} />
      <Input label="Qualification" name="qualification" placeholder="For example: LTA Level 3" defaultValue={coach?.qualification ?? ''} optional />
      <TextArea label="About" name="bio" placeholder="A few words about experience and style" defaultValue={coach?.bio ?? ''} hint="For the club." optional />
      <label className="check"><input type="checkbox" name="send_invite" defaultChecked={!coach} /> Email them how to set a password and log in to the app</label>
    </FormDrawer>
  );
}
