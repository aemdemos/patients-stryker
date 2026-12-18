#!/usr/bin/env node
/*
 * Provisionally Approved and the new status names (18 Dec 2026, the client's request), in a browser
 * on the review's dev server (Stage by default). A reviewer, on the review page: the status
 * buttons offer Provisionally approve (with what it means); pressed, the banner says Provisionally
 * Approved and the button is pressed; the backend counts it as approved (approved: provisional).
 * The Status page: its tile and the row's chip say Provisionally Approved, the statuses carry the
 * new names (Assigned to Adobe / Stryker, Resolved & Approved, Approved, Not reviewed). Changed
 * later: Approve turns it into Approved. The AOE team has no such button. A published page nobody
 * used, a test person, their entries removed after.
 * usage: node tools/review/backend/test/provisional-tool.test.mjs <dev server, e.g. http://localhost:3233>
 */
import { createRequire } from 'module';
import { REVIEW } from '../../config.js';
import { TEST, actionUrl } from '../target.mjs';
import { testPerson, dropPerson } from './test-person.mjs';

const S = '/home/node/.excat-marketplaces/excat-marketplace/excat/skills/excat-content-import/scripts';
const { chromium } = createRequire(`${S}/package.json`)('playwright');
const base = process.argv[2] || 'http://localhost:3233';
const SPACE = REVIEW.space;
const admin = async (p) => (await (await fetch(actionUrl(TEST.ns), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ space: SPACE, ...p }) })).json()).body;
const WEB = `https://${TEST.ns}.adobeioruntime.net/api/v1/web/std-review`;
let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${String(detail).slice(0, 300)}`}`);
  if (!ok) failed += 1;
};

