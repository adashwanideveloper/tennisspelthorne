'use client';

import { ChevronLeft, ChevronRight, Search, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Fragment, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import type { Paged } from '@/shared/types';
import type { useApi } from './api';
import { Loading, Problem } from './ui';

/* ---------- The head of a page ---------- */

export function PageHead({ title, sub, back, children }: { title: string; sub?: ReactNode; back?: [href: string, label: string]; children?: ReactNode }) {
  useEffect(() => {
    document.title = `${title} | Admin Panel`;
  }, [title]);

  return (
    <header className="page-head">
      <div>
        {back && <Link className="back" href={back[0]}><ChevronLeft size={18} aria-hidden="true" />{back[1]}</Link>}
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
      {children && <div className="actions">{children}</div>}
    </header>
  );
}

/** A few numbers in a row. Each can open the list behind it. */
export function Stats({ items }: { items: { label: string; value: ReactNode; note?: ReactNode; href?: string }[] }) {
  return (
    <div className="stats" data-count={items.length}>
      {items.map(({ label, value, note, href }) => {
        const inside = <><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</>;
        return href ? <Link key={label} href={href}>{inside}</Link> : <div key={label}>{inside}</div>;
      })}
    </div>
  );
}

/** A few numbers side by side, the largest fills the row. */
export function Bars({ items }: { items: [label: string, value: number][] }) {
  const most = Math.max(1, ...items.map(([, value]) => value));
  return <dl className="bars">{items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd><i style={{ width: `${(value / most) * 100}%` }} className={value ? '' : 'none'} /><b>{value}</b></dd></div>)}</dl>;
}

/* ---------- Search and filters ---------- */

