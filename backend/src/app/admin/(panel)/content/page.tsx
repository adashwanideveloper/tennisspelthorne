'use client';

import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { useAccess } from '@/admin/access';
import { api, useApi } from '@/admin/api';
import { Facts, PageHead } from '@/admin/list';
import { Email, FormDrawer, Input, Loading, Problem, TextArea, useToast } from '@/admin/ui';
import { date, phone, wholePostcode } from '@/shared/format';
import type { AppLinks, Contact, Page } from '@/shared/types';

export default function Content() {
  const { data, error, reload } = useApi<{ data: { pages: Page[]; contact: Contact; app: AppLinks } }>('/content');
  const [page, setPage] = useState<Page | null>(null);
  const [editing, setEditing] = useState<'contact' | 'app' | null>(null);
  const { may } = useAccess();
  const toast = useToast();
  const canEdit = may('content', true);

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const { pages, contact, app } = data.data;
  const store = (url: string | null) => (url ? <a href={url} target="_blank" rel="noreferrer">Open the page</a> : 'Not added yet');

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
        <div>
          <section className="panel">
            <div className="panel-head"><h2>Contact details</h2>{canEdit && <button className="button small" onClick={() => setEditing('contact')}>Edit</button>}</div>
            <Facts items={[
              ['Email', contact.email ? <Email address={contact.email} /> : 'Not given'],
              ['Phone', phone(contact.phone) || 'Not given'],
              ['Address', <span className="text">{contact.address ? wholePostcode(contact.address) : 'Not given'}</span>],
            ]} />
          </section>
          <section className="panel">
            <div className="panel-head"><h2>App in the stores</h2>{canEdit && <button className="button small" onClick={() => setEditing('app')}>Edit</button>}</div>
            <Facts items={[['App Store', store(app.ios)], ['Google Play', store(app.android)]]} />
            {!app.ios && !app.android && <p className="note">The website says that the app is coming soon.</p>}
          </section>
        </div>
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
      {editing === 'contact' && (
        <FormDrawer title="Edit contact details" save="Save changes" onClose={() => setEditing(null)} submit={async (values) => {
          await api('PUT', '/content/contact', values);
          toast('Contact details saved');
          reload();
        }}>
          <Input label="Email" name="email" placeholder="name@example.com" type="email" defaultValue={contact.email ?? ''} optional />
          <Input label="Phone" name="phone" placeholder="07700 900123" type="tel" defaultValue={phone(contact.phone)} optional />
          <TextArea label="Address" name="address" placeholder="Street, town and postcode" defaultValue={contact.address ?? ''} optional />
        </FormDrawer>
      )}
      {editing === 'app' && (
        <FormDrawer title="App in the stores" save="Save changes" onClose={() => setEditing(null)} submit={async (values) => {
          await api('PUT', '/content/app', values);
          toast('Links saved');
          reload();
        }}>
          <p>Families use the app for their account. With these links the website shows them where to get it.</p>
          <Input label="App Store" name="ios" type="url" placeholder="https://apps.apple.com/app/..." defaultValue={app.ios ?? ''} optional />
          <Input label="Google Play" name="android" type="url" placeholder="https://play.google.com/store/apps/..." defaultValue={app.android ?? ''} optional />
        </FormDrawer>
      )}
    </>
  );
}
