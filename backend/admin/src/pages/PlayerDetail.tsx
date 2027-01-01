import { Camera, Pencil, Power } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAccess } from '../access';
import { api, ApiError, useApi } from '../api';
import { Facts, join, PageHead } from '../components/list';
import { Avatar, Confirm, Email, Loading, Menu, Problem, Status, useToast } from '../components/ui';
import { date, genders, phone } from '../format';
import type { AdminPlayer, PlayerMembership } from '../types';
import { JourneyPanel } from './JourneyPanel';
import { MembershipPanel, PlayerHistory } from './MembershipPanel';
import { PlayerForm } from './PlayerForm';

export function PlayerDetail() {
  const { id } = useParams();
  const { data, error, reload } = useApi<{ data: AdminPlayer }>(`/players/${id}`);
  const { may } = useAccess();
  const [version, setVersion] = useState(0);
  const [open, setOpen] = useState<'edit' | 'status' | null>(null);
  const [uploading, setUploading] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const toast = useToast();

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const player = data.data;
  const canEdit = may('people', true);
  // The plan, the journey and the lists belong together: when one changes, all of them load again.
  const reloadAll = () => {
    reload();
    setVersion((current) => current + 1);
  };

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

  const facts = (
    <>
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
          ['Parent', <Link to={`/parents/${player.parent.id}`}>{player.parent.name}</Link>, player.parent.code],
          ['Mobile', <a href={`tel:${player.parent.mobile}`}>{phone(player.parent.mobile)}</a>],
          player.parent.email && ['Email', <Email address={player.parent.email} link />],
          ['Emergency', player.emergency_name, player.emergency_relationship],
          ['Emergency phone', <a href={`tel:${player.emergency_phone}`}>{phone(player.emergency_phone)}</a>],
        ]} />
      </section>
    </>
  );

  return (
    <>
      <div className="person-head">
        <Avatar name={player.name} id={player.id} photo={player.photo_url} size="large" />
        <PageHead title={player.name} back={['/players', 'Players']} sub={<>{player.code} <Status text={player.status} /><span>{join(`Age ${player.age}`, player.sport?.name, player.location?.name)}</span></>}>
          {canEdit && <button className="button primary" onClick={() => setOpen('edit')}><Pencil size={17} aria-hidden="true" />Edit</button>}
          <Menu label="More actions" className="icon-button framed" actions={[
            canEdit && { label: uploading ? 'Uploading' : player.photo_url ? 'Change photo' : 'Add photo', icon: Camera, onSelect: () => file.current?.click() },
            canEdit && { label: player.is_active ? 'Deactivate' : 'Activate', icon: Power, danger: player.is_active, onSelect: () => setOpen('status') },
          ]} />
          <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => { const photo = event.target.files?.[0]; if (photo) upload(photo); event.target.value = ''; }} />
        </PageHead>
      </div>

      {may('members') || may('bookings') ? (
        <div className="columns">
          <div className="stack">
            {may('members') ? <PlanAndHistory key={player.id} player={player} version={version} onChange={reloadAll} /> : <JourneyPanel player={player} version={version} onChange={reloadAll} />}
          </div>
          <div className="stack">{facts}</div>
        </div>
      ) : <div className="columns even">{facts}</div>}

      {open === 'edit' && <PlayerForm player={player} onClose={() => setOpen(null)} onSaved={reload} />}
      {open === 'status' && (
        <Confirm
          title={player.is_active ? `Deactivate ${player.name}?` : `Activate ${player.name}?`}
          text={player.is_active ? 'Their own login stops working. Their coming bookings are cancelled. The parent keeps access and nothing is deleted.' : 'The player becomes active again.'}
          action={player.is_active ? 'Deactivate' : 'Activate'}
          danger={player.is_active}
          onClose={() => setOpen(null)}
          onConfirm={async () => {
            await api('PATCH', `/players/${player.id}/status`, { is_active: !player.is_active });
            toast(player.is_active ? 'Player deactivated' : 'Player activated');
            reloadAll();
          }}
        />
      )}
    </>
  );
}

/** Everything about the membership of the player, for roles that include members. */
function PlanAndHistory({ player, version, onChange }: { player: AdminPlayer; version: number; onChange: () => void }) {
  const { data, error, reload } = useApi<{ data: PlayerMembership }>(`/players/${player.id}/membership`, version);
  const { may } = useAccess();

  return (
    <>
      {error ? <Problem message={error} retry={reload} /> : data && <MembershipPanel player={player} data={data.data} onChange={onChange} />}
      {may('bookings') && <JourneyPanel player={player} version={version} onChange={onChange} />}
      {data && <PlayerHistory data={data.data} onChange={onChange} />}
    </>
  );
}
