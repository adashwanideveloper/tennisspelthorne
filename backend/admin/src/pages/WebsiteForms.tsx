import { KeyRound, OctagonX, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { useAccess } from '../access';
import { api, useApi } from '../api';
import { count, PageHead, Table } from '../components/list';
import { Confirm, CopyText, FormDrawer, Input, Loading, Menu, Problem, Select, Status, TextArea, useToast } from '../components/ui';
import { date } from '../format';

type Key = { id: number; name: string; websites: string | null; ends_with: string; uses: number; last_used_at: string | null; revoked_at: string | null; created_at: string };
type Data = { keys: Key[]; links: { name: string; form: string; url: string }[]; plans: { name: string; slug: string }[]; server: string };

const BUTTON: Record<string, string> = { enquiry: 'Ask for a free session', booking: 'Book a free session', membership: 'Become a member' };

/** The three forms as a link, a button or inside another website, and the keys other websites need. */
export function WebsiteForms() {
  const { data, error, reload } = useApi<{ data: Data }>('/api-keys');
  const [open, setOpen] = useState<Key | 'new' | null>(null);
  const [asking, setAsking] = useState<{ key: Key; what: 'renew' | 'revoke' } | null>(null);
  const [fresh, setFresh] = useState<{ name: string; key: string } | null>(null);
  const { may } = useAccess();
  const toast = useToast();
  const canChange = may('forms', true);

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const { keys, links, plans, server } = data.data;

  return (
    <>
      <PageHead title="Website forms and keys" sub="For new players. Registered families book in the app.">
        {canChange && <button className="button primary" onClick={() => setOpen('new')}><Plus size={18} aria-hidden="true" />Add key</button>}
      </PageHead>

      {fresh && (
        <section className="panel">
          <div className="panel-head"><h2>The key for {fresh.name}</h2></div>
          <div className="note"><p>Copy it now. For your safety it is shown only this once.</p><CopyText text={fresh.key} label="key" /></div>
        </section>
      )}

      <section className="panel">
        <div className="panel-head"><h2>Keys</h2></div>
        {keys.length === 0 ? <p className="note">Another website needs a key to show the forms. Add one for each website.</p> : (
          <Table
            rows={keys}
            columns={[
              { head: 'Website', kind: 'main', cell: (key) => <span>{key.name}<small>{key.websites?.split('\n').join(', ') ?? 'Any address'}</small></span> },
              { head: 'Key', cell: (key) => `ends with ${key.ends_with}` },
              { head: 'Last used', cell: (key) => <>{key.last_used_at ? date(key.last_used_at) : 'Never'}<small>{count(key.uses, 'use')}</small></> },
              { head: 'Status', kind: 'status', cell: (key) => <Status text={key.revoked_at ? 'Stopped' : 'Works'} /> },
              canChange && {
                head: 'Actions',
                kind: 'actions',
                cell: (key) => <Menu label={`Actions for ${key.name}`} actions={[
                  { label: 'Edit', icon: Pencil, onSelect: () => setOpen(key) },
                  { label: 'Make a new key', icon: KeyRound, onSelect: () => setAsking({ key, what: 'renew' }) },
                  !key.revoked_at && { label: 'Stop the key', icon: OctagonX, danger: true, onSelect: () => setAsking({ key, what: 'revoke' }) },
                ]} />,
              },
            ]}
          />
        )}
      </section>

      <EmbedCode links={links} plans={plans} server={server} apiKey={fresh?.key} />

      {open && (
        <FormDrawer title={open === 'new' ? 'Add a key' : `Edit ${open.name}`} save={open === 'new' ? 'Make the key' : 'Save changes'} onClose={() => setOpen(null)} submit={async (values) => {
          const { data: saved } = await api<{ data: Key & { key?: string } }>(open === 'new' ? 'POST' : 'PUT', open === 'new' ? '/api-keys' : `/api-keys/${open.id}`, values);
          if (saved.key) setFresh({ name: saved.name, key: saved.key });
          else toast('Changes saved');
          reload();
        }}>
          <Input label="Name" name="name" placeholder="Main website" defaultValue={open === 'new' ? '' : open.name} maxLength={80} hint="You see this name next to everything that comes in through this key." />
          <TextArea label="Website addresses" name="websites" placeholder="https://www.example.com" defaultValue={open === 'new' ? '' : open.websites ?? ''} hint="One on each line. The key then works only there. Empty: it works everywhere." optional />
        </FormDrawer>
      )}
      {asking && (
        <Confirm title={asking.what === 'renew' ? `Make a new key for ${asking.key.name}?` : `Stop the key of ${asking.key.name}?`} text={asking.what === 'renew' ? 'The old key stops working at once. Put the new one in the website.' : 'The forms on that website stop working at once.'} action={asking.what === 'renew' ? 'Make a new key' : 'Stop the key'} danger onClose={() => setAsking(null)} onConfirm={async () => {
          const { data: saved } = await api<{ data: Key & { key?: string } }>('POST', `/api-keys/${asking.key.id}/${asking.what}`);
          setFresh(saved.key ? { name: saved.name, key: saved.key } : null);
          if (!saved.key) toast('The key has stopped');
          reload();
        }} />
      )}
    </>
  );
}

function EmbedCode({ links, plans, server, apiKey }: Pick<Data, 'links' | 'plans' | 'server'> & { apiKey?: string }) {
  const [form, setForm] = useState('booking');
  const [plan, setPlan] = useState('');
  const link = links.find((entry) => entry.form === form)!;
  const url = form === 'membership' && plan ? `${link.url}/${plan}` : link.url;
  const key = apiKey ?? 'YOUR-KEY';
  const extra = form === 'membership' && plan ? ` data-plan="${plan}"` : '';

  return (
    <section className="panel">
      <div className="panel-head"><h2>Put a form on a website</h2></div>
      <div className="embed">
        <div className="pair">
          <Select label="Form" name="form" value={form} onChange={(event) => setForm(event.target.value)} options={links.map((entry) => [entry.form, entry.name])} />
          {form === 'membership' && <Select label="Plan" name="plan" value={plan} onChange={(event) => setPlan(event.target.value)} placeholder="All plans" options={plans.map((entry) => [entry.slug, entry.name])} optional />}
        </div>
        <h3>Link</h3>
        <p>Opens the form on our own website. It needs no key.</p>
        <CopyText text={url} label="link" />
        <h3>Button</h3>
        <CopyText text={`<a href="${url}" style="display:inline-block;padding:14px 24px;border-radius:8px;background:#0069a8;color:#fff;font-weight:600;text-decoration:none">${BUTTON[form]}</a>`} label="button" />
        <h3>Form inside a page</h3>
        <p>The form changes its height by itself. {apiKey ? 'Your new key is already in the code.' : 'Put your key in the place of YOUR-KEY.'}</p>
        <CopyText text={`<div data-spelthorne-form="${form}"${extra} data-key="${key}"></div>\n<script src="${server}/embed.js" async></script>`} label="code" />
        <h3>Your own form</h3>
        <p>A developer can send your own form to the same place with the key. The guide is in the file docs/WEBSITE-FORMS.md of the project.</p>
      </div>
    </section>
  );
}
