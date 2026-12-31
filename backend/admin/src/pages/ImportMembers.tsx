import { useRef, useState } from 'react';
import { api, ApiError, download, useApi } from '../api';
import { PageHead } from '../components/list';
import { Confirm, Loading, Problem, Status, useToast } from '../components/ui';
import { date } from '../format';

type Entry = { id: number; file_name: string; total: number; processed: number; parents: number; players: number; memberships: number; skipped: number; undone_at: string | null; created_at: string; is_finished: boolean; to_invite: number };
type Checked = {
  id: number; file_name: string; total: number; skipped: number; parents: number; memberships: number; problems_total: number;
  problems: { line: number; name: string; message: string; skipped: boolean }[];
  sample: { line: number; name: string; date_of_birth: string; parent: string; email: string; plan: string | null; ends_on: string | null; class: string | null }[];
};

const count = (number: number, word: string) => `${number} ${word}${number === 1 ? '' : 's'}`;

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
        <button className="button" onClick={() => download('/imports/template').catch((e: Error) => toast(e.message))}>Get the template</button>
        <input ref={file} type="file" accept=".csv,.xlsx" hidden onChange={(event) => { const chosen = event.target.files?.[0]; if (chosen) check(chosen); event.target.value = ''; }} />
        <button className="button primary" onClick={() => file.current?.click()} disabled={busy !== null}>Choose a file</button>
      </PageHead>

      {busy && <p className="banner" role="status">{busy}</p>}
      {problem && <p className="banner bad" role="alert">{problem}</p>}

      {checked && !busy && (
        <section className="panel journey">
          <div className="panel-head">
            <h2>{checked.file_name}</h2>
            <div className="actions">
              <button className="button small" onClick={() => setChecked(null)}>Not now</button>
              <button className="button small primary" onClick={() => run(checked.id, checked.total)} disabled={checked.total === 0}>Import {checked.total} {checked.total === 1 ? 'player' : 'players'}</button>
            </div>
          </div>
          <p className="note">Nothing is saved yet. Ready: {count(checked.total, 'player')}, {count(checked.parents, 'new parent')} and {count(checked.memberships, 'membership')}.{checked.skipped > 0 && ` ${count(checked.skipped, 'row')} cannot be imported.`}</p>
          {checked.problems.length > 0 && (
            <table>
              <thead><tr><th>Line</th><th>Name</th><th>What we found</th><th>Result</th></tr></thead>
              <tbody>{checked.problems.map((entry, index) => <tr key={index}><td>{entry.line}</td><td>{entry.name}</td><td>{entry.message}</td><td>{entry.skipped ? 'Left out' : 'Imported'}</td></tr>)}</tbody>
            </table>
          )}
          {checked.problems_total > checked.problems.length && <p className="note">And {checked.problems_total - checked.problems.length} more.</p>}
          {checked.sample.length > 0 && (
            <>
              <h2 className="sub">The first players</h2>
              <table>
                <thead><tr><th>Player</th><th className="wide">Born</th><th>Parent</th><th className="wide">Plan</th><th className="wide">Class</th></tr></thead>
                <tbody>{checked.sample.map((row) => <tr key={row.line}><td><strong>{row.name}</strong></td><td className="wide">{date(row.date_of_birth)}</td><td>{row.parent}<small>{row.email}</small></td><td className="wide">{row.plan ?? 'None'}{row.ends_on && <small>Until {date(row.ends_on)}</small>}</td><td className="wide">{row.class ?? 'None'}</td></tr>)}</tbody>
              </table>
            </>
          )}
        </section>
      )}

      <section className="panel">
        <h2>Imports</h2>
        {data.data.length === 0 ? (
          <div className="note">
            <p>1. Get the template and fill it in with Excel. The member export from Coacha works too.</p>
            <p>2. Choose the file. We check every row and show you what we found.</p>
            <p>3. Import. You can take it back as long as nobody has used the accounts.</p>
            <p>4. Send the invitations. Families log in with a code, so they need no new password.</p>
          </div>
        ) : (
          <table className="cards">
            <thead><tr><th>File</th><th>Players</th><th className="wide">Parents</th><th className="wide">Memberships</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {data.data.map((entry) => (
                <tr key={entry.id}>
                  <td><strong>{entry.file_name}</strong><small>{date(entry.created_at)}</small></td>
                  <td>{entry.players}<small>of {entry.total}</small></td>
                  <td className="wide">{entry.parents}</td>
                  <td className="wide">{entry.memberships}</td>
                  <td><Status text={entry.undone_at ? 'Taken back' : entry.is_finished ? 'Finished' : 'Not finished'} />{!entry.undone_at && entry.to_invite > 0 && <small>{entry.to_invite} not invited</small>}</td>
                  <td className="row-actions">
                    {!entry.is_finished && !entry.undone_at && <button className="button small primary" onClick={() => run(entry.id, entry.total)} disabled={busy !== null}>{entry.processed ? 'Go on' : 'Import'}</button>}
                    {entry.is_finished && !entry.undone_at && entry.to_invite > 0 && <button className="button small primary" onClick={() => setInviting(entry)}>Send invitations</button>}
                    {!entry.undone_at && entry.processed > 0 && <button className="button small" onClick={() => setUndoing(entry)}>Take back</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {undoing && (
        <Confirm title="Take this import back?" text="The players and parents of this file are removed. Families who have logged in, paid or booked since then stay." action="Take back" danger onClose={() => setUndoing(null)} onConfirm={async () => {
          const { data: result } = await api<{ data: { kept: number } }>('POST', `/imports/${undoing.id}/undo`);
          toast(result.kept ? `Taken back. ${count(result.kept, 'player')} stay${result.kept === 1 ? 's' : ''}.` : 'The import is taken back');
          reload();
        }} />
      )}
      {inviting && <Confirm title={`Invite ${inviting.to_invite} ${inviting.to_invite === 1 ? 'family' : 'families'}?`} text="Each parent gets one email with the link to the app and how to log in with a code." action="Send invitations" onClose={() => setInviting(null)} onConfirm={() => invite(inviting)} />}
    </>
  );
}
