import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useApi } from './api';
import { Empty } from './components/list';
import { Loading, Problem } from './components/ui';

/** The parts of the Admin Panel a role can have, the same names as in backend/app/Enums/Section.php. */
export type Section = 'schedule' | 'bookings' | 'people' | 'coaches' | 'import' | 'members' | 'payments' | 'plans' | 'orders' | 'requests' | 'news' | 'content' | 'forms' | 'reports' | 'lists';
export type Level = 'see' | 'change';
export type Me = { id: number; name: string; email: string; role: string; is_full: boolean; access: Partial<Record<Section, Level>> };

type Access = {
  me: Me;
  /** Whether this user can see a part of the Admin Panel, or also change it. */
  may: (section: Section, change?: boolean) => boolean;
};

const AccessContext = createContext<Access | null>(null);
export const useAccess = () => useContext(AccessContext)!;

/** Who is logged in and what the role of this user includes. The server checks every request again. */
export function AccessProvider({ children }: { children: ReactNode }) {
  const { data, error, reload } = useApi<{ data: Me }>('/me');

  // The server refused something, so the role has changed since the page was opened.
  useEffect(() => {
    window.addEventListener('access', reload);
    return () => window.removeEventListener('access', reload);
  }, [reload]);

  const me = data?.data;
  const may = useCallback((section: Section, change = false) => (change ? me?.access[section] === 'change' : !!me?.access[section]), [me]);
  const value = useMemo(() => me && { me, may }, [me, may]);

  if (!value) return error ? <main><Problem message={error} retry={reload} /></main> : <Loading />;
  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>;
}

/** A page for users whose role includes this section, or with `full` only for Admins with full access. */
export function Only({ section, full, children }: { section?: Section; full?: boolean; children: ReactNode }) {
  const { me, may } = useAccess();
  const allowed = full ? me.is_full : section ? may(section) : true;
  return allowed ? children : <Empty title="Your role does not include this page" text={`You are logged in as ${me.role}. An Admin with full access can change what this role sees.`} />;
}
