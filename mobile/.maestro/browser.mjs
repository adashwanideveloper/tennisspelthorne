// Opens the website and the Admin Panel in the browser of a simulated phone and takes a picture of each step.
// Part of .github/workflows/app-screens.yml:  node browser.mjs <id of the simulated iPhone>, or without an id for Android.
// The page presses its own buttons, because the finger of Apple's driver gets stuck on a simulated iPhone.
// leaving.yaml taps on the website with a real finger.
import { execFileSync, spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';

const iphone = process.argv[2];
// An emulator reaches the computer it runs on at 10.0.2.2.
const SITE = iphone ? 'http://localhost:8000' : 'http://10.0.2.2:8000';
const driver = iphone ? spawn('safaridriver', ['-p', '4444'], { stdio: 'inherit' }) : spawn('../chromedriver', ['--port=4444'], { stdio: 'inherit' });
const browser = iphone
  ? { browserName: 'Safari', platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceUDID': iphone }
  : { browserName: 'chrome', 'goog:chromeOptions': { androidPackage: 'com.android.chrome', args: ['--disable-fre', '--no-first-run', '--disable-features=Vulkan'] } };

let session = '';
async function ask(method, path, body) {
  const response = await fetch(`http://localhost:4444/session${session}${path}`, { method, body: body && JSON.stringify(body), signal: AbortSignal.timeout(240_000) });
  const { value } = await response.json();
  if (!response.ok) throw new Error(`${method} ${path}: ${value.message || value.error}`);
  return value;
}
const inPage = (script, ...args) => ask('POST', '/execute/sync', { script: `return (${script})(...arguments)`, args });

/** Waits for a button, a link or a field. It is found by its text or label, in the form that is open or on the whole page. */
async function find(text) {
  const script = (wanted) => {
    const open = [...document.querySelectorAll('.popup')].find((list) => list.offsetHeight) ?? [...document.querySelectorAll('dialog[open]')].at(-1) ?? document;
    const shown = [...open.querySelectorAll('label, button, a, input')].filter((element) => element.getClientRects().length);
    const names = (element) => [element.ariaLabel, element.innerText, element.placeholder].map((words) => (words ?? '').replace(/\s+/g, ' ').trim());
    const found = shown.find((element) => names(element).includes(wanted)) ?? shown.find((element) => names(element).some((name) => name.includes(wanted)));
    return found?.control ?? found;
  };
  for (const end = Date.now() + 60_000; Date.now() < end; await wait(500)) {
    const element = await inPage(script, text).catch(() => null);
    if (element) return element;
  }
  throw new Error(`"${text}" is not on the page`);
}

async function show(text) {
  const element = await find(text);
  await inPage((target) => target.scrollIntoView({ block: 'center', behavior: 'instant' }), element);
  return element;
}
const press = async (text) => inPage((button) => button.click(), await show(text));
const write = async (text, words) => inPage((field, value) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(field, value);
  field.dispatchEvent(new Event('input', { bubbles: true }));
}, await show(text), words);

async function open(path) {
  await ask('POST', '/url', { url: SITE + path });
  const wider = await inPage(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (wider > 0) throw new Error(`${path} is ${wider} px wider than the screen`);
}
async function picture(name) {
  await wait(2000);
  if (iphone) execFileSync('xcrun', ['simctl', 'io', iphone, 'screenshot', `${name}.png`]);
  else writeFileSync(`${name}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 50e6 }));
  console.log(name);
}

async function walk() {
  await open('/');
  await picture('60-website');
  await press('Menu');
  await picture('61-website-menu');
  await open('/membership/junior-tots-plan');
  await show('Date of birth');
  await picture('62-website-form');
  await show('Start date');
  await picture('63-website-start');

  await open('/admin/login');
  await picture('64-admin-login');
  await write('Email', 'dev.ashwanitiwari@gmail.com');
  await write('Password', '123456789');
  await press('Log in');
  await find('All players');
  await picture('65-admin-dashboard');
  await press('Open the menu');
  await picture('66-admin-menu');
  await open('/admin/players');
  await picture('67-admin-players');
  await press('Add player');
  await write('Name, email or Parent ID', 'okafor');
  await press('Sam Okafor');
  await picture('68-admin-form');
  const bottom = await inPage(() => visualViewport.height - Math.max(...[...document.querySelectorAll('dialog[open] button')].map((button) => button.getBoundingClientRect().bottom)));
  if (bottom < 0) throw new Error(`The buttons of the form end ${-bottom} px below the screen`);
  await press('Close');
  await open('/admin/team?tab=roles');
  await find('Add role');
  await picture('69-admin-roles');
  // The Chrome of the simulated Android phone is from 2023 and cannot open these lists (README, section 9).
  if (!(await inPage(() => CSS.supports('selector(:popover-open)')))) return;
  await open('/admin/coaches');
  await press('Actions for Owen Fraser');
  await picture('70-admin-list');
  await open('/admin');
  await press('Demo Admin, Admin');
  await press('Log out');
  await find('Email');
  await ask('POST', '/back', {});
  await find('Email');
}

try {
  // The driver needs a moment, and a simulated iPhone that has just started can be too slow for the first tries.
  const start = () => wait(10_000).then(() => ask('POST', '', { capabilities: { alwaysMatch: browser } }));
  const { sessionId } = await start().catch(start).catch(start).catch(start);
  session = `/${sessionId}`;
  await walk();
  await ask('DELETE', '');
} catch (error) {
  console.error(error, await inPage(() => [location.href, document.activeElement.name, document.body.innerText].join('\n')).catch(String));
  process.exitCode = 1;
}
driver.kill();
