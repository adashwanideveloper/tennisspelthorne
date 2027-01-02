'use client';

import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import type { Me, Section } from '@/shared/sections';

type Access = {
  me: Me;
  /** Whether this user can see a part of the Admin Panel, or also change it. */
  may: (section: Section, change?: boolean) => boolean;
};

const AccessContext = createContext<Access | null>(null);
export const useAccess = () => useContext(AccessContext)!;

/** Who is logged in and what the role of this user includes. The server checks every request again. */
export function AccessProvider({ me, children }: { me: Me; children: ReactNode }) {
  const router = useRouter();

  // The server refused something, so the role has changed. The frame of the page asks again who this is.
  useEffect(() => {
    const refresh = () => router.refresh();
    window.addEventListener('access', refresh);
    return () => window.removeEventListener('access', refresh);
  }, [router]);

  const may = useCallback((section: Section, change = false) => (change ? me.access[section] === 'change' : !!me.access[section]), [me]);
  const value = useMemo(() => ({ me, may }), [me, may]);
  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>;
}
