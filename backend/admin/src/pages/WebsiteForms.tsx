import { useState } from 'react';
import { api, useApi } from '../api';
import { PageHead } from '../components/list';
import { Confirm, FormDrawer, Input, Loading, Problem, Select, Status, TextArea, useToast } from '../components/ui';
import { date } from '../format';

type Key = { id: number; name: string; websites: string | null; ends_with: string; uses: number; last_used_at: string | null; revoked_at: string | null; created_at: string };
type Data = { keys: Key[]; links: { name: string; form: string; url: string }[]; plans: { name: string; slug: string }[]; server: string };

const BUTTON: Record<string, string> = { enquiry: 'Ask for a free session', booking: 'Book a session', membership: 'Become a member' };

/** The three forms as a link, a button or inside another website, and the keys other websites need. */
export function WebsiteForms() {
  const { data, error, reload } = useApi<{ data: Data }>('/api-keys');
  const [open, setOpen] = useState<Key | 'new' | null>(null);
  const [asking, setAsking] = useState<{ key: Key; what: 'renew' | 'revoke' } | null>(null);
  const [fresh, setFresh] = useState<{ name: string; key: string } | null>(null);
  const toast = useToast();

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const { keys, links, plans, server } = data.data;

  return (
    <>
      <PageHead title="Website forms and keys" sub="Free session, booking and membership">
        <button className="button primary" onClick={() => setOpen('new')}>Add a key</button>
      </PageHead>

      {fresh && (
        <section className="panel journey">
          <h2>The key for {fresh.name}</h2>
          <div className="note"><p>Copy it now. For your safety it is shown only this once.</p><Copy text={fresh.key} label="key" /></div>
        </section>
      )}

      <section className="panel journey">
        <h2>Keys</h2>
        {keys.length === 0 ? <p className="note">Another website needs a key to show the forms. Add one for each website.</p> : (
          <table className="cards">
            <thead><tr><th>Website</th><th className="wide">Key</th><th className="wide">Last used</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {keys.map((key) => (
                <tr key={key.id}>
                  <td><strong>{key.name}</strong><small>{key.websites?.split('\n').join(', ') ?? 'Any address'}</small></td>
                  <td className="wide">ends with {key.ends_with}</td>
                  <td className="wide">{key.last_used_at ? date(key.last_used_at) : 'Never'}<small>{key.uses} {key.uses === 1 ? 'use' : 'uses'}</small></td>
                  <td><Status text={key.revoked_at ? 'Stopped' : 'Works'} /></td>
                  <td className="row-actions">
                    <button className="button small" onClick={() => setOpen(key)}>Edit</button>
                    <button className="button small" onClick={() => setAsking({ key, what: 'renew' })}>New key</button>
                    {!key.revoked_at && <button className="button small" onClick={() => setAsking({ key, what: 'revoke' })}>Stop</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
      <h2>Put a form on a website</h2>
      <div className="note embed">
        <div className="pair">
          <Select label="Form" name="form" value={form} onChange={(event) => setForm(event.target.value)} options={links.map((entry) => [entry.form, entry.name])} />
          {form === 'membership' && <Select label="Plan" name="plan" value={plan} onChange={(event) => setPlan(event.target.value)} placeholder="All plans" options={plans.map((entry) => [entry.slug, entry.name])} optional />}
        </div>
        <h3>Link</h3>
        <p>Opens the form on our own website. It needs no key.</p>
        <Copy text={url} label="link" />
        <h3>Button</h3>
        <Copy text={`<a href="${url}" style="display:inline-block;padding:14px 24px;border-radius:8px;background:#0069a8;color:#fff;font-weight:600;text-decoration:none">${BUTTON[form]}</a>`} label="button" />
        <h3>Form inside a page</h3>
        <p>The form changes its height by itself. {apiKey ? 'Your new key is already in the code.' : 'Put your key in the place of YOUR-KEY.'}</p>
        <Copy text={`<div data-spelthorne-form="${form}"${extra} data-key="${key}"></div>\n<script src="${server}/embed.js" async></script>`} label="code" />
        <h3>Your own form</h3>
        <p>A developer can send your own form to the same place with the key. The guide is in the file docs/WEBSITE-FORMS.md of the project.</p>
      </div>
    </section>
  );
}

function Copy({ text, label }: { text: string; label: string }) {
  const toast = useToast();
  return (
    <div className="copy">
      <code tabIndex={0}>{text}</code>
      <button className="button small" onClick={() => navigator.clipboard.writeText(text).then(() => toast('Copied'), () => toast('Please mark the text and copy it yourself'))} aria-label={`Copy the ${label}`}>Copy</button>
    </div>
  );
}