const ORG = ['batch', 'group', 'representative'];
const exported = (await admin({ op: 'export' })).rows;
const used = new Set(exported.filter((r) => !ORG.includes(r.kind)).map((r) => r.page));
// (a page in no group: its approval approves nothing else)
const grouped = new Set(exported.filter((r) => r.kind === 'group').map((r) => r.page));
const live = await (await fetch('https://main--stryker-com--strykerenterprise.aem.live/us/en/query-index.json?limit=2000')).json();
const PAGE = live.data.map((p) => p.path).filter((p) => !used.has(p) && !grouped.has(p) && p.split('/').length > 4).sort()[0];
console.log(`test page: ${PAGE}`);
const NAME = 'tool test provisional';
const rev = await testPerson(admin, { name: NAME, paths: ['/'], space: SPACE });
const aoe = await testPerson(admin, {
  name: `${NAME} AOE`, paths: ['/'], space: SPACE, role: 'aoe',
});
const overview = async () => (await (await fetch(`${WEB}/overview`, { headers: { 'x-review-invite': rev.token } })).json()).pages;
const browser = await chromium.launch();
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  await ctx.route(/altcha|captcha/, (r) => r.abort());
  const p = await ctx.newPage();
  p.setDefaultTimeout(60000);
  p.on('pageerror', (e) => errors.push(String(e.stack || e).split('\n').slice(0, 2).join(' ').slice(0, 300)));
  const review = (token) => p.goto(`${base}/tools/review/index.html?page=${encodeURIComponent(PAGE)}&mode=side#session=${encodeURIComponent(token)}`);
  const banner = () => p.textContent('.rv-status-banner strong');

  // the reviewer: the button, pressed
  await review(rev.token);
  await p.waitForSelector('.rv-status-actions .rv-page-state-provisional', { timeout: 90000 });
  const btn = await p.evaluate(() => {
    const b = document.querySelector('.rv-page-state-provisional');
    return { text: b.textContent, title: b.title, pressed: b.getAttribute('aria-pressed'), first: document.querySelector('.rv-status-banner strong').textContent };
  });
  check('a reviewer: Provisionally approve, with what it means; the page Not reviewed', btn.text === 'Provisionally approve' && /without reviewing it/.test(btn.title) && btn.pressed === 'false' && btn.first === 'Not reviewed', JSON.stringify(btn));
  await p.click('.rv-page-state-provisional');
  const shown = await p.waitForFunction(() => document.querySelector('.rv-status-banner strong').textContent === 'Provisionally Approved'
    && document.querySelector('.rv-page-state-provisional').getAttribute('aria-pressed') === 'true', null, { timeout: 30000 }).then(() => true).catch(() => false);
  check('… pressed: the banner says Provisionally Approved, the button pressed', shown, await banner());
  // (saved: the backend's overview)
  let mine = null;
  for (let i = 0; i < 20 && !mine?.approved; i += 1) {
    await p.waitForTimeout(1500);
    mine = (await overview()).find((x) => x.page === PAGE);
  }
  check('… the backend: state provisional, counted as approved (approved.provisional)', mine?.state === 'provisional' && mine?.approved?.provisional === true && mine.approved.by === NAME, JSON.stringify(mine));

  // the Status page: the tile, the chip, the new names
  await p.goto(`${base}/tools/review/status.html`);
  await p.waitForFunction(() => /pages/.test(document.querySelector('.st-count')?.textContent || ''), null, { timeout: 90000 });
  await p.fill('.st-search', PAGE);
  await p.waitForTimeout(800);
  const st = await p.evaluate((path) => {
    const tr = [...document.querySelectorAll('.st-table tbody tr')].find((r) => r.querySelector('.st-col-page small')?.textContent === path);
    const chip = tr?.querySelector('.st-chip');
    return {
      tiles: [...document.querySelectorAll('.st-tile span')].map((t) => t.textContent),
      chip: chip?.textContent,
      chipClass: chip?.className,
      colour: chip ? getComputedStyle(chip).backgroundColor : '',
    };
  }, PAGE);
  check('Status page: the row says Provisionally Approved, in its own colour', st.chip === 'Provisionally Approved' && /st-provisional/.test(st.chipClass) && st.colour === 'rgb(195, 217, 176)', JSON.stringify(st));
  const names = ['Assigned to Stryker', 'Assigned to Adobe', 'In review', 'Resolved & Approved', 'Approved', 'Provisionally Approved', 'Not reviewed'];
  check('… the status tiles: the new names, Provisionally Approved among them', names.every((n) => st.tiles.includes(n)) && !st.tiles.some((t) => /AOE Team|Reviewers|as is|yet$/.test(t)), JSON.stringify(st.tiles));
  await p.fill('.st-search', '');

  // changed later: Approve
  await review(rev.token);
  await p.waitForSelector('.rv-status-actions .rv-page-state-approved', { timeout: 90000 });
  await p.click('.rv-page-state-approved');
  const approved = await p.waitForFunction(() => document.querySelector('.rv-status-banner strong').textContent === 'Approved', null, { timeout: 30000 }).then(() => true).catch(() => false);
  check('changed later: Approve, the page Approved', approved, await banner());

  // the AOE team (a browser of their own): no such button
  await ctx.close();
  const actx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  await actx.route(/altcha|captcha/, (r) => r.abort());
  const a = await actx.newPage();
  a.setDefaultTimeout(60000);
  await a.goto(`${base}/tools/review/index.html?page=${encodeURIComponent(PAGE)}&mode=side#session=${encodeURIComponent(aoe.token)}`);
  await a.waitForSelector('.rv-status-actions .rv-page-state', { timeout: 90000 });
  // (the buttons are the AOE team's once the page knows who is signed in)
  await a.waitForFunction(() => /AOE team/i.test(document.querySelector('.ui-role')?.textContent || ''), null, { timeout: 60000 });
  await a.waitForTimeout(1500);
  const aoeButtons = await a.$$eval('.rv-status-actions .rv-page-state', (b) => b.map((x) => x.textContent));
  check('the AOE team: no Provisionally approve', !aoeButtons.includes('Provisionally approve') && aoeButtons.length > 0, JSON.stringify(aoeButtons));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await actx.close();
} finally {
  await browser.close();
  await admin({ op: 'purge-by', by: NAME });
  await admin({ op: 'purge-by', by: `${NAME} AOE` });
  await dropPerson(admin, rev);
  await dropPerson(admin, aoe);
  await admin({ op: 'rebuild-summary' });
  const left = (await admin({ op: 'export' })).rows.filter((x) => x.page === PAGE && !ORG.includes(x.kind)).length;
  check('test entries removed', left === 0, left);
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
