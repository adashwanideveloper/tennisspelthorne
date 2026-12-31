import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, useApi } from '../api';
import { PageHead } from '../components/list';
import { Avatar, Confirm, Icon, Loading, Problem, Status, useToast } from '../components/ui';
import { date, phone } from '../format';
import type { Parent } from '../types';
import { ParentForm } from './ParentForm';
import { PlayerForm } from './PlayerForm';

export function ParentDetail() {
  const { id } = useParams();
  const { data, error, reload } = useApi<{ data: Parent }>(`/parents/${id}`);
  const [open, setOpen] = useState<'edit' | 'status' | 'child' | 'delete' | null>(null);
  const navigate = useNavigate();
  const toast = useToast();

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const parent = data.data;
  const address = [parent.address_line_1, parent.address_line_2, parent.town, parent.county, parent.postcode].filter(Boolean);

  return (
    <>
      <Link className="back" to="/parents"><Icon name="back" />Parents</Link>
      <PageHead title={parent.name} sub={<>{parent.code} <Status text={parent.status} /></>}>
        <button className="button" onClick={() => setOpen('status')}>{parent.is_active ? 'Deactivate' : 'Activate'}</button>
        <button className="button primary" onClick={() => setOpen('edit')}>Edit</button>
      </PageHead>

      <div className="split even">
        <section className="panel">
          <div className="panel-head"><h2>Children</h2><button className="button small" onClick={() => setOpen('child')}>Add child</button></div>
          {parent.players.length === 0 && <p className="note">No children on this account yet.</p>}
          <ul className="rows">
            {parent.players.map((player) => (
              <li key={player.id}>
                <Link className="person" to={`/players/${player.id}`}>
                  <Avatar name={player.name} id={player.id} photo={player.photo_url} />
                  <span>{player.name}<small>{player.code}, age {player.age}</small></span>
                </Link>
                <Status text={player.status} />
              </li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <h2>Details</h2>
          <dl className="facts">
            <div><dt>Email</dt><dd><a href={`mailto:${parent.email}`}>{parent.email}</a></dd></div>
            <div><dt>Mobile</dt><dd><a href={`tel:${parent.mobile}`}>{phone(parent.mobile)}</a></dd></div>
            {parent.telephone && <div><dt>Telephone</dt><dd><a href={`tel:${parent.telephone}`}>{phone(parent.telephone)}</a></dd></div>}
            <div><dt>Address</dt><dd>{address.length ? address.map((line) => <span className="line" key={line}>{line}</span>) : 'Not given'}</dd></div>
            <div><dt>Joined</dt><dd>{date(parent.joined_on)}</dd></div>
            <div><dt>Last login</dt><dd>{parent.last_login_at ? date(parent.last_login_at) : 'Not yet'}</dd></div>
            {parent.notes && <div><dt>Club notes</dt><dd className="text">{parent.notes}</dd></div>}
          </dl>
          <button className="link danger" onClick={() => setOpen('delete')}>Delete this family</button>
        </section>
      </div>

      {open === 'edit' && <ParentForm parent={parent} onClose={() => setOpen(null)} onSaved={reload} />}
      {open === 'child' && <PlayerForm parent={parent} onClose={() => setOpen(null)} onSaved={(player) => navigate(`/players/${player.id}`)} />}
      {open === 'delete' && (
        <Confirm
          title={`Delete ${parent.name} and all their children?`}
          text="Only do this when the family asks for it. Profiles, bookings, results and memberships are deleted for good, and cards are no longer charged. The records of their payments stay. This cannot be undone."
          action="Delete for good"
          danger
          onClose={() => setOpen(null)}
          onConfirm={async () => {
            await api('DELETE', `/parents/${parent.id}`);
            toast(`${parent.name} deleted`);
            navigate('/parents', { replace: true });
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
