'use client';

import { Camera, Pencil, Power } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useRef, useState } from 'react';
import { PlayerForm } from '@/admin/PlayerForm';
import { useAccess } from '@/admin/access';
import { api, ApiError, useApi } from '@/admin/api';
import { Facts, join, PageHead } from '@/admin/list';
import { Avatar, Confirm, Email, Loading, Menu, Problem, Status, useToast } from '@/admin/ui';
import { date, genders, phone } from '@/shared/format';
import type { AdminPlayer } from '@/shared/types';

export default function PlayerDetail() {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload } = useApi<{ data: AdminPlayer }>(`/players/${id}`);
  const { may } = useAccess();
  const [open, setOpen] = useState<'edit' | 'status' | null>(null);
  const [uploading, setUploading] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const toast = useToast();

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const player = data.data;
  const canEdit = may('people', true);
  const upload = async (photo: File) => {
    const form = new FormData();
    form.append('photo', photo);
    setUploading(true);
    try {
      await api('POST', `/players/${player.id}/photo`, form);
      toast('Photo saved');
      reload();
    } catch (e) {
      toast((e as ApiError).fields?.photo ?? (e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <div className="person-head">
        <Avatar name={player.name} id={player.id} photo={player.photo_url} size="large" />
        <PageHead title={player.name} back={['/admin/players', 'Players']} sub={<>{player.code} <Status text={player.status} /><span>{join(`Age ${player.age}`, player.sport?.name, player.location?.name)}</span></>}>
          {canEdit && <button className="button primary" onClick={() => setOpen('edit')}><Pencil size={17} aria-hidden="true" />Edit</button>}
          <Menu label="More actions" className="icon-button framed" actions={[
            canEdit && { label: uploading ? 'Uploading' : player.photo_url ? 'Change photo' : 'Add photo', icon: Camera, onSelect: () => file.current?.click() },
            canEdit && { label: player.is_active ? 'Deactivate' : 'Activate', icon: Power, danger: player.is_active, onSelect: () => setOpen('status') },
          ]} />
          <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => { const photo = event.target.files?.[0]; if (photo) upload(photo); event.target.value = ''; }} />
        </PageHead>
      </div>

      <div className="columns even">
        <section className="panel">
          <div className="panel-head"><h2>Player</h2></div>
          <Facts items={[
            ['Born', date(player.date_of_birth)],
            ['Gender', genders[player.gender]],
            ['Experience', player.experience ?? 'None given'],
            ['Joined', date(player.joined_on)],
            ['Own app login', player.has_login ? 'Switched on by the parent' : 'Not switched on'],
            player.school_year && ['School year', player.school_year],
            player.legacy_membership_number && ['Old number', player.legacy_membership_number],
            player.notes && ['Club notes', <span className="text">{player.notes}</span>],
          ]} />
        </section>
        <section className="panel">
          <div className="panel-head"><h2>Contacts</h2></div>
          <Facts items={[
            ['Parent', <Link href={`/admin/parents/${player.parent.id}`}>{player.parent.name}</Link>, player.parent.code],
            ['Mobile', <a href={`tel:${player.parent.mobile}`}>{phone(player.parent.mobile)}</a>],
            player.parent.email && ['Email', <Email address={player.parent.email} link />],
            ['Emergency', player.emergency_name, player.emergency_relationship],
            ['Emergency phone', <a href={`tel:${player.emergency_phone}`}>{phone(player.emergency_phone)}</a>],
          ]} />
        </section>
      </div>

      {open === 'edit' && <PlayerForm player={player} onClose={() => setOpen(null)} onSaved={reload} />}
      {open === 'status' && (
        <Confirm
          title={player.is_active ? `Deactivate ${player.name}?` : `Activate ${player.name}?`}
          text={player.is_active ? 'Their own login stops working. The parent keeps access and nothing is deleted.' : 'The player becomes active again.'}
          action={player.is_active ? 'Deactivate' : 'Activate'}
          danger={player.is_active}
          onClose={() => setOpen(null)}
          onConfirm={async () => {
            await api('PATCH', `/players/${player.id}/status`, { is_active: !player.is_active });
            toast(player.is_active ? 'Player deactivated' : 'Player activated');
            reload();
          }}
        />
      )}
    </>
  );
}
