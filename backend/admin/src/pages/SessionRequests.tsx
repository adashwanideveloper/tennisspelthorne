import { useState } from 'react';
import { api, useApi } from '../api';
import { Empty, Filter, PageHead, Pager, SearchBox, useListQuery } from '../components/list';
import { FormDrawer, Loading, Problem, Select, Status, TextArea, useToast } from '../components/ui';
import { date, phone } from '../format';
import type { Paged, SessionRequest } from '../types';

const STATUSES: [SessionRequest['status'], string][] = [['new', 'New'], ['contacted', 'Contacted'], ['booked', 'Booked'], ['closed', 'Closed']];
const label = Object.fromEntries(STATUSES);

export function SessionRequests() {
  const { params, set, query } = useListQuery();
  const { data, error, loading, reload } = useApi<Paged<SessionRequest>>(`/session-requests${query}`);
  const [open, setOpen] = useState<SessionRequest | null>(null);
  const toast = useToast();

  return (
    <>
      <PageHead title="Free sessions" sub="Requests from the form on the website" />
      <div className="filters">
        <SearchBox value={params.get('search') ?? ''} onChange={(search) => set({ search })} placeholder="Name, email or phone" />
        <Filter label="Any status" value={params.get('status')} onChange={(status) => set({ status })} options={STATUSES} />
      </div>

      {error ? <Problem message={error} retry={reload} /> : !data ? <Loading /> : data.data.length === 0 ? (
        <Empty title="No requests found" text={params.size ? 'Try a different search or status.' : 'When someone asks for a free session on the website, it appears here.'} />
      ) : (
        <section className={loading ? 'panel busy' : 'panel'}>
          <table>
            <thead><tr><th>Name</th><th className="wide">Contact</th><th className="wide">Interested in</th><th className="wide">Sent</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {data.data.map((entry) => (
                <tr key={entry.id}>
                  <td><strong>{entry.name}</strong><small>{entry.code}</small></td>
                  <td className="wide">{phone(entry.phone)}<small>{entry.email}</small></td>
                  <td className="wide">{entry.programme}<small>{entry.days}</small></td>
                  <td className="wide">{date(entry.created_at)}</td>
                  <td><Status text={label[entry.status]} /></td>
                  <td className="row-actions"><button className="button small" onClick={() => setOpen(entry)} aria-label={`Open the request from ${entry.name}`}>Open</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager meta={data.meta} onPage={(page) => set({ page: String(page) })} />
        </section>
      )}

      {open && (
        <FormDrawer title={open.name} save="Save changes" onClose={() => setOpen(null)} submit={async (values) => {
          await api('PUT', `/session-requests/${open.id}`, values);
          toast('Changes saved');
          reload();
        }}>
          <dl className="facts in-drawer">
            <div><dt>Phone</dt><dd><a href={`tel:${open.phone}`}>{phone(open.phone)}</a></dd></div>
            <div><dt>Email</dt><dd><a href={`mailto:${open.email}`}>{open.email}</a></dd></div>
            <div><dt>Session</dt><dd>{open.programme}</dd></div>
            <div><dt>Experience</dt><dd>{open.experience}</dd></div>
            <div><dt>Convenient days</dt><dd>{open.days}</dd></div>
            <div><dt>Message</dt><dd className="text">{open.message ?? 'None'}</dd></div>
            {open.source && <div><dt>From</dt><dd>{open.source}</dd></div>}
            <div><dt>Heard about us</dt><dd>{open.heard_from ?? 'Not given'}</dd></div>
          </dl>
          <Select label="Status" name="status" defaultValue={open.status} options={STATUSES} />
          <TextArea label="Notes" name="notes" defaultValue={open.notes ?? ''} hint="Only seen in the Admin Panel." optional />
        </FormDrawer>
      )}
    </>
  );
}
