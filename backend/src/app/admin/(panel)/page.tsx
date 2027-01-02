'use client';

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useAccess } from '@/admin/access';
import { useApi } from '@/admin/api';
import { Bars, PageHead, Stats } from '@/admin/list';
import { MENU } from '@/admin/menu';
import { Avatar, Loading, Problem } from '@/admin/ui';
import { date } from '@/shared/format';
import type { Dashboard } from '@/shared/types';

export default function DashboardPage() {
  const { data, error, reload } = useApi<{ data: Dashboard }>('/dashboard');
  const { me, may } = useAccess();

  if (!data) return error ? <Problem message={error} retry={reload} /> : <Loading />;
  const { people, coaches, plans, new_requests, orders_to_pay } = data.data;
  const switchedOff = (number: number) => (number ? `${number} switched off` : 'None switched off');

  const numbers = [
    people && { label: 'Active parents', value: people.parents.active, note: `${people.parents.new_this_month} joined this month`, href: '/admin/parents' },
    people && { label: 'Active players', value: people.players.active, note: `${people.players.new_this_month} added this month`, href: '/admin/players' },
    coaches && { label: 'Coaches', value: coaches.active, note: switchedOff(coaches.inactive), href: '/admin/coaches' },
    plans && { label: 'Plans on sale', value: plans.active, note: switchedOff(plans.inactive), href: '/admin/plans' },
  ].filter((item) => !!item);
  const waiting = [
    { number: new_requests, text: ['new request for a free session', 'new requests for a free session'], href: '/admin/free-sessions?status=new' },
    { number: orders_to_pay, text: ['membership from the website to be paid', 'memberships from the website to be paid'], href: '/admin/orders?status=requested' },
  ].filter(({ number }) => number !== null);
  const todo = waiting.filter(({ number }) => number !== 0);
  const pages = MENU.flatMap((entry) => entry.items ?? [entry]).filter((item) => item.section && may(item.section));

  return (
    <>
      <PageHead title="Dashboard" sub={new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} />
      {numbers.length > 0 && <Stats items={numbers} />}

      <div className={people ? 'columns' : 'columns even'}>
        {people && (
          <section className="panel">
            <div className="panel-head"><h2>Newest players</h2><Link href="/admin/players">All players</Link></div>
            {people.newest.length === 0 ? <p className="note">Players appear here once a parent adds a child in the app.</p> : (
              <ul className="rows links">
                {people.newest.map((player) => (
                  <li key={player.id}>
                    <Link href={`/admin/players/${player.id}`} prefetch={false}>
                      <Avatar name={player.name} id={player.id} photo={player.photo_url} />
                      <span>{player.name}<small>Age {player.age}, parent {player.parent.name}</small></span>
                      <small>{date(player.joined_on)}</small>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
        <div className="stack">
          {waiting.length > 0 && (
            <section className="panel first">
              <div className="panel-head"><h2>To do</h2></div>
              {todo.length === 0 ? <p className="note">Everything is done.</p> : (
                <ul className="rows links">
                  {todo.map(({ number, text, href }) => <li key={href}><Link href={href}><b className="number">{number}</b><span>{text[number === 1 ? 0 : 1]}</span><ChevronRight size={18} aria-hidden="true" /></Link></li>)}
                </ul>
              )}
            </section>
          )}
          {people && (
            <section className="panel">
              <div className="panel-head"><h2>Players by age</h2></div>
              <Bars items={people.age_groups.map((group) => [group.label, group.count])} />
            </section>
          )}
        </div>
        {numbers.length === 0 && pages.length > 0 && (
          <section className="panel">
            <div className="panel-head"><h2>Your pages</h2></div>
            <ul className="rows links">{pages.map((page) => <li key={page.href}><Link href={page.href}><span>{page.label}</span><ChevronRight size={18} aria-hidden="true" /></Link></li>)}</ul>
          </section>
        )}
      </div>
      {pages.length === 0 && !me.is_full && <section className="panel"><p className="note">Your role ({me.role}) has no pages yet. An Admin with full access can change that under Settings, Team and roles.</p></section>}
    </>
  );
}
