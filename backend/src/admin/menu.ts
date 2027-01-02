import { Globe, IdCard, LayoutDashboard, Settings, Users, type LucideIcon } from 'lucide-react';
import type { Section } from '@/shared/sections';

export type Item = {
  href: string;
  label: string;
  /** Who sees it: users whose role includes this section, or only Admins with access to everything. */
  section?: Section;
  full?: boolean;
};
export type Group = { label: string; icon: LucideIcon; items: Item[] } | (Item & { icon: LucideIcon; items?: undefined });

export const MENU: Group[] = [
  { label: 'Dashboard', icon: LayoutDashboard, href: '/admin' },
  {
    label: 'People',
    icon: Users,
    items: [
      { href: '/admin/parents', label: 'Parents', section: 'people' },
      { href: '/admin/players', label: 'Players', section: 'people' },
      { href: '/admin/coaches', label: 'Coaches', section: 'coaches' },
    ],
  },
  {
    label: 'Memberships',
    icon: IdCard,
    items: [
      { href: '/admin/plans', label: 'Plans', section: 'plans' },
      { href: '/admin/orders', label: 'Sold on the website', section: 'orders' },
    ],
  },
  {
    label: 'Website and app',
    icon: Globe,
    items: [
      { href: '/admin/free-sessions', label: 'Free session requests', section: 'requests' },
      { href: '/admin/content', label: 'Website and app texts', section: 'content' },
    ],
  },
  {
    label: 'Settings',
    icon: Settings,
    items: [
      { href: '/admin/lists', label: 'Sports and locations', section: 'lists' },
      { href: '/admin/team', label: 'Team and roles', full: true },
    ],
  },
];

/** The cookie that remembers that somebody has made the menu small. */
export const SMALL_MENU = 'admin_menu_small';

/** Whether an address belongs to a page of the menu: /admin/players/7 belongs to Players. */
export const isAt = ({ href }: Item, pathname: string) => pathname === href || (href !== '/admin' && pathname.startsWith(`${href}/`));
