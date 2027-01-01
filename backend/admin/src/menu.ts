import { CalendarDays, ChartColumn, Globe, IdCard, LayoutDashboard, Settings, Users, type LucideIcon } from 'lucide-react';
import type { Section } from './access';

export type Item = {
  to: string;
  label: string;
  /** Who sees it: users whose role includes this section, or only Admins with full access. */
  section?: Section;
  full?: boolean;
  /** Pages that belong to it but have another address. */
  also?: string;
};
export type Group = { label: string; icon: LucideIcon; items: Item[] } | (Item & { icon: LucideIcon; items?: undefined });

export const MENU: Group[] = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/' },
  {
    label: 'Schedule',
    icon: CalendarDays,
    items: [
      { to: '/calendar', label: 'Calendar', section: 'schedule', also: '/sessions' },
      { to: '/classes', label: 'Classes and trials', section: 'schedule' },
      { to: '/bookings', label: 'Bookings', section: 'bookings' },
      { to: '/results', label: 'Trial results', section: 'bookings' },
    ],
  },
  {
    label: 'People',
    icon: Users,
    items: [
      { to: '/parents', label: 'Parents', section: 'people' },
      { to: '/players', label: 'Players', section: 'people' },
      { to: '/coaches', label: 'Coaches', section: 'coaches' },
      { to: '/import', label: 'Import members', section: 'import' },
    ],
  },
  {
    label: 'Memberships',
    icon: IdCard,
    items: [
      { to: '/members', label: 'Members', section: 'members' },
      { to: '/payments', label: 'Payments', section: 'payments' },
      { to: '/plans', label: 'Plans', section: 'plans' },
      { to: '/orders', label: 'Sold on the website', section: 'orders' },
    ],
  },
  {
    label: 'Website and app',
    icon: Globe,
    items: [
      { to: '/free-sessions', label: 'Free session requests', section: 'requests' },
      { to: '/news', label: 'Banners and messages', section: 'news' },
      { to: '/content', label: 'Website and app texts', section: 'content' },
      { to: '/forms', label: 'Website forms and keys', section: 'forms' },
    ],
  },
  { label: 'Reports', icon: ChartColumn, to: '/reports', section: 'reports' },
  {
    label: 'Settings',
    icon: Settings,
    items: [
      { to: '/lists', label: 'Sports and locations', section: 'lists' },
      { to: '/team', label: 'Team and roles', full: true },
    ],
  },
];

/** Whether an address belongs to a page of the menu: /players/7 belongs to Players. */
export const isAt = (item: Item, pathname: string) => [item.to, item.also].some((to) => to && (pathname === to || (to !== '/' && pathname.startsWith(`${to}/`))));
