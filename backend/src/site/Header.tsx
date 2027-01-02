'use client';

import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CLUB } from '@/brand';
import { COURTS, FREE_SESSION, OUR_APP } from './facts';

const MENU = [
  ['/', 'Home'],
  ['/group-coaching', 'Group coaching'],
  ['/membership', 'Membership'],
  ['/about', 'About us'],
  ['/contact', 'Contact'],
];

/** The logo, the menu and the button for a free session. On phones and tablets the menu opens with a button. */
export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => !header.current?.contains(event.target as Node) && setOpen(false);
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <header className={open ? 'top open' : 'top'} ref={header}>
      <div className="wide">
        <Link className="home" href="/"><img className="logo" src="/brand/logo.png" alt={CLUB} height="64" /></Link>
        <nav className="menu" id="menu" aria-label="Main" onClick={(event) => (event.target as Element).closest('a') && setOpen(false)}>
          {MENU.map(([href, label]) => <Link key={href} href={href} className={href === '/' ? 'phones' : undefined} aria-current={pathname === href ? 'page' : undefined}>{label}</Link>)}
          <a href={COURTS}>Courts</a>
          <Link className="phones" href={OUR_APP}>Already a player? Our app</Link>
        </nav>
        <Link className="button" href={FREE_SESSION} aria-label="Book a free session"><span className="long">Book a free session</span><span className="short">Free session</span></Link>
        <button className="menu-button" type="button" ref={button} aria-expanded={open} aria-controls="menu" aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <X className="icon" /> : <Menu className="icon" />}</button>
      </div>
    </header>
  );
}
