import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Paged } from '../types';
import { download } from '../api';
import { Icon, useToast } from './ui';

/** Search text, filters and page number live in the address bar, so Back returns to the same list. */
export function useListQuery() {
  const [params, setParams] = useSearchParams();
  const set = (changes: Record<string, string | null>) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (!('page' in changes)) next.delete('page');
      for (const [key, value] of Object.entries(changes)) value ? next.set(key, value) : next.delete(key);
      return next;
    }, { replace: true });

  return { params, set, query: params.size ? `?${params}` : '' };
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  const [text, setText] = useState(value);
  const latest = useRef(onChange);
  latest.current = onChange;

  useEffect(() => {
    if (text === value) return;
    const timer = setTimeout(() => latest.current(text), 250);
    return () => clearTimeout(timer);
  }, [text, value]);

  return (
    <div className="search">
      <Icon name="search" />
      <input type="search" value={text} onChange={(event) => setText(event.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </div>
  );
}

export function Filter({ label, value, options, onChange }: { label: string; value: string | null; options: [string, string][]; onChange: (value: string | null) => void }) {
  return (
    <select className="filter" aria-label={label} value={value ?? ''} onChange={(event) => onChange(event.target.value || null)}>
      <option value="">{label}</option>
      {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
  );
}

export function Pager({ meta, onPage }: { meta: Paged<unknown>['meta']; onPage: (page: number) => void }) {
  if (meta.last_page <= 1) return null;
  return (
    <nav className="pager" aria-label="Pages">
      <span>{meta.from} to {meta.to} of {meta.total}</span>
      <button className="button small" disabled={meta.current_page === 1} onClick={() => onPage(meta.current_page - 1)}>Previous</button>
      <button className="button small" disabled={meta.current_page === meta.last_page} onClick={() => onPage(meta.current_page + 1)}>Next</button>
    </nav>
  );
}

export function PageHead({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className="actions">{children}</div>}
    </div>
  );
}

export function Empty({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return <div className="empty"><h2>{title}</h2><p>{text}</p>{children}</div>;
}

/** The list on the screen, with its filters, as a file. */
export function Export({ list, query }: { list: 'members' | 'bookings' | 'payments'; query: string }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const save = async (format: 'xlsx' | 'csv') => {
    setBusy(true);
    await download(`/export/${list}?${query ? `${query.slice(1)}&` : ''}format=${format}`).catch((e: Error) => toast(e.message));
    setBusy(false);
  };

  return (
    <>
      <button className="button" onClick={() => save('xlsx')} disabled={busy}>Save for Excel</button>
      <button className="button" onClick={() => save('csv')} disabled={busy}>Save as CSV</button>
    </>
  );
}
