import { describe, expect, test } from 'vitest';

/*
 * Opens the pages of a website that is running, for example:
 *   SITE_URL=http://localhost:8000 npx vitest run tests/pages.test.ts
 * It only reads. Without SITE_URL these tests are skipped.
 */
const site = process.env.SITE_URL ?? '';

const PAGES: [path: string, title: string, text: string][] = [
  ['/', 'Spelthorne Community Tennis', 'Tennis for everyone'],
  ['/group-coaching', 'Group coaching', 'Ask for a free session'],
  ['/membership', 'Membership', 'Choose this plan'],
  ['/membership/pickleball-plan', 'Pickleball Plan', 'Nothing is charged now'],
  ['/about', 'About us', 'DBS checked'],
  ['/contact', 'Contact us', 'Where we play'],
  ['/terms', 'Terms and conditions', 'Governing law'],
  ['/privacy-policy', 'Privacy policy', 'Stripe'],
  ['/refund-policy', 'Refunds and cancellation', 'How to cancel'],
  ['/delete-account', 'Delete your account', 'within 30 days'],
  ['/admin/login', 'Admin Panel', 'Log in'],
];

describe.skipIf(!site)('a running website', () => {
  test.each(PAGES)('%s', async (path, title, text) => {
    const answer = await fetch(site + path);
    const html = await answer.text();
    expect(answer.status).toBe(200);
    expect(/<title>([^<]*)/.exec(html)?.[1]).toContain(title);
    expect(html).toContain(text);
    expect(answer.headers.get('x-content-type-options')).toBe('nosniff');
    expect(answer.headers.get('x-powered-by')).toBeNull();

    // Every picture, script and style of the page is there.
    const files = [...new Set([...html.matchAll(/(?:src|href)="(\/[^"#?]+\.(?:js|css|jpg|png|svg|woff2))/g)].map(([, file]) => file))];
    expect(files.length).toBeGreaterThan(2);
    for (const file of files) expect((await fetch(site + file, { method: 'HEAD' })).status, file).toBe(200);
  });

  test('links inside the website all lead somewhere', async () => {
    const pages = await Promise.all(PAGES.map(async ([path]) => (await fetch(site + path)).text()));
    const links = new Set(pages.flatMap((html) => [...html.matchAll(/<a [^>]*href="(\/[^"#]*)/g)].map(([, link]) => link.replaceAll('&amp;', '&'))));
    expect(links.size).toBeGreaterThan(12);
    for (const link of links) expect((await fetch(site + link)).status, link).toBe(200);
  });

  test('unknown pages, old addresses and the door of the Admin Panel', async () => {
    const open = (path: string) => fetch(site + path, { redirect: 'manual' });
    expect((await open('/nothing')).status).toBe(404);
    expect((await open('/membership/nothing')).status).toBe(404);
    expect((await open('/product/adult-plan')).headers.get('location')).toBe('/membership/adult-plan');
    expect((await open('/admin/parents')).headers.get('location')).toMatch(/\/admin\/login/);
    expect((await open('/robots.txt')).status).toBe(200);
  });

  test('the app gets its answers as JSON from any address, and nothing without a login', async () => {
    const plans = await fetch(`${site}/api/plans`);
    expect(plans.headers.get('access-control-allow-origin')).toBe('*');
    expect((await plans.json()).data.length).toBeGreaterThan(0);
    const lost = await fetch(`${site}/api/nothing`);
    expect([lost.status, lost.headers.get('content-type')]).toEqual([404, expect.stringContaining('json')]);
    expect((await fetch(`${site}/api/profile`)).status).toBe(401);
    expect((await fetch(`${site}/api/admin/parents`)).status).toBe(401);
  });
});
