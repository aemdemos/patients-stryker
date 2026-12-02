#!/usr/bin/env node
/*
 * The summary page's dashboard (2 Dec 2026), in a browser on the review's dev server (Stage): a
 * reviewer test person writes a comment on a published page nobody used; the AOE team's summary
 * then shows it in "Since your last visit" (a first visit: the last 24 hours) and among the chats
 * waiting for an answer from the AOE Team; the status tiles count what the status page counts
 * (group approvals included); a tile opens the status page on that status; the progress by batch
 * and template is there; the Design decisions section never shows. The test people and their
 * entries are removed after.
 * usage: node tools/review/backend/test/summary-dash-tool.test.mjs <dev server, e.g. http://localhost:3223>
 */
import { createRequire } from 'module';
import { REVIEW } from '../../config.js';
import { TEST, actionUrl, webBase } from '../target.mjs';
import { testPerson, dropPerson } from './test-person.mjs';

const S = '/home/node/.excat-marketplaces/excat-marketplace/excat/skills/excat-content-import/scripts';
const { chromium } = createRequire(`${S}/package.json`)('playwright');
const base = process.argv[2] || 'http://localhost:3223';
const SPACE = REVIEW.space;
const admin = async (p) => (await (await fetch(actionUrl(TEST.ns), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ space: SPACE, ...p }) })).json()).body;
let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${String(detail).slice(0, 400)}`}`);
  if (!ok) failed += 1;
};

const used = new Set((await admin({ op: 'export' })).rows.map((r) => r.page));
const live = await (await fetch('https://main--stryker-com--strykerenterprise.aem.live/us/en/query-index.json?limit=2000')).json();
const free = live.data.map((p) => p.path).filter((p) => !used.has(p)).sort();
const PAGE = free.find((p) => /\/news\//.test(p)) || free[0];
console.log(`test page: ${PAGE}`);
const TEXT = `tool test dashboard ${Date.now()}`;
const aoe = await testPerson(admin, {
  name: 'tool test dashboard AOE', role: 'aoe', paths: ['/'], space: SPACE,
});
const rev = await testPerson(admin, { name: 'tool test dashboard reviewer', paths: ['/'], space: SPACE });
const browser = await chromium.launch();
const errors = [];
try {
  const put = await (await fetch(`${webBase(TEST.ns)}/save`, {
    method: 'POST',
    headers: { 'x-review-invite': rev.token, 'content-type': 'application/json', origin: 'http://localhost:3223' },
    body: JSON.stringify({ page: PAGE, changes: [{ item: 'page', kind: 'comment', value: JSON.stringify(TEXT), rev: 0 }] }),
  })).json();
  check('a reviewer\'s comment saved', put?.results?.[0]?.ok !== false && !put?.error, JSON.stringify(put).slice(0, 200));
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
  const p = await ctx.newPage();
  p.setDefaultTimeout(60000);
  p.on('pageerror', (e) => errors.push(String(e.stack || e).split('\n').slice(0, 2).join(' ').slice(0, 300)));
  // 1. the status page's counts (the AOE team's view)
  await p.goto(`${base}/tools/review/status.html#session=${encodeURIComponent(aoe.token)}`);
  await p.waitForSelector('.st-tiles .st-tile', { timeout: 90000 });
  await p.evaluate(() => document.querySelector('.st-clear')?.click());
  await p.waitForTimeout(1500);
  const statusCounts = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.st-tiles .st-tile')]
    .map((t) => [t.querySelector('span').textContent, Number(t.querySelector('b').textContent)])));
  // 2. the summary page
  const designsSeen = [];
  await p.goto(`${base}/tools/review/summary.html`);
  // (watched from the first paint: the Design decisions section never shows)
  const watch = setInterval(() => {
    p.evaluate(() => !document.querySelector('#designs')?.hidden).then((v) => { if (v) designsSeen.push(Date.now()); }).catch(() => null);
  }, 100);
  await p.waitForSelector('#progress .rs-state-tiles .rs-state', { timeout: 90000 });
  await p.waitForTimeout(1500);
  clearInterval(watch);
  check('Design decisions never shows', designsSeen.length === 0, designsSeen.length);
  const dash = await p.evaluate((text) => {
    const rowsOf = (sel) => [...document.querySelectorAll(`${sel} tbody tr`)].map((tr) => tr.textContent);
    return {
      tiles: Object.fromEntries([...document.querySelectorAll('#progress .rs-state')]
        .map((t) => [t.querySelector('span').textContent, Number(t.querySelector('b').textContent)])),
      head: document.querySelector('#progress .rs-work-head')?.textContent || '',
      since: document.querySelector('#since .rs-since-head')?.textContent || '',
      sinceRow: rowsOf('#since').find((r) => /1 new comment/.test(r) && /tool test dashboard reviewer/.test(r)) || '',
      waiting: rowsOf('#waiting').find((r) => r.includes(text)) || '',
      batches: document.querySelectorAll('#batches tbody tr').length,
      order: [...document.querySelectorAll('.rs-section')].filter((s) => !s.hidden).map((s) => s.id),
    };
  }, TEXT);
  console.log('  sections:', dash.order.join(', '), '| head:', dash.head);
  const same = Object.entries(dash.tiles).every(([label, n]) => statusCounts[label] === n);
  check('the status tiles count what the status page counts', same && Object.keys(dash.tiles).length >= 6, JSON.stringify({ summary: dash.tiles, status: statusCounts }));
  check('the dashboard comes first: since, where the work is, waiting, by batch and template', dash.order.slice(0, 4).join() === 'since,progress,waiting,batches', dash.order.join());
  check('since your last visit (a first one: the last 24 hours): the reviewer\'s new comment', /last 24 hours/.test(dash.since) && !!dash.sinceRow, JSON.stringify({ since: dash.since, row: dash.sinceRow }));
  check('waiting longest: the comment waits for an answer from AOE Team', !!dash.waiting, dash.waiting);
  check('progress by batch and template: rows', dash.batches > 1, dash.batches);
  // 3. a tile opens the status page on its status
  await p.click('#progress .rs-state.st-waiting-aoe');
  await p.waitForURL(/status\.html/, { timeout: 30000 });
  await p.waitForSelector('.st-tiles .st-tile', { timeout: 90000 });
  await p.waitForTimeout(1500);
  const picked = await p.evaluate(() => [...document.querySelectorAll('.st-tiles .st-tile.st-picked')].map((t) => t.querySelector('span').textContent));
  check('a tile opens the status page on that status', picked.length === 1 && /AOE Team/.test(picked[0]), JSON.stringify(picked));
  await p.evaluate(() => document.querySelector('.st-clear')?.click());
  // 4. the next visit: the comment is no news any more (this tab's visit kept until a new tab)
  const p2 = await ctx.newPage();
  await p2.goto(`${base}/tools/review/summary.html`);
  await p2.waitForSelector('#since .rs-since-head', { timeout: 90000 });
  await p2.waitForTimeout(1500);
  const next = await p2.evaluate(() => ({ head: document.querySelector('#since .rs-since-head').textContent, rows: [...document.querySelectorAll('#since tbody tr')].filter((tr) => /tool test dashboard reviewer/.test(tr.textContent)).length }));
  check('a new tab, a new visit: since your last visit, the comment is no news', /your last visit/.test(next.head) && next.rows === 0, JSON.stringify(next));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
  await dropPerson(admin, rev);
  await dropPerson(admin, aoe);
  await admin({ op: 'rebuild-summary' });
  const left = (await admin({ op: 'export' })).rows.filter((r) => r.page === PAGE).length;
  check('clean-up: nothing left on the test page', left === 0, left);
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
