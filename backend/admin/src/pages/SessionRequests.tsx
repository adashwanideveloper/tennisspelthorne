import { useState } from 'react';
import { useAccess } from '../access';
import { api, useApi } from '../api';
import { Facts, Filter, Filters, PagedTable, PageHead, useListQuery } from '../components/list';
import { CopyText, Email, FormDrawer, Select, Status, TextArea, useToast } from '../components/ui';
import { date, phone } from '../format';
import type { Paged, SessionRequest } from '../types';

const STATUSES: [SessionRequest['status'], string][] = [['new', 'New'], ['contacted', 'Contacted'], ['booked', 'Booked'], ['closed', 'Closed']];
const label = Object.fromEntries(STATUSES);

export function SessionRequests() {
  const list = useListQuery();
  const { params, set, query } = list;
  const requests = useApi<Paged<SessionRequest>>(`/session-requests${query}`);
  const [open, setOpen] = useState<SessionRequest | null>(null);
  const { may } = useAccess();
  const toast = useToast();

  return (
    <>
      <PageHead title="Free session requests" sub="New players who did not find a date on the website" />
      <Filters list={list} search="Name, email or phone">
        <Filter label="Any status" value={params.get('status')} onChange={(status) => set({ status })} options={STATUSES} />
      </Filters>
      <PagedTable
        list={requests}
        onPage={(page) => set({ page })}
        empty={['No requests found', params.size ? 'Try a different search or status.' : 'When someone asks for a free session on the website, it appears here.']}
        onOpen={setOpen}
        columns={[
          { head: 'Name', kind: 'main', cell: (entry) => <span>{entry.name}<small>{entry.code}</small></span> },
          { head: 'Contact', cell: (entry) => <>{phone(entry.phone)}<small><Email address={entry.email} /></small></> },
          { head: 'Interested in', cell: (entry) => <>{entry.programme}<small>{entry.days}</small></> },
          { head: 'Sent', room: 'some', cell: (entry) => date(entry.created_at) },
          { head: 'Status', kind: 'status', cell: (entry) => <Status text={label[entry.status]} /> },
        ]}
      />

      {open && (
        <FormDrawer title={open.name} save="Save changes" readOnly={!may('requests', true)} onClose={() => setOpen(null)} submit={async (values) => {
          await api('PUT', `/session-requests/${open.id}`, values);
          toast('Changes saved');
          requests.reload();
        }}>
          <Facts className="in-drawer" items={[
            ['Phone', <a href={`tel:${open.phone}`}>{phone(open.phone)}</a>],
            ['Email', <Email address={open.email} link />],
            ['Session', open.programme],
            ['Experience', open.experience],
            ['Convenient days', open.days],
            ['Message', <span className="text">{open.message ?? 'None'}</span>],
            open.source && ['From', open.source],
            ['Heard about us', open.heard_from ?? 'Not given'],
          ]} />
          <p>New players book their free session themselves. Send them this link:</p>
          <CopyText text={`${location.origin}/book`} label="link" />
          <Select label="Status" name="status" defaultValue={open.status} options={STATUSES} />
          <TextArea label="Notes" name="notes" placeholder="For example: called on Monday, comes on Saturday" defaultValue={open.notes ?? ''} hint="Only seen in the Admin Panel." optional />
        </FormDrawer>
      )}
    </>
  );
}
