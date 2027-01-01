import { KeyRound, Pencil, Plus, Power, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useAccess, type Level, type Section } from '../access';
import { api, useApi } from '../api';
import { count, PageHead, Table, useListQuery } from '../components/list';
import { Avatar, Confirm, CopyText, Email, FormDrawer, Input, Loading, Menu, Problem, Select, Status, useToast } from '../components/ui';
import { moment } from '../format';

type Role = { id: number; name: string; is_full: boolean; users_count: number; access: Partial<Record<Section, Level>> };
/** One part of the Admin Panel, with what "see" and "change" include there. null: that level makes no sense. */
type Part = { key: Section; group: string; label: string; see: string | null; change: string | null };
type NewLogin = { name: string; email: string; password: string };
type Member = { id: number; first_name: string; last_name: string; name: string; email: string; is_active: boolean; staff_role_id: number | null; role: string; is_full: boolean; last_login_at: string | null };

/** Who can log in to the Admin Panel, and what each role sees and changes. Only for Admins with full access. */
export function Team() {
  const { params, set } = useListQuery();
  const tab = params.get('tab') === 'roles' ? 'roles' : 'users';
  const team = useApi<{ data: Member[] }>('/team');
  const roles = useApi<{ data: { roles: Role[]; sections: Part[] } }>('/roles');
  const [member, setMember] = useState<Member | 'new' | null>(null);
  const [role, setRole] = useState<Role | 'new' | null>(null);
  const [login, setLogin] = useState<NewLogin | null>(null);
  const reload = () => {
    team.reload();
    roles.reload();
  };
  const problem = team.error ?? roles.error;

  if (!team.data || !roles.data) return problem ? <Problem message={problem} retry={reload} /> : <Loading />;

  return (
    <>
      <PageHead title="Team and roles" sub="Who can log in here, and what they can see and change">
        {tab === 'users'
          ? <button className="button primary" onClick={() => setMember('new')}><Plus size={18} aria-hidden="true" />Add user</button>
          : <button className="button primary" onClick={() => setRole('new')}><Plus size={18} aria-hidden="true" />Add role</button>}
      </PageHead>
      <div className="tabs" role="group" aria-label="Team and roles">
        <button aria-pressed={tab === 'users'} onClick={() => set({ tab: null })}>Users<b>{team.data.data.length}</b></button>
        <button aria-pressed={tab === 'roles'} onClick={() => set({ tab: 'roles' })}>Roles<b>{roles.data.data.roles.length}</b></button>
      </div>

      {tab === 'users'
        ? <Users members={team.data.data} onEdit={setMember} onChanged={reload} />
        : <Roles roles={roles.data.data.roles} parts={roles.data.data.sections} onEdit={setRole} onChanged={reload} />}

      {member && <UserForm member={member === 'new' ? null : member} roles={roles.data.data.roles} onClose={() => setMember(null)} onSaved={(made) => { setLogin(made); reload(); }} />}
      {role && <RoleForm role={role === 'new' ? null : role} parts={roles.data.data.sections} onClose={() => setRole(null)} onSaved={reload} />}
      {login && (
        <FormDrawer title={`The login of ${login.name}`} onClose={() => setLogin(null)}>
          <p className="lead">Send these details to {login.name}. The password is shown only now. It can be changed after the login, in the menu at the top right.</p>
          <CopyText label="login details" text={`${location.origin}/admin/\nEmail: ${login.email}\nPassword: ${login.password}`} />
        </FormDrawer>
      )}
    </>
  );
}

/* ---------- Users ---------- */