/** Search text, filters and page number live in the address bar, so Back returns to the same list. */
export function useListQuery() {
  const params = useSearchParams();
  const set = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(location.search);
    if (!('page' in changes)) next.delete('page');
    for (const [key, value] of Object.entries(changes)) value ? next.set(key, value) : next.delete(key);
    history.replaceState(null, '', next.size > 0 ? `?${next}` : location.pathname);
  };

  return { params, set, query: params.size ? `?${params}` : '' };
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  const [text, setText] = useState(value);
  const sent = useRef(value);
  const latest = useRef(onChange);
  latest.current = onChange;

  useEffect(() => {
    if (text === sent.current) return;
    const timer = setTimeout(() => {
      sent.current = text;
      latest.current(text);
    }, 250);
    return () => clearTimeout(timer);
  }, [text]);

  // The list was opened again from the menu, without the search.
  useEffect(() => {
    if (value === sent.current) return;
    sent.current = value;
    setText(value);
  }, [value]);

  return (
    <div className="search">
      <Search size={18} aria-hidden="true" />
      <input type="search" value={text} onChange={(event) => setText(event.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </div>
  );
}

export function Filter({ label, value, options, onChange }: { label: string; value: string | null; options: [string, string][]; onChange: (value: string | null) => void }) {
  return (
    <select className={value ? 'filter on' : 'filter'} aria-label={label} value={value ?? ''} onChange={(event) => onChange(event.target.value || null)}>
      <option value="">{label}</option>
      {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
  );
}

/** The search and the filters above a list. Where there is little room, the filters wait behind a button. */
export function Filters({ list: { params, set }, search, children }: { list: Pick<ReturnType<typeof useListQuery>, 'params' | 'set'>; search?: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const inUse = [...params.keys()].filter((key) => !['search', 'page', 'age_max'].includes(key));

  return (
    <div className={open ? 'filters open' : 'filters'}>
      {search && <SearchBox value={params.get('search') ?? ''} onChange={(text) => set({ search: text })} placeholder={search} />}
      {children && (
        <>
          <button type="button" className="button more" aria-expanded={open} onClick={() => setOpen(!open)}><SlidersHorizontal size={18} aria-hidden="true" />Filters{inUse.length > 0 && <b>{inUse.length}</b>}</button>
          <div className="filter-fields">
            {children}
            {inUse.length > 0 && <button type="button" className="link" onClick={() => set(Object.fromEntries([...inUse, 'age_max'].map((key) => [key, null])))}>Clear filters</button>}
          </div>
        </>
      )}
    </div>
  );
}

/* ---------- Lists ---------- */

export type Column<T> = {
  /** The head of the column. On small screens it stands beside the value. */
  head: string;
  cell: (row: T) => ReactNode;
  /** `main` names the row and opens it, `status` stands beside the name on small screens. */
  kind?: 'main' | 'status' | 'actions';
  /** Left out where the table is too narrow for every column. */
  room?: 'some' | 'much';
};

type TableProps<T> = {
  rows: T[];
  columns: (Column<T> | false)[];
  /** What opens with a click on a row: a page, or something on this page. */
  href?: (row: T) => string;
  onOpen?: (row: T) => void;
};

/** A table that turns into cards where there is no room for columns, so nothing is cut off or squeezed. */
export function Table<T extends { id: number | string }>({ rows, columns, href, onOpen }: TableProps<T>) {
  const router = useRouter();
  const shown = columns.filter((column) => !!column);
  const opens = !!href || !!onOpen;
  const arrow = opens && !shown.some((column) => column.kind === 'actions');
  const names = ({ kind, room }: Column<T>, ...more: (string | false)[]) => [kind && `is-${kind}`, room, ...more].filter(Boolean).join(' ') || undefined;

  const open = (event: MouseEvent, row: T) => {
    if ((event.target as Element).closest('a, button, input, label') || getSelection()?.toString()) return;
    if (href) router.push(href(row));
    else onOpen!(row);
  };

  return (
    <table className="list">
      <thead>
        <tr>{shown.map((column) => <th key={column.head} className={names(column)}>{column.kind === 'actions' ? <span className="sr">{column.head}</span> : column.head}</th>)}{arrow && <th aria-hidden="true" />}</tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} className={opens ? 'opens' : undefined} onClick={opens ? (event) => open(event, row) : undefined}>
            {shown.map((column) => {
              const { head, cell, kind } = column;
              const value = cell(row);
              const empty = value === null || value === undefined || value === '' || value === false;
              return (
                <td key={head} data-label={head} className={names(column, empty && 'is-empty')}>
                  {kind !== 'main' ? <div>{value}</div> : href ? <Link className="who" href={href(row)} prefetch={false}>{value}</Link> : onOpen ? <button type="button" className="who" onClick={() => onOpen(row)}>{value}</button> : <div className="who">{value}</div>}
                </td>
              );
            })}
            {arrow && <td className="arrow" aria-hidden="true"><ChevronRight size={18} /></td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A list from the server with everything around it: loading, a problem, nothing found, and its pages. */
export function PagedTable<T extends { id: number }>({ list, onPage, empty, ...table }: Omit<TableProps<T>, 'rows'> & { list: Pick<ReturnType<typeof useApi<Paged<T>>>, 'data' | 'error' | 'loading' | 'reload'>; onPage: (page: string) => void; empty: [title: string, text: string] }) {
  const { data, error, loading, reload } = list;
  if (error) return <Problem message={error} retry={reload} />;
  if (!data) return <Loading />;
  if (data.data.length === 0) return <Empty title={empty[0]} text={empty[1]} />;

  return (
    <section className={loading ? 'panel busy' : 'panel'}>
      <Table rows={data.data} {...table} />
      <Pager meta={data.meta} onPage={(page) => onPage(String(page))} />
    </section>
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

export function Empty({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return <div className="empty"><h2>{title}</h2><p>{text}</p>{children}</div>;
}

/** Name and value, one under the other. What has no value is passed as false and left out. */
export function Facts({ items, className = '' }: { items: ([label: string, value: ReactNode, note?: ReactNode] | false | null | undefined | '' | 0)[]; className?: string }) {
  return (
    <dl className={`facts ${className}`}>
      {items.map((item) => item && <div key={item[0]}><dt>{item[0]}</dt><dd>{item[1]}{item[2] && <small>{item[2]}</small>}</dd></div>)}
    </dl>
  );
}

/** Parts of a sentence, joined with commas. Empty ones are left out. */
export const join = (...parts: (ReactNode | false | null | undefined)[]) => parts.filter(Boolean).map((part, index) => <Fragment key={index}>{index > 0 && ', '}{part}</Fragment>);

/** "1 parent", "2 parents", or with its own plural "2 families". */
export const count = (number: number, one: string, many = `${one}s`) => `${number} ${number === 1 ? one : many}`;
