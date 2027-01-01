import { Download, Undo2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { api, ApiError, download, useApi } from '../api';
import { count, PageHead, Table } from '../components/list';
import { Confirm, Email, Loading, Menu, Problem, Status, useToast } from '../components/ui';
import { date } from '../format';

type Entry = { id: number; file_name: string; total: number; processed: number; parents: number; players: number; memberships: number; skipped: number; undone_at: string | null; created_at: string; is_finished: boolean; to_invite: number };
type Checked = {
  id: number; file_name: string; total: number; skipped: number; parents: number; memberships: number; problems_total: number;
  problems: { line: number; name: string; message: string; skipped: boolean }[];
  sample: { line: number; name: string; date_of_birth: string; parent: string; email: string; plan: string | null; ends_on: string | null; class: string | null }[];
};

/** Members from another system: check the file, look at the result, save it, then invite the families. */
export function ImportMembers() {
  const { data, error, reload } = useApi<{ data: Entry[] }>('/imports');
  const [checked, setChecked] = useState<Checked | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [undoing, setUndoing] = useState<Entry | null>(null);
  const [inviting, setInviting] = useState<Entry | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const toast = useToast();

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;

  const check = async (chosen: File) => {
    const form = new FormData();
    form.append('file', chosen);
    setBusy('Checking the file');
    setProblem(null);
    setChecked(null);
    try {
      setChecked((await api<{ data: Checked }>('POST', '/imports', form)).data);
    } catch (e) {
      setProblem((e as ApiError).fields?.file ?? (e as Error).message);
    }
    setBusy(null);
  };

  // The server saves 50 at a time, so a big file does not run into a time limit.
  const run = async (id: number, total: number) => {
    setProblem(null);
    try {
      let entry: Entry;
      do {
        entry = (await api<{ data: Entry }>('POST', `/imports/${id}/step`)).data;
        setBusy(`${entry.processed} of ${total} saved`);
      } while (!entry.is_finished);
      toast(`Imported: ${count(entry.players, 'player')}`);
      setChecked(null);
    } catch (e) {
      setProblem(`${(e as Error).message} What is saved stays saved. You can go on below.`);
    }
    setBusy(null);
    reload();
  };

  const invite = async (entry: Entry) => {
    let waiting = entry.to_invite;
    while (waiting > 0) {
      const left = (await api<{ data: { waiting: number } }>('POST', `/imports/${entry.id}/invite`)).data.waiting;
      if (left >= waiting) break;
      waiting = left;
    }
    toast('The invitations are sent');
    reload();
  };

  return (
    <>
      <PageHead title="Import members" sub="From another system, up to 5,000 in one file">
        <button className="button" onClick={() => download('/imports/template').catch((e: Error) => toast(e.message))}><Download size={18} aria-hidden="true" />Template</button>
        <input ref={file} type="file" accept=".csv,.xlsx" hidden onChange={(event) => { const chosen = event.target.files?.[0]; if (chosen) check(chosen); event.target.value = ''; }} />
        <button className="button primary" onClick={() => file.current?.click()} disabled={busy !== null}><Upload size={18} aria-hidden="true" />Choose a file</button>
      </PageHead>

      {busy && <p className="banner" role="status">{busy}</p>}
      {problem && <p className="banner bad" role="alert">{problem}</p>}

      {checked && !busy && (
        <section className="panel">
          <div className="panel-head">
            <h2>{checked.file_name}</h2>
            <div className="actions">
              <button className="button small" onClick={() => setChecked(null)}>Not now</button>
              <button className="button small primary" onClick={() => run(checked.id, checked.total)} disabled={checked.total === 0}>Import {count(checked.total, 'player')}</button>
            </div>
          </div>
          <p className="note">Nothing is saved yet. Ready: {count(checked.total, 'player')}, {count(checked.parents, 'new parent')} and {count(checked.memberships, 'membership')}.{checked.skipped > 0 && ` ${count(checked.skipped, 'row')} cannot be imported.`}</p>
          {checked.problems.length > 0 && (
            <Table
              rows={checked.problems.map((entry, id) => ({ ...entry, id }))}
              columns={[
                { head: 'Name', kind: 'main', cell: (entry) => <span>{entry.name || 'No name'}<small>Line {entry.line}</small></span> },
                { head: 'What we found', cell: (entry) => entry.message },
                { head: 'Result', kind: 'status', cell: (entry) => (entry.skipped ? 'Left out' : 'Imported') },
              ]}
            />
          )}
          {checked.problems_total > checked.problems.length && <p className="note">And {checked.problems_total - checked.problems.length} more.</p>}
          {checked.sample.length > 0 && (
            <>
              <h2 className="sub-head">The first players</h2>
              <Table
                rows={checked.sample.map((row) => ({ ...row, id: row.line }))}
                columns={[
                  { head: 'Player', kind: 'main', cell: (row) => row.name },
                  { head: 'Born', cell: (row) => date(row.date_of_birth) },
                  { head: 'Parent', cell: (row) => <>{row.parent}<small><Email address={row.email} /></small></> },
                  { head: 'Plan', cell: (row) => <>{row.plan ?? 'None'}{row.ends_on && <small>Until {date(row.ends_on)}</small>}</> },
                  { head: 'Class', room: 'some', cell: (row) => row.class ?? 'None' },
                ]}
              />
            </>
          )}
        </section>
      )}

      {data.data.length === 0 ? (
        <section className="panel">
          <div className="panel-head"><h2>How it works</h2></div>
          <ol className="how">
            <li><b>Fill in the template.</b> Open it with Excel. The member export from Coacha works too.</li>
            <li><b>Choose the file.</b> We check every row and show you what we found. Nothing is saved yet.</li>
            <li><b>Import.</b> You can take it back as long as nobody has used the accounts.</li>
            <li><b>Send the invitations.</b> Families log in to the app with a code, so they need no new password.</li>
          </ol>
        </section>
      ) : (
        <section className="panel">
          <div className="panel-head"><h2>Imports</h2></div>
          <Table
            rows={data.data}
            columns={[
              { head: 'File', kind: 'main', cell: (entry) => <span>{entry.file_name}<small>{date(entry.created_at)}</small></span> },
              { head: 'Players', cell: (entry) => `${entry.players} of ${entry.total}` },
              { head: 'Parents', room: 'some', cell: (entry) => entry.parents },
              { head: 'Memberships', room: 'some', cell: (entry) => entry.memberships },
              { head: 'Status', kind: 'status', cell: (entry) => <><Status text={entry.undone_at ? 'Taken back' : entry.is_finished ? 'Finished' : 'Not finished'} />{!entry.undone_at && entry.to_invite > 0 && <small>{entry.to_invite} not invited</small>}</> },
              {
                head: 'Actions',
                kind: 'actions',
                cell: (entry) => !entry.undone_at && (
                  <>
                    {!entry.is_finished && <button className="button small primary" onClick={() => run(entry.id, entry.total)} disabled={busy !== null}>{entry.processed ? 'Go on' : 'Import'}</button>}
                    {entry.is_finished && entry.to_invite > 0 && <button className="button small primary" onClick={() => setInviting(entry)}>Send invitations</button>}
                    <Menu label={`Actions for ${entry.file_name}`} actions={[entry.processed > 0 && { label: 'Take the import back', icon: Undo2, danger: true, onSelect: () => setUndoing(entry) }]} />
                  </>
                ),
              },
            ]}
          />
        </section>
      )}

      {undoing && (
        <Confirm title="Take this import back?" text="The players and parents of this file are removed. Families who have logged in, paid or booked since then stay." action="Take back" danger onClose={() => setUndoing(null)} onConfirm={async () => {
          const { data: result } = await api<{ data: { kept: number } }>('POST', `/imports/${undoing.id}/undo`);
          toast(result.kept ? `Taken back. ${count(result.kept, 'player')} stay${result.kept === 1 ? 's' : ''}.` : 'The import is taken back');
          reload();
        }} />
      )}
      {inviting && <Confirm title={`Invite ${count(inviting.to_invite, 'family', 'families')}?`} text="Each parent gets one email with the link to the app and how to log in with a code." action="Send invitations" onClose={() => setInviting(null)} onConfirm={() => invite(inviting)} />}
    </>
  );
}
