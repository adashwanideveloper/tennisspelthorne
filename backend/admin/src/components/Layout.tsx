import { ChevronDown, ExternalLink, KeyRound, LogOut, Menu as MenuIcon, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import brand from '../../../resources/brand/brand.json';
import { useAccess } from '../access';
import { api, session } from '../api';
import { initials } from '../format';
import { isAt, MENU, type Item } from '../menu';
import { FormDrawer, Input, Menu, useToast } from './ui';

/** From this width on the menu stands beside the page. Below it, it slides in over the page. Same value in styles.css. */
const DESKTOP = '(min-width: 1024px)';
/** Whether someone made the menu small is kept for the next visit. */
const SMALL_MENU = 'admin_menu_small';

export function Layout() {
  const { me, may } = useAccess();
  const { pathname } = useLocation();
  const [desktop, setDesktop] = useState(() => matchMedia(DESKTOP).matches);
  const [small, setSmall] = useState(() => localStorage.getItem(SMALL_MENU) === '1');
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
  const here = menu.flatMap((entry) => (entry.items ?? [entry]).filter((item) => isAt(item, pathname)).map((item) => ({ item, group: entry.items && entry.label })))[0];

  useEffect(() => {
    const media = matchMedia(DESKTOP);
    const update = () => {
      setDesktop(media.matches);
      setDrawer(false);
      setGroup(null);
    };
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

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

  const switchMenu = () => {
    if (!desktop) return setDrawer(!drawer);
    localStorage.setItem(SMALL_MENU, small ? '0' : '1');
    setSmall(!small);
    setGroup(null);
  };
  const logOut = () => {
    api('POST', '/logout').catch(() => {}).finally(() => session.end());
  };
  const shown = desktop ? !small : drawer;
  const ToggleIcon = desktop ? (small ? PanelLeftOpen : PanelLeftClose) : drawer ? X : MenuIcon;

  return (
    <div className={`shell ${rail ? 'rail' : ''} ${drawer ? 'drawer-open' : ''}`}>
      <a className="skip" href="#page" onClick={(event) => { event.preventDefault(); document.getElementById('page')?.focus(); }}>Skip the menu</a>

      <aside ref={side} className="side" inert={!desktop && !drawer}>
        <Link className="brand" to="/" aria-label={`${brand.name}, dashboard`}>
          <img src="/brand/mark.png" alt="" width={62} height={22} />
          <span>{brand.short_name}<small>Admin Panel</small></span>
        </Link>
        <nav aria-label="Main">
          {menu.map(({ label, icon: Icon, items, ...link }) => {
            if (!items) {
              const active = here?.item.label === label;
              return <Link key={label} className={active ? 'item active' : 'item'} to={(link as Item).to} aria-current={active ? 'page' : undefined} title={rail ? label : undefined}><Icon size={20} aria-hidden="true" /><span>{label}</span></Link>;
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
                    {items.map((item) => <Link key={item.to} className={here?.item === item ? 'active' : ''} to={item.to} aria-current={here?.item === item ? 'page' : undefined}>{item.label}</Link>)}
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
          <p className="crumbs">{here?.group && <span>{here.group}</span>}{here && (pathname === here.item.to ? <b>{here.item.label}</b> : <Link to={here.item.to}>{here.item.label}</Link>)}</p>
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
        <main id="page" tabIndex={-1}><Outlet /></main>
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
