import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { api, session, useApi } from '../api';
import { Icon, Logo } from './ui';

const MENU = [
  ['/', 'Dashboard'],
  ['/parents', 'Parents'],
  ['/players', 'Players'],
  ['/coaches', 'Coaches'],
  ['/plans', 'Membership plans'],
  ['/orders', 'Memberships sold'],
  ['/free-sessions', 'Free sessions'],
  ['/lists', 'Sports and locations'],
  ['/content', 'Website and app texts'],
];

export function Layout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const me = useApi<{ data: { name: string; email: string } }>('/me');

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  const logOut = () => {
    api('POST', '/logout').catch(() => {}).finally(() => session.end());
  };

  return (
    <div className="shell">
      <aside className={open ? 'side open' : 'side'}>
        <div className="brand">
          <a href="/" title="Open the website"><Logo height={64} /></a>
          <button className="icon-button menu-button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu"><Icon name={open ? 'close' : 'menu'} /></button>
        </div>
        <nav aria-label="Main">
          {MENU.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
        </nav>
        <div className="me">
          <strong>{me.data?.data.name ?? '\u00a0'}</strong>
          <button onClick={logOut}>Log out</button>
        </div>
      </aside>
      <main><Outlet /></main>
    </div>
  );
}