function Users({ members, onEdit, onChanged }: { members: Member[]; onEdit: (member: Member) => void; onChanged: () => void }) {
  const [asking, setAsking] = useState<{ member: Member; what: 'status' | 'delete' } | null>(null);
  const { me } = useAccess();
  const toast = useToast();

  return (
    <section className="panel">
      <Table
        rows={members}
        onOpen={onEdit}
        columns={[
          { head: 'Name', kind: 'main', cell: (member) => <><Avatar name={member.name} id={member.id} /><span>{member.name}{member.id === me.id && ' (you)'}<small><Email address={member.email} /></small></span></> },
          { head: 'Role', cell: (member) => <>{member.role}{member.is_full && <small>Access to everything</small>}</> },
          { head: 'Last login', room: 'some', cell: (member) => (member.last_login_at ? moment(member.last_login_at) : 'Not yet') },
          { head: 'Status', kind: 'status', cell: (member) => <Status text={member.is_active ? 'Active' : 'Switched off'} /> },
          {
            head: 'Actions',
            kind: 'actions',
            cell: (member) => <Menu label={`Actions for ${member.name}`} actions={[
              { label: 'Edit', icon: Pencil, onSelect: () => onEdit(member) },
              member.id !== me.id && { label: member.is_active ? 'Switch off' : 'Switch on', icon: Power, onSelect: () => setAsking({ member, what: 'status' }) },
              member.id !== me.id && { label: 'Delete', icon: Trash2, danger: true, onSelect: () => setAsking({ member, what: 'delete' }) },
            ]} />,
          },
        ]}
      />
      {asking?.what === 'status' && (
        <Confirm
          title={`Switch ${asking.member.is_active ? 'off' : 'on'} ${asking.member.name}?`}
          text={asking.member.is_active ? 'This user is logged out and cannot log in any more. Nothing is deleted.' : 'This user can log in again with the same password.'}
          action={asking.member.is_active ? 'Switch off' : 'Switch on'}
          danger={asking.member.is_active}
          onClose={() => setAsking(null)}
          onConfirm={async () => {
            await api('PATCH', `/team/${asking.member.id}/status`, { is_active: !asking.member.is_active });
            toast(asking.member.is_active ? 'User switched off' : 'User switched on');
            onChanged();
          }}
        />
      )}
      {asking?.what === 'delete' && (
        <Confirm title={`Delete ${asking.member.name}?`} text="This user is logged out and cannot log in any more. What they have done at the club stays." action="Delete user" danger onClose={() => setAsking(null)} onConfirm={async () => {
          await api('DELETE', `/team/${asking.member.id}`);
          toast('User deleted');
          onChanged();
        }} />
      )}
    </section>
  );
}

/** Easy to read out on the phone: no letters or numbers that look alike. */
function newPassword() {
  const signs = 'abcdefghjkmnpqrstuvwxyzACDEFGHJKLMNPQRTUVWXY34679';
  const numbers = crypto.getRandomValues(new Uint32Array(16));
  return Array.from(numbers, (number, index) => (index > 0 && index % 4 === 0 ? '-' : '') + signs[number % signs.length]).join('');
}

function UserForm({ member, roles, onClose, onSaved }: { member: Member | null; roles: Role[]; onClose: () => void; onSaved: (login: NewLogin | null) => void }) {
  const { me } = useAccess();
  const [password, setPassword] = useState('');
  const [roleId, setRoleId] = useState(String(member?.staff_role_id ?? ''));
  const toast = useToast();
  const isMe = member?.id === me.id;
  const role = roles.find((entry) => String(entry.id) === roleId);

  return (
    <FormDrawer
      title={member ? `Edit ${member.name}` : 'Add user'}
      save={member ? 'Save changes' : 'Add user'}
      onClose={onClose}
      submit={async (values) => {
        const { data } = await api<{ data: Member }>(member ? 'PUT' : 'POST', member ? `/team/${member.id}` : '/team', { ...values, staff_role_id: roleId });
        toast(member ? 'Changes saved' : `${data.name} can log in now`);
        onSaved(values.password ? { name: data.name, email: data.email, password: values.password } : null);
      }}
    >
      <div className="pair">
        <Input label="First name" name="first_name" placeholder="Anna" defaultValue={member?.first_name} maxLength={80} />
        <Input label="Last name" name="last_name" placeholder="Smith" defaultValue={member?.last_name} maxLength={80} />
      </div>
      <Input label="Email" name="email" type="email" placeholder="name@example.com" defaultValue={member?.email} hint="For the login. A parent or coach who works here needs a second address." />
      <Select
        label="Role"
        name="staff_role_id"
        value={roleId}
        onChange={(event) => setRoleId(event.target.value)}
        placeholder="Choose"
        disabled={isMe}
        options={roles.map((entry) => [entry.id, entry.name])}
        hint={isMe ? 'You cannot change your own role. Another Admin can.' : role ? (role.is_full ? 'Sees and changes everything, also the team and the roles.' : summary(role)) : 'What this user can see and change. You make the roles yourself.'}
      />
      {!isMe && (
        <>
          <Input label={member ? 'New password' : 'Password'} name="password" placeholder="At least 12 characters" value={password} onChange={(event) => setPassword(event.target.value)} minLength={12} maxLength={200} spellCheck={false} hint={member ? 'Only to give this user a new one. They are logged out.' : undefined} optional={!!member} />
          <button type="button" className="link" onClick={() => setPassword(newPassword())}><KeyRound size={16} aria-hidden="true" />Make a safe password</button>
        </>
      )}
    </FormDrawer>
  );
}

/* ---------- Roles ---------- */

const LEVELS: [Level | '', string][] = [['', 'No access'], ['see', 'Can see'], ['change', 'Can see and change']];

