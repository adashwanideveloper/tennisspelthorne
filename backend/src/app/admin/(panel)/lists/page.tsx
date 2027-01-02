'use client';

import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { useAccess } from '@/admin/access';
import { api, useApi } from '@/admin/api';
import { count, PageHead } from '@/admin/list';
import { FormDrawer, Input, Loading, Problem, Status, useToast } from '@/admin/ui';
import { wholePostcode } from '@/shared/format';
import type { ListItem } from '@/shared/types';

export default function Lists() {
  return (
    <>
      <PageHead title="Sports and locations" sub="Parents choose from these when they add a child" />
      <div className="columns even">
        <List path="/sports" title="Sports" single="sport" />
        <List path="/locations" title="Training locations" single="location" />
      </div>
    </>
  );
}

function List({ path, title, single }: { path: '/sports' | '/locations'; title: string; single: string }) {
  const { data, error, reload } = useApi<{ data: ListItem[] }>(path);
  const [editing, setEditing] = useState<ListItem | 'new' | null>(null);
  const { may } = useAccess();
  const toast = useToast();
  const canEdit = may('lists', true);
  const item = editing === 'new' || !editing ? undefined : editing;

  return (
    <section className="panel">
      <div className="panel-head"><h2>{title}</h2>{canEdit && <button className="button small" onClick={() => setEditing('new')}><Plus size={16} aria-hidden="true" />Add {single}</button>}</div>
      {error ? <Problem message={error} retry={reload} /> : !data ? <Loading /> : (
        <ul className="rows">
          {data.data.map((entry) => (
            <li key={entry.id}>
              <span>{entry.name}<small>{[entry.address && wholePostcode(entry.address), count(entry.players_count, 'player')].filter(Boolean).join(', ')}</small></span>
              {!entry.is_active && <Status text="Switched off" />}
              {canEdit && <button className="icon-button" onClick={() => setEditing(entry)} aria-label={`Edit ${entry.name}`} title="Edit"><Pencil size={18} aria-hidden="true" /></button>}
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <FormDrawer
          title={item ? `Edit ${single}` : `Add ${single}`}
          save={item ? 'Save changes' : `Add ${single}`}
          onClose={() => setEditing(null)}
          submit={async (values) => {
            await api(item ? 'PUT' : 'POST', item ? `${path}/${item.id}` : path, { ...values, is_active: values.is_active === 'on' });
            toast(item ? 'Changes saved' : 'Added to the list');
            reload();
          }}
        >
          <Input label="Name" name="name" placeholder={path === '/sports' ? 'Tennis' : 'Fordbridge Park'} defaultValue={item?.name} />
          {path === '/locations' && <Input label="Address" name="address" placeholder="Street, town and postcode" defaultValue={item?.address ?? ''} optional />}
          <label className="check"><input type="checkbox" name="is_active" defaultChecked={item?.is_active ?? true} /> Show in the app</label>
        </FormDrawer>
      )}
    </section>
  );
}
