import { useState } from 'react';
import { api, useApi } from '../api';
import { PageHead } from '../components/list';
import { FormDrawer, Input, Loading, Problem, TextArea, useToast } from '../components/ui';
import { date, phone } from '../format';
import type { Contact, Page } from '../types';

export function Content() {
  const { data, error, reload } = useApi<{ data: { pages: Page[]; contact: Contact } }>('/content');
  const [page, setPage] = useState<Page | null>(null);
  const [editingContact, setEditingContact] = useState(false);
  const toast = useToast();

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const { pages, contact } = data.data;

  return (
    <>
      <PageHead title="Website and app texts" sub="Changes appear on the website and in the app straight away" />
      <div className="split even">
        <section className="panel">
          <h2>Pages</h2>
          <ul className="rows">
            {pages.map((entry) => (
              <li key={entry.slug}>
                <span>{entry.title}<small>Changed {date(entry.updated_at)}</small></span>
                <button className="button small" onClick={() => setPage(entry)} aria-label={`Edit ${entry.title}`}>Edit</button>
              </li>
            ))}
          </ul>
        </section>
        <section className="panel">
          <div className="panel-head"><h2>Contact details</h2><button className="button small" onClick={() => setEditingContact(true)}>Edit</button></div>
          <dl className="facts">
            <div><dt>Email</dt><dd>{contact.email ?? 'Not given'}</dd></div>
            <div><dt>Phone</dt><dd>{phone(contact.phone) || 'Not given'}</dd></div>
            <div><dt>Address</dt><dd className="text">{contact.address ?? 'Not given'}</dd></div>
          </dl>
        </section>
      </div>

      {page && (
        <FormDrawer title={`Edit ${page.title}`} save="Save changes" onClose={() => setPage(null)} submit={async (values) => {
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
          <TextArea label="Address" name="address" defaultValue={contact.address ?? ''} optional />
        </FormDrawer>
      )}
    </>
  );
}
