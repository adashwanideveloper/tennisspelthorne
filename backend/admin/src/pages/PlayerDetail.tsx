import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError, useApi } from '../api';
import { Avatar, Confirm, Icon, Loading, Problem, surface, useToast } from '../components/ui';
import { date, genders, phone } from '../format';
import type { AdminPlayer, PlayerMembership } from '../types';
import { JourneyPanel } from './JourneyPanel';
import { MembershipPanel, PlayerHistory } from './MembershipPanel';
import { PlayerForm } from './PlayerForm';

export function PlayerDetail() {
  const { id } = useParams();
  const { data, error, reload } = useApi<{ data: AdminPlayer }>(`/players/${id}`);
  const plan = useApi<{ data: PlayerMembership }>(`/players/${id}/membership`);
  const [open, setOpen] = useState<'edit' | 'status' | null>(null);
  const [uploading, setUploading] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const toast = useToast();

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const player = data.data;
  const reloadAll = () => {
    reload();
    plan.reload();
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

  return (
    <>
      <Link className="back" to="/players"><Icon name="back" />Players</Link>
      <header className={`player-card ${surface(player.id)}`}>
        <svg className="lines" viewBox="0 0 320 180" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><path d="M60-10v200M60 90h270M210-10v200M262-10v200" /></svg>
        <Avatar name={player.name} id={player.id} photo={player.photo_url} size="large" />
        <div>
          <h1>{player.name}</h1>
          <p>{player.code}</p>
          <p>{player.status}</p>
        </div>
        <div className="actions">
          <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => { const photo = event.target.files?.[0]; if (photo) upload(photo); event.target.value = ''; }} />
          <button className="button" onClick={() => file.current?.click()} disabled={uploading}>{uploading ? 'Uploading' : player.photo_url ? 'Change photo' : 'Add photo'}</button>
          <button className="button" onClick={() => setOpen('status')}>{player.is_active ? 'Deactivate' : 'Activate'}</button>
          <button className="button" onClick={() => setOpen('edit')}>Edit</button>
        </div>
      </header>

      {plan.error && <Problem message={plan.error} retry={plan.reload} />}
      {plan.data && <MembershipPanel player={player} data={plan.data.data} onChange={reloadAll} />}
      <JourneyPanel player={player} onChange={reloadAll} />

      <div className="split even">
        <section className="panel">
          <h2>Player</h2>
          <dl className="facts">
            <div><dt>Age</dt><dd>{player.age} (born {date(player.date_of_birth)})</dd></div>
            <div><dt>Gender</dt><dd>{genders[player.gender]}</dd></div>
            <div><dt>Sport</dt><dd>{player.sport?.name ?? 'Not chosen'}</dd></div>
            <div><dt>Location</dt><dd>{player.location?.name ?? 'Not chosen'}</dd></div>
            <div><dt>Experience</dt><dd>{player.experience ?? 'None given'}</dd></div>
            <div><dt>Joined</dt><dd>{date(player.joined_on)}</dd></div>
            <div><dt>Own app login</dt><dd>{player.has_login ? 'Switched on by the parent' : 'Not switched on'}</dd></div>
            {player.school_year && <div><dt>School year</dt><dd>{player.school_year}</dd></div>}
            {player.legacy_membership_number && <div><dt>Old membership number</dt><dd>{player.legacy_membership_number}</dd></div>}
            {player.notes && <div><dt>Club notes</dt><dd className="text">{player.notes}</dd></div>}
          </dl>
        </section>
        <section className="panel">
          <h2>Contacts</h2>
          <dl className="facts">
            <div><dt>Parent</dt><dd><Link to={`/parents/${player.parent.id}`}>{player.parent.name}</Link><small>{player.parent.code}</small></dd></div>
            <div><dt>Mobile</dt><dd><a href={`tel:${player.parent.mobile}`}>{phone(player.parent.mobile)}</a></dd></div>
            <div><dt>Email</dt><dd><a href={`mailto:${player.parent.email}`}>{player.parent.email}</a></dd></div>
            <div><dt>Emergency contact</dt><dd>{player.emergency_name}{player.emergency_relationship && <small>{player.emergency_relationship}</small>}</dd></div>
            <div><dt>Emergency phone</dt><dd><a href={`tel:${player.emergency_phone}`}>{phone(player.emergency_phone)}</a></dd></div>
          </dl>
        </section>
      </div>

      {plan.data && <PlayerHistory data={plan.data.data} onChange={reloadAll} />}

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