function summary(role: Role) {
  const levels = Object.values(role.access);
  const change = levels.filter((level) => level === 'change').length;
  return levels.length === 0 ? 'No access yet' : `Can see ${count(levels.length, 'part')}, can change ${change}`;
}

function Roles({ roles, parts, onEdit, onChanged }: { roles: Role[]; parts: Part[]; onEdit: (role: Role) => void; onChanged: () => void }) {
  const [deleting, setDeleting] = useState<Role | null>(null);
  const toast = useToast();

  return (
    <ul className="roles">
      {roles.map((role) => (
        <li key={role.id} className="panel">
          <div className="panel-head">
            <h2>{role.name}<small>{count(role.users_count, 'user')}</small></h2>
            {!role.is_full && <Menu label={`Actions for ${role.name}`} actions={[{ label: 'Edit', icon: Pencil, onSelect: () => onEdit(role) }, { label: 'Delete', icon: Trash2, danger: true, onSelect: () => (role.users_count > 0 ? toast(`Give the ${count(role.users_count, 'user')} with this role another role first`) : setDeleting(role)) }]} />}
          </div>
          {role.is_full ? <p className="note">Sees and changes everything. Only this role manages the team and the roles, and can delete a family. It cannot be changed.</p> : (
            <>
              <dl className="rights">
                {(['change', 'see'] as const).map((level) => {
                  const names = parts.filter((part) => role.access[part.key] === level).map((part) => part.label);
                  return names.length > 0 && <div key={level}><dt>{level === 'change' ? 'Can see and change' : 'Can only see'}</dt><dd>{names.map((name) => <span key={name}>{name}</span>)}</dd></div>;
                })}
                {Object.keys(role.access).length === 0 && <div><dt>No access yet</dt></div>}
              </dl>
              <button className="button" onClick={() => onEdit(role)}>Change access</button>
            </>
          )}
        </li>
      ))}
      {deleting && (
        <Confirm title={`Delete the role ${deleting.name}?`} text="Nobody has this role. It cannot be brought back." action="Delete role" danger onClose={() => setDeleting(null)} onConfirm={async () => {
          await api('DELETE', `/roles/${deleting.id}`);
          toast('Role deleted');
          onChanged();
        }} />
      )}
    </ul>
  );
}

function RoleForm({ role, parts, onClose, onSaved }: { role: Role | null; parts: Part[]; onClose: () => void; onSaved: () => void }) {
  const [access, setAccess] = useState<Partial<Record<Section, Level>>>(role?.access ?? {});
  const toast = useToast();
  const groups = [...new Set(parts.map((part) => part.group))];
  // Some parts have only one of the two levels: the other one is never offered.
  const best = (part: Part, level: Level | ''): Level | undefined => (!level ? undefined : part[level] !== null ? level : level === 'change' ? 'see' : undefined);
  const setAll = (level: Level | '') => setAccess(Object.fromEntries(parts.map((part) => [part.key, best(part, level)]).filter(([, value]) => value)));

  return (
    <FormDrawer
      wide
      title={role ? `Edit ${role.name}` : 'Add role'}
      save={role ? 'Save changes' : 'Add role'}
      onClose={onClose}
      submit={async ({ name }) => {
        await api(role ? 'PUT' : 'POST', role ? `/roles/${role.id}` : '/roles', { name, access });
        toast(role ? 'Changes saved. They count at once.' : `${name} added`);
        onSaved();
      }}
    >
      <Input label="Name of the role" name="name" placeholder="For example: Front desk" defaultValue={role?.name} maxLength={60} />
      <div className="set-all"><span>Set all to</span>{LEVELS.map(([level, label]) => <button key={level} type="button" className="link" onClick={() => setAll(level)}>{label}</button>)}</div>
      {groups.map((group) => (
        <section key={group} className="rights-group">
          <h3>{group}</h3>
          {parts.filter((part) => part.group === group).map((part) => {
            const level = access[part.key] ?? '';
            return (
              <fieldset key={part.key}>
                <legend>{part.label}<small>{[part.see, level === 'change' || !part.see ? part.change : null].filter(Boolean).join('. ')}</small></legend>
                <div className="segment">
                  {LEVELS.filter(([key]) => !key || part[key] !== null).map(([key, label]) => (
                    <label key={key}>
                      <input type="radio" name={`access-${part.key}`} checked={level === key} onChange={() => setAccess(({ [part.key]: _, ...rest }) => (key ? { ...rest, [part.key]: key } : rest))} />
                      <span>{key === 'change' ? (part.see ? 'Change' : 'Can use') : key === 'see' ? 'See' : label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          })}
        </section>
      ))}
      <p className="lead">The team, the roles and deleting a family are only for Admins with full access. To add players to a class, a role also needs "Parents and players".</p>
    </FormDrawer>
  );
}
