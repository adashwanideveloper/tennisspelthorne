import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { useAccess } from '../access';
import { api, useApi } from '../api';
import { Facts, PageHead } from '../components/list';
import { FormDrawer, Input, Loading, Problem, TextArea, useToast } from '../components/ui';
import { date, phone } from '../format';
import type { Contact, Page } from '../types';

export function Content() {
  const { data, error, reload } = useApi<{ data: { pages: Page[]; contact: Contact } }>('/content');
  const [page, setPage] = useState<Page | null>(null);
  const [editingContact, setEditingContact] = useState(false);
  const { may } = useAccess();
  const toast = useToast();
  const canEdit = may('content', true);

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const { pages, contact } = data.data;

  return (
    <>
      <PageHead title="Website and app texts" sub="Changes appear on the website and in the app straight away" />
      <div className="columns even">
        <section className="panel">
          <div className="panel-head"><h2>Pages</h2></div>
          <ul className="rows">
            {pages.map((entry) => (
              <li key={entry.slug}>
                <span>{entry.title}<small>Changed {date(entry.updated_at)}</small></span>
                {canEdit && <button className="icon-button" onClick={() => setPage(entry)} aria-label={`Edit ${entry.title}`} title="Edit"><Pencil size={18} aria-hidden="true" /></button>}
              </li>
            ))}
          </ul>
        </section>
        <section className="panel">
          <div className="panel-head"><h2>Contact details</h2>{canEdit && <button className="button small" onClick={() => setEditingContact(true)}>Edit</button>}</div>
          <Facts items={[
            ['Email', contact.email ?? 'Not given'],
            ['Phone', phone(contact.phone) || 'Not given'],
            ['Address', <span className="text">{contact.address ?? 'Not given'}</span>],
          ]} />
        </section>
      </div>

      {page && (
        <FormDrawer wide title={`Edit ${page.title}`} save="Save changes" onClose={() => setPage(null)} submit={async (values) => {
          await api('PUT', `/content/pages/${page.slug}`, values);
          toast('Page saved');
          reload();
        }}>
          <Input label="Title" name="title" defaultValue={page.title} />
          <TextArea label="Text" name="body" rows={18} defaultValue={page.body} hint="Leave an empty line between paragraphs. A short line on top of a paragraph becomes its heading. Start a line with - to make a list." />
        </FormDrawer>
      )}
      {editingContact && (
        <FormDrawer title="Edit contact details" save="Save changes" onClose={() => setEditingContact(false)} submit={async (values) => {
          await api('PUT', '/content/contact', values);
          toast('Contact details saved');
          reload();
        }}>
          <Input label="Email" name="email" placeholder="name@example.com" type="email" defaultValue={contact.email ?? ''} optional />
          <Input label="Phone" name="phone" placeholder="07700 900123" type="tel" defaultValue={phone(contact.phone)} optional />
          <TextArea label="Address" name="address" placeholder="Street, town and postcode" defaultValue={contact.address ?? ''} optional />
        </FormDrawer>
      )}
    </>
  );
}
