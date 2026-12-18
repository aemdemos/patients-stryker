#!/usr/bin/env node
/*
 * Pages selected from a pasted list (4 Dec 2026), in a browser on the review's dev server (Stage
 * by default): a reviewer pastes a list (a stryker.com address, a spreadsheet cell in quotes, a
 * path, a line that is no page), Select these pages: exactly those pages are ticked, the selection
 * bar shows them, the line that is no page is reported; then Group → New group with a description
 * in the selection bar: the pages are in one new group, its description saved. The AOE team's box
 * mentions batches, the reviewer's doesn't. Test people on three published pages in no group
 * (their group entries and the description removed after).
 * usage: node tools/review/backend/test/paste-select-tool.test.mjs <dev server, e.g. http://localhost:3223>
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
// (the Actions bar, 18 Dec 2026: an action's choices open above the bar)
const openAction = async (pg, name) => {
  const b = pg.locator(`.st-bulk .sp-action:has-text("${name}")`);
  if ((await b.getAttribute('aria-expanded')) !== 'true') await b.click();
};
let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${String(detail).slice(0, 300)}`}`);
  if (!ok) failed += 1;
};

// three published news pages in no group (news detail: one template)
const rows = (await admin({ op: 'export' })).rows;
const grouped = new Set(rows.filter((r) => r.kind === 'group' || r.kind === 'representative').map((r) => r.page));
const live = await (await fetch('https://main--stryker-com--strykerenterprise.aem.live/us/en/query-index.json?limit=2000')).json();
const PAGES = live.data.map((p) => p.path).filter((p) => /\/news\/2019\//.test(p) && !grouped.has(p)).sort().slice(0, 3);
console.log('test pages:', PAGES.join(', '));
const NAME = 'tool test paste select';
const rev = await testPerson(admin, { name: NAME, paths: ['/'], space: SPACE });
const aoe = await testPerson(admin, { name: 'tool test paste select aoe', role: 'aoe', space: SPACE });
const browser = await chromium.launch();
const errors = [];
let newGroup = '';
try {
  const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 } });
  await ctx.route(/altcha|captcha/, (r) => r.abort());
  const p = await ctx.newPage();
  p.setDefaultTimeout(60000);
  p.on('pageerror', (e) => errors.push(String(e.stack || e).split('\n').slice(0, 2).join(' ').slice(0, 300)));
  const ready = () => p.waitForFunction(() => /pages/.test(document.querySelector('.st-count')?.textContent || ''));

  // the AOE team: the box, with batches
  await p.goto(`${base}/tools/review/status.html#session=${encodeURIComponent(aoe.token)}`);
  await ready();
  const aoeBox = await p.evaluate(() => ({ shown: !document.querySelector('.st-mark').hidden, batches: !document.querySelector('.st-mark-aoe').hidden }));
  check('AOE team: the box, mentioning batches', aoeBox.shown && aoeBox.batches, JSON.stringify(aoeBox));

  // a reviewer: the box, no batches
  // (the same page with another session: only the hash differs, so loaded again)
  await p.goto(`${base}/tools/review/status.html#session=${encodeURIComponent(rev.token)}`);
  await p.reload();
  await ready();
  await p.waitForFunction(() => /Reviewer/.test(document.querySelector('.ui-who')?.textContent || ''));
  const revBox = await p.evaluate(() => ({ shown: !document.querySelector('.st-mark').hidden, batches: !document.querySelector('.st-mark-aoe').hidden }));
  check('reviewer: the box, without batches', revBox.shown && !revBox.batches, JSON.stringify(revBox));

  // the list: a stryker.com address, a spreadsheet cell in quotes, a path, no page at all, and a
  // page of the scope not published yet (a reviewer's list leaves it out: said so, 4 Dec 2026)
  const waiting = (await (await fetch(`https://${TEST.ns}.adobeioruntime.net/api/v1/web/std-review/pages`, { headers: { 'x-review-invite': rev.token } })).json()).notPublished || [];
  const later = waiting.find((w) => w.source);
  const list = [`https://www.stryker.com${PAGES[0]}.html`, `"https://www.stryker.com${PAGES[1]}.html"`, PAGES[2], 'https://www.stryker.com/us/en/no-such-page-at-all.html', later?.source].filter(Boolean).join('\n');
  // (the panel's Manage tab, 18 Dec 2026)
  if (await p.locator('.sp-vtab[data-tab="manage"]').getAttribute('aria-selected') !== 'true') await p.click('.sp-vtab[data-tab="manage"]');
  await p.click('.st-mark > summary');
  await p.fill('.st-mark-list', list);
  await p.click('.st-mark-select');
  await p.waitForSelector('.st-bulk:not([hidden])', { timeout: 10000 }).catch(() => null);
  const sel = await p.evaluate(() => ({
    bar: document.querySelector('.st-bulk')?.textContent || '',
    result: document.querySelector('.st-mark-result')?.textContent || '',
  }));
  check('Select these pages: the selection bar with 3 pages', /3 pages selected/.test(sel.bar) && !/Batch/.test(sel.bar), sel.bar.slice(0, 120));
  check('… the line that is no page reported', /Not pages of this review \(1\)[\s\S]*no-such-page-at-all/.test(sel.result) && /3 pages selected/.test(sel.result), sel.result);
  check('… a scope page not published yet said to be so', !!later && /Not published yet \(1\)/.test(sel.result) && sel.result.includes(later.path), JSON.stringify({ later, result: sel.result }));

  // Group → New group, with a description
  await openAction(p, 'Move to a group');
  const pick = await p.$('.st-bulk .st-group-pick');
  newGroup = await pick.evaluate((s) => [...s.options].find((o) => o.value === '__new')?.textContent.replace(/^New group: /, '').replace(/ \(.*\)$/, '') || '');
  await pick.selectOption('__new');
  await p.fill('.st-bulk .st-group-about', 'tool test: pages from a pasted list');
  await p.click('.st-bulk .st-bulk-group:has(.st-group-pick) button:has-text("Move")');
  // (a question only if something warns: answered yes)
  const asked = await p.waitForSelector('dialog.ui-dialog', { timeout: 3000 }).catch(() => null);
  if (asked) await p.click('dialog.ui-dialog .ui-ask-actions button:first-child');
  await p.waitForFunction((g) => /moved to/.test(document.querySelector('.st-org-msg')?.textContent || '') || [...document.querySelectorAll('.st-table tbody tr')].some((tr) => tr.textContent.includes(g)), newGroup, { timeout: 30000 }).catch(() => null);
  await p.waitForTimeout(1500);
  const after = (await admin({ op: 'export' })).rows.filter((r) => PAGES.includes(r.page) && r.kind === 'group');
  check(`the three pages in the new group ${newGroup}`, after.length === 3 && after.every((r) => JSON.parse(r.value) === newGroup), JSON.stringify(after.map((r) => [r.page, r.value])));
  const ov = await (await fetch(`https://${TEST.ns}.adobeioruntime.net/api/v1/web/std-review/overview`, { headers: { 'x-review-invite': rev.token } })).json();
  check('… and its description', ov.groups?.[newGroup]?.description === 'tool test: pages from a pasted list', JSON.stringify(ov.groups?.[newGroup]));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
  // (the group entries are the pages' organisation: removed by the test's name; the description
  // removed by writing it empty)
  await admin({ op: 'purge-by', by: NAME });
  await admin({ op: 'purge-by', by: `${NAME} aoe` });
  if (newGroup) {
    await fetch(`https://${TEST.ns}.adobeioruntime.net/api/v1/web/std-review/overview`, {
      method: 'POST', headers: { 'x-review-invite': aoe.token, 'content-type': 'application/json' }, body: JSON.stringify({ op: 'group-info', id: newGroup, description: '' }),
    });
  }
  await dropPerson(admin, rev);
  await dropPerson(admin, aoe);
  await admin({ op: 'rebuild-summary' });
  const left = (await admin({ op: 'export' })).rows.filter((r) => PAGES.includes(r.page) && r.kind === 'group').length;
  check('clean-up: the test pages in no group again', left === 0, left);
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
