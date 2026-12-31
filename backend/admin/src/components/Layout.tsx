import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { api, session, useApi } from '../api';
import { FormDrawer, Icon, Input, Logo, useToast } from './ui';

const MENU: [string, [string, string][]][] = [
  ['', [['/', 'Dashboard'], ['/calendar', 'Calendar'], ['/classes', 'Classes and trials'], ['/bookings', 'Bookings'], ['/results', 'Trial results']]],
  ['People', [['/parents', 'Parents'], ['/players', 'Players'], ['/coaches', 'Coaches'], ['/import', 'Import members']]],
  ['Memberships', [['/members', 'Members'], ['/payments', 'Payments'], ['/plans', 'Plans'], ['/orders', 'Sold on the website']]],
  ['Club', [['/free-sessions', 'Free session requests'], ['/news', 'Banners and messages'], ['/reports', 'Reports']]],
  ['Settings', [['/lists', 'Sports and locations'], ['/content', 'Website and app texts'], ['/forms', 'Website forms and keys']]],
];

export function Layout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const me = useApi<{ data: { name: string; email: string } }>('/me');

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  const [password, setPassword] = useState(false);
  const toast = useToast();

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
          {MENU.map(([group, links]) => (
            <div key={group}>
              {group && <h2>{group}</h2>}
              {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}
            </div>
          ))}
        </nav>
        <div className="me">
          <strong>{me.data?.data.name ?? '\u00a0'}</strong>
          <button onClick={() => setPassword(true)}>Change password</button>
          <button onClick={logOut}>Log out</button>
        </div>
      </aside>
      <main><Outlet /></main>
      {password && (
        <FormDrawer
          title="Change password"
          save="Change password"
          onClose={() => setPassword(false)}
          submit={async (values) => {
            await api('PUT', '/password', values);
            toast('Password changed');
          }}
        >
          <Input label="Current password" name="current_password" type="password" autoComplete="current-password" placeholder="Your password now" />
          <Input label="New password" name="password" type="password" autoComplete="new-password" placeholder="Choose a new password" minLength={12} hint="At least 12 characters. Your other devices will be logged out." />
        </FormDrawer>
      )}
    </div>
  );
}
