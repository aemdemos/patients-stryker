#!/usr/bin/env node
/*
 * The AOE team's switch of view (3 Dec 2026), in a browser on the review's dev server (Stage by
 * default): an AOE test person opens a page, clicks their name, picks "View as a reviewer
 * (test)": the same page again, now as a reviewer testing (the Reviewer and Test chips); the
 * menu then offers "Back to my AOE team view", which brings the AOE view back on the same page.
 * Reviewers' names open no menu; the backend refuses the switch to a reviewer's session. On the
 * review page and the status page; the People page goes to the status page as a reviewer.
 * usage: node tools/review/backend/test/view-switch-tool.test.mjs <dev server, e.g. http://localhost:3223>
 */
import { createRequire } from 'module';
import { REVIEW } from '../../config.js';
import { TEST, actionUrl } from '../target.mjs';
import { testPerson, dropPerson } from './test-person.mjs';

const S = '/home/node/.excat-marketplaces/excat-marketplace/excat/skills/excat-content-import/scripts';
const { chromium } = createRequire(`${S}/package.json`)('playwright');
const base = process.argv[2] || 'http://localhost:3223';
const SPACE = REVIEW.space;
const admin = async (p) => (await (await fetch(actionUrl(TEST.ns), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ space: SPACE, ...p }) })).json()).body;
const WEB = `https://${TEST.ns}.adobeioruntime.net/api/v1/web/std-review`;
let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${String(detail).slice(0, 300)}`}`);
  if (!ok) failed += 1;
};

const live = await (await fetch('https://main--stryker-com--strykerenterprise.aem.live/us/en/query-index.json?limit=2000')).json();
const PAGE = live.data.map((p) => p.path).filter((p) => /\/news\/20/.test(p)).sort()[0];
const aoe = await testPerson(admin, { name: 'tool test view switch aoe', role: 'aoe', space: SPACE });
const rev = await testPerson(admin, { name: 'tool test view switch reviewer', paths: [PAGE], space: SPACE });
const browser = await chromium.launch();
const errors = [];
try {
  // the backend: a reviewer can't switch, an AOE member can (and back)
  const ask = async (as, token) => {
    const r = await fetch(`${WEB}/signin?as=${as}&space=${encodeURIComponent(SPACE)}`, { headers: { 'x-review-invite': token } });
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  const refused = await ask('reviewer', rev.token);
  check('backend: a reviewer can\'t switch view', refused.status === 403, JSON.stringify(refused));
  const none = await ask('reviewer', '');
  check('backend: no sign-in, no switch', none.status === 401, JSON.stringify(none));
  const asRev = await ask('reviewer', aoe.token);
  check('backend: an AOE member gets a reviewer test session', asRev.status === 200 && !!asRev.body?.session, JSON.stringify(asRev));
  const back = await ask('aoe', asRev.body?.session || '');
  check('backend: … and back to their AOE session', back.status === 200 && !!back.body?.session && back.body.session !== asRev.body?.session, JSON.stringify(back));

  const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 } });
  await ctx.route(/altcha|captcha/, (r) => r.abort());
  const p = await ctx.newPage();
  p.setDefaultTimeout(60000);
  p.on('pageerror', (e) => errors.push(String(e.stack || e).split('\n').slice(0, 2).join(' ').slice(0, 300)));
  const who = () => p.evaluate(() => {
    const w = document.querySelector('.ui-who');
    return {
      role: w?.querySelector('.ui-role')?.textContent || '',
      testing: !!w?.querySelector('.ui-testing'),
      button: !!w?.querySelector('.ui-who-btn'),
    };
  });
  const waitRole = (role) => p.waitForFunction((r) => document.querySelector('.ui-who:not([hidden]) .ui-role')?.textContent === r, role, { timeout: 60000 });
  const menuItems = async () => {
    await p.click('.ui-who-btn');
    await p.waitForSelector('.ui-who-menu:not([hidden])', { timeout: 5000 });
    return p.$$eval('.ui-who-menu .ui-who-item b', (bs) => bs.map((b) => b.textContent));
  };
  const pick = async (text) => {
    await Promise.all([
      p.waitForNavigation({ timeout: 60000 }),
      p.click(`.ui-who-menu .ui-who-item:has-text("${text}")`),
    ]);
  };

  // (the same page: the same address and page, whatever settings the tool adds, like vp=1440)
  const samePage = (url) => {
    const a = new URL(url);
    const b = new URL(p.url());
    return a.pathname === b.pathname && a.searchParams.get('page') === b.searchParams.get('page');
  };
  for (const [label, url] of [
    ['review page', `${base}/tools/review/index.html?page=${encodeURIComponent(PAGE)}&mode=side`],
    ['status page', `${base}/tools/review/status.html`],
  ]) {
    await p.goto(`${url}#session=${encodeURIComponent(aoe.token)}`);
    await waitRole('AOE team');
    const items = await menuItems();
    check(`${label}: the AOE name opens the menu`, items.includes('View as a reviewer (test)') && items.includes('Sign in again') && !items.includes('Back to my AOE team view'), JSON.stringify(items));
    await p.keyboard.press('Escape');
    check(`${label}: Esc closes it`, await p.$eval('.ui-who-menu', (m) => m.hidden));
    await menuItems();
    await pick('View as a reviewer (test)');
    await waitRole('Reviewer');
    const now = await who();
    check(`${label}: as a reviewer now, testing`, now.testing && now.button, JSON.stringify(now));
    check(`${label}: … on the same page`, samePage(url), p.url());
    const items2 = await menuItems();
    check(`${label}: the menu offers the way back`, items2.includes('Back to my AOE team view') && !items2.includes('View as a reviewer (test)'), JSON.stringify(items2));
    await pick('Back to my AOE team view');
    await waitRole('AOE team');
    const again = await who();
    check(`${label}: back in the AOE view, same page`, !again.testing && samePage(url), JSON.stringify({ again, url: p.url() }));
  }

  // the People page: the AOE team's only, so the reviewers' view goes to the status page
  await p.goto(`${base}/tools/review/people.html#session=${encodeURIComponent(aoe.token)}`);
  await waitRole('AOE team');
  await menuItems();
  await pick('View as a reviewer (test)');
  await waitRole('Reviewer');
  check('people page: as a reviewer, on the status page', /\/status\.html/.test(p.url()), p.url());
  await menuItems();
  await pick('Back to my AOE team view');
  await waitRole('AOE team');

  // a reviewer's name: no menu
  await p.goto(`${base}/tools/review/status.html#session=${encodeURIComponent(rev.token)}`);
  await waitRole('Reviewer');
  const r = await who();
  check('a reviewer\'s name opens no menu', !r.button && !r.testing, JSON.stringify(r));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
  await dropPerson(admin, aoe);
  await dropPerson(admin, rev);
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
