'use client';

import { ChevronRight, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { ParentForm } from '@/admin/ParentForm';
import { PlayerForm } from '@/admin/PlayerForm';
import { useAccess } from '@/admin/access';
import { api, useApi } from '@/admin/api';
import { Facts, PageHead } from '@/admin/list';
import { Avatar, Confirm, Email, Loading, Menu, Problem, Status, useToast } from '@/admin/ui';
import { date, phone } from '@/shared/format';
import type { Parent } from '@/shared/types';

export default function ParentDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload } = useApi<{ data: Required<Parent> }>(`/parents/${id}`);
  const [open, setOpen] = useState<'edit' | 'status' | 'child' | 'delete' | null>(null);
  const { me, may } = useAccess();
  const router = useRouter();
  const toast = useToast();

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const parent = data.data;
  const address = [parent.address_line_1, parent.address_line_2, parent.town, parent.county, parent.postcode].filter(Boolean);
  const canEdit = may('people', true);

  return (
    <>
      <PageHead title={parent.name} back={['/admin/parents', 'Parents']} sub={<>{parent.code} <Status text={parent.status} /></>}>
        {canEdit && <button className="button primary" onClick={() => setOpen('edit')}><Pencil size={17} aria-hidden="true" />Edit</button>}
        <Menu label="More actions" className="icon-button framed" actions={[
          canEdit && { label: parent.is_active ? 'Deactivate' : 'Activate', icon: Power, onSelect: () => setOpen('status') },
          me.is_full && { label: 'Delete this family', icon: Trash2, danger: true, onSelect: () => setOpen('delete') },
        ]} />
      </PageHead>

      <div className="columns even">
        <section className="panel">
          <div className="panel-head"><h2>Children</h2>{canEdit && <button className="button small" onClick={() => setOpen('child')}><Plus size={16} aria-hidden="true" />Add child</button>}</div>
          {parent.players.length === 0 ? <p className="note">No children on this account yet.</p> : (
            <ul className="rows links">
              {parent.players.map((player) => (
                <li key={player.id}>
                  <Link href={`/admin/players/${player.id}`}>
                    <Avatar name={player.name} id={player.id} photo={player.photo_url} />
                    <span>{player.name}<small>{player.code}, {`age\u00a0${player.age}`}</small></span>
                    <Status text={player.status} />
                    <ChevronRight size={18} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          <div className="panel-head"><h2>Details</h2></div>
          <Facts items={[
            ['Email', <Email address={parent.email} link />],
            ['Mobile', <a href={`tel:${parent.mobile}`}>{phone(parent.mobile)}</a>],
            parent.telephone && ['Telephone', <a href={`tel:${parent.telephone}`}>{phone(parent.telephone)}</a>],
            ['Address', address.length ? address.map((line) => <span className="line" key={line}>{line}</span>) : 'Not given'],
            ['Joined', date(parent.joined_on)],
            ['Last login', parent.last_login_at ? date(parent.last_login_at) : 'Not yet'],
            parent.notes && ['Club notes', <span className="text">{parent.notes}</span>],
          ]} />
        </section>
      </div>

      {open === 'edit' && <ParentForm parent={parent} onClose={() => setOpen(null)} onSaved={reload} />}
      {open === 'child' && <PlayerForm parent={parent} onClose={() => setOpen(null)} onSaved={(player) => router.push(`/admin/players/${player.id}`)} />}
      {open === 'delete' && (
        <Confirm
          title={`Delete ${parent.name} and all their children?`}
          text="Only do this when the family asks for it. Their profiles, photos and logins are deleted for good. This cannot be undone."
          action="Delete for good"
          danger
          onClose={() => setOpen(null)}
          onConfirm={async () => {
            await api('DELETE', `/parents/${parent.id}`);
            toast(`${parent.name} deleted`);
            router.replace('/admin/parents');
          }}
        />
      )}
      {open === 'status' && (
        <Confirm
          title={parent.is_active ? `Deactivate ${parent.name}?` : `Activate ${parent.name}?`}
          text={parent.is_active ? 'They and their children will be logged out and cannot log in. Nothing is deleted.' : 'They will be able to log in again.'}
          action={parent.is_active ? 'Deactivate' : 'Activate'}
          danger={parent.is_active}
          onClose={() => setOpen(null)}
          onConfirm={async () => {
            await api('PATCH', `/parents/${parent.id}/status`, { is_active: !parent.is_active });
            toast(parent.is_active ? 'Parent deactivated' : 'Parent activated');
            reload();
          }}
        />
      )}
    </>
  );
}
