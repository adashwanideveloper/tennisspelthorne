import { useState } from 'react';
import { api, useApi } from '../api';
import { Empty, Filter, PageHead, Pager, SearchBox, useListQuery } from '../components/list';
import { Confirm, FormDrawer, Input, Loading, Problem, Status, TextArea, useToast } from '../components/ui';
import { phone } from '../format';
import type { Coach, Paged } from '../types';

export function Coaches() {
  const { params, set, query } = useListQuery();
  const { data, error, loading, reload } = useApi<Paged<Coach>>(`/coaches${query}`);
  const [editing, setEditing] = useState<Coach | 'new' | null>(null);
  const [switching, setSwitching] = useState<Coach | null>(null);
  const toast = useToast();

  return (
    <>
      <PageHead title="Coaches" sub={data && `${data.meta.total} ${data.meta.total === 1 ? 'coach' : 'coaches'}`}>
        <button className="button primary" onClick={() => setEditing('new')}>Add coach</button>
      </PageHead>
      <div className="filters">
        <SearchBox value={params.get('search') ?? ''} onChange={(search) => set({ search })} placeholder="Name, email, mobile or qualification" />
        <Filter label="Any status" value={params.get('status')} onChange={(status) => set({ status })} options={[['active', 'Active'], ['inactive', 'Deactivated']]} />
      </div>

      {error ? <Problem message={error} retry={reload} /> : !data ? <Loading /> : data.data.length === 0 ? (
        <Empty title="No coaches found" text={params.size ? 'Try a different search or status.' : 'Add your first coach to get started.'} />
      ) : (
        <section className={loading ? 'panel busy' : 'panel'}>
          <table>
            <thead><tr><th>Coach</th><th className="wide">Contact</th><th className="wide">About</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {data.data.map((coach) => (
                <tr key={coach.id}>
                  <td><strong>{coach.name}</strong><small>{coach.code}</small></td>
                  <td className="wide">{coach.email}<small>{phone(coach.mobile)}</small></td>
                  <td className="wide text-cell">{coach.qualification}<small>{coach.bio}</small></td>
                  <td><Status text={coach.status} /></td>
                  <td className="row-actions">
                    <button className="button small" onClick={() => setEditing(coach)} aria-label={`Edit ${coach.name}`}>Edit</button>
                    <button className="button small" onClick={() => setSwitching(coach)} aria-label={`${coach.is_active ? 'Deactivate' : 'Activate'} ${coach.name}`}>{coach.is_active ? 'Deactivate' : 'Activate'}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager meta={data.meta} onPage={(page) => set({ page: String(page) })} />
        </section>
      )}

      {editing && <CoachForm coach={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} onSaved={reload} />}
      {switching && (
        <Confirm
          title={`${switching.is_active ? 'Deactivate' : 'Activate'} ${switching.name}?`}
          text={switching.is_active ? 'The coach can no longer be used for new sessions. Nothing is deleted.' : 'The coach becomes available again.'}
          action={switching.is_active ? 'Deactivate' : 'Activate'}
          danger={switching.is_active}
          onClose={() => setSwitching(null)}
          onConfirm={async () => {
            await api('PATCH', `/coaches/${switching.id}/status`, { is_active: !switching.is_active });
            toast(switching.is_active ? 'Coach deactivated' : 'Coach activated');
            reload();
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
