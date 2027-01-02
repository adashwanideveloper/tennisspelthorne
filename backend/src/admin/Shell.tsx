'use client';

import { ChevronDown, ExternalLink, KeyRound, LogOut, Menu as MenuIcon, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { CLUB, SHORT_NAME } from '@/brand';
import { initials } from '@/shared/format';
import { useAccess } from './access';
import { api } from './api';
import { Empty } from './list';
import { isAt, MENU, SMALL_MENU, type Item } from './menu';
import { FormDrawer, Input, Menu, useToast } from './ui';

/** From this width on the menu stands beside the page. Below it, it slides in over the page. Same value in styles.css. */
const DESKTOP = '(min-width: 1024px)';
const watchWidth = (changed: () => void) => {
  const media = matchMedia(DESKTOP);
  media.addEventListener('change', changed);
  return () => media.removeEventListener('change', changed);
};

const ALL = MENU.flatMap((entry) => (entry.items ?? [entry]).map((item) => ({ item, group: entry.items && entry.label })));

/** The menu, the bar at the top and the page between them. */
export function Shell({ small: startsSmall, phone, children }: { small: boolean; phone: boolean; children: ReactNode }) {
  const { me, may } = useAccess();
  const pathname = usePathname();
  // The server does not know the width of the screen. It only knows whether a phone is asking.
  const desktop = useSyncExternalStore(watchWidth, () => matchMedia(DESKTOP).matches, () => !phone);
  const [small, setSmall] = useState(startsSmall);
  const [drawer, setDrawer] = useState(false);
  // The groups are closed until someone opens one.
  const [group, setGroup] = useState<{ label: string; top: number } | null>(null);
  const [password, setPassword] = useState(false);
  const side = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const toast = useToast();
  const rail = desktop && small;

  const can = (item: Item) => (item.full ? me.is_full : !item.section || may(item.section));
  const menu = MENU.map((entry) => (entry.items ? { ...entry, items: entry.items.filter(can) } : entry)).filter((entry) => (entry.items ? entry.items.length > 0 : can(entry)));
  const here = ALL.find(({ item }) => isAt(item, pathname));
  const allowed = !here || can(here.item);

  useEffect(() => {
    setDrawer(false);
    setGroup(null);
  }, [desktop]);

  useEffect(() => {
    setDrawer(false);
    if (rail) setGroup(null);
    window.scrollTo(0, 0);
  }, [pathname]);

  // The list beside the small menu and the menu over the page close with Escape and with a click outside.
  const floating = drawer || (rail && group !== null);
  useEffect(() => {
    if (!floating) return;
    const close = () => {
      setDrawer(false);
      if (rail) setGroup(null);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      close();
      toggle.current?.focus();
    };
    const outside = (event: PointerEvent) => {
      const at = event.target as Node;
      if (!side.current?.contains(at) && !toggle.current?.contains(at)) close();
    };
    document.addEventListener('keydown', key);
    document.addEventListener('pointerdown', outside);
    return () => {
      document.removeEventListener('keydown', key);
      document.removeEventListener('pointerdown', outside);
    };
  }, [floating, rail]);

  // Browsers, above all Safari, keep a page they have left and show it again with "Back", also after logging out.
  useEffect(() => {
    const again = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      document.documentElement.style.visibility = 'hidden';
      location.reload();
    };
    addEventListener('pageshow', again);
    return () => removeEventListener('pageshow', again);
  }, []);

  const switchMenu = () => {
    if (!desktop) return setDrawer(!drawer);
    // Kept for a year, so the next visit starts the same way.
    document.cookie = `${SMALL_MENU}=${small ? 0 : 1}; path=/admin; max-age=31536000; samesite=lax`;
    setSmall(!small);
    setGroup(null);
  };
  // A new page load, so nothing of this login stays in the browser.
  const logOut = () => {
    api('POST', '/logout').catch(() => {}).finally(() => location.assign('/admin/login'));
  };
  const shown = desktop ? !small : drawer;
  const ToggleIcon = desktop ? (small ? PanelLeftOpen : PanelLeftClose) : drawer ? X : MenuIcon;

  return (
    <div className={`shell ${rail ? 'rail' : ''} ${drawer ? 'drawer-open' : ''}`}>
      <a className="skip" href="#page">Skip the menu</a>

      <aside ref={side} className="side" inert={!desktop && !drawer}>
        <Link className="brand" href="/admin" aria-label={`${CLUB}, dashboard`}>
          <img src="/brand/mark.png" alt="" width={62} height={22} />
          <span>{SHORT_NAME}<small>Admin Panel</small></span>
        </Link>
        <nav aria-label="Main">
          {menu.map(({ label, icon: Icon, items, ...link }) => {
            if (!items) {
              const active = here?.item.label === label;
              return <Link key={label} className={active ? 'item active' : 'item'} href={(link as Item).href} aria-current={active ? 'page' : undefined} title={rail ? label : undefined}><Icon size={20} aria-hidden="true" /><span>{label}</span></Link>;
            }
            const open = group?.label === label;
            return (
              <div key={label} className={open ? 'group open' : 'group'}>
                <button
                  type="button"
                  className={here?.group === label ? 'item here' : 'item'}
                  aria-expanded={open}
                  title={rail ? label : undefined}
                  onClick={(event) => setGroup(open ? null : { label, top: Math.min(event.currentTarget.getBoundingClientRect().top, innerHeight - items.length * 42 - 70) })}
                >
                  <Icon size={20} aria-hidden="true" /><span>{label}</span><ChevronDown className="chevron" size={18} aria-hidden="true" />
                </button>
                {open && (
                  <div className="sub" style={rail ? { top: group.top } : undefined}>
                    {rail && <strong>{label}</strong>}
                    {items.map((item) => <Link key={item.href} className={here?.item === item ? 'active' : ''} href={item.href} aria-current={here?.item === item ? 'page' : undefined}>{item.label}</Link>)}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </aside>
      <div className="shade" aria-hidden="true" />

      <div className="page">
        <header className="bar">
          <button ref={toggle} type="button" className="icon-button toggle" onClick={switchMenu} aria-expanded={shown} aria-label={shown ? 'Close the menu' : 'Open the menu'} title={shown ? 'Close the menu' : 'Open the menu'}><ToggleIcon size={22} aria-hidden="true" /></button>
          <p className="crumbs">{allowed && here && <>{here.group && <span>{here.group}</span>}{pathname === here.item.href ? <b>{here.item.label}</b> : <Link href={here.item.href}>{here.item.label}</Link>}</>}</p>
          <Menu
            label={`${me.name}, ${me.role}`}
            className="user"
            actions={[
              { label: 'Change password', icon: KeyRound, onSelect: () => setPassword(true) },
              { label: 'Open the website', icon: ExternalLink, href: '/' },
              { label: 'Log out', icon: LogOut, onSelect: logOut },
            ]}
          >
            <i aria-hidden="true">{initials(me.name)}</i><span>{me.name}<small>{me.role}</small></span><ChevronDown size={18} aria-hidden="true" />
          </Menu>
        </header>
        <main id="page" tabIndex={-1}>
          {allowed ? children : <Empty title="Your role does not include this page" text={`You are logged in as ${me.role}. An Admin with full access can change what this role sees.`} />}
        </main>
      </div>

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
