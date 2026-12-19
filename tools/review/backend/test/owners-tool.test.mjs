#!/usr/bin/env node
/*
 * Owners in the browser (2 Dec 2026), on the review's dev server (Stage): an AOE test person and a
 * reviewer test person, a page nobody used.
 * - Status page (AOE): the selection bar assigns the page to me for AOE Team; the Owners column
 *   shows it (mine marked); the Owner filter "Assigned to me" lists it; a saved view keeps the
 *   filters and applies them again (and is deleted); the row's Assign sets the reviewers' owner.
 * - Status page (reviewer): "Assigned to me" lists it, the AOE owner's name shown, only the
 *   Reviewers owner to choose in the selection bar.
 * - Review page (reviewer): both owners under the status; Assign to me takes it back after the
 *   AOE team cleared it.
 * - Start page (AOE): "1 page assigned to you". Summary (AOE): the reviewer's assignment is news
 *   for the reviewer; the AOE owner's page assigned to AOE Team is listed as waiting for me.
 * Everything removed after (the test people and their entries).
 * usage: node tools/review/backend/test/owners-tool.test.mjs <dev server, e.g. http://localhost:3223>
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
// (a filter of choices, multiselect.js since 15 Dec 2026: opened, the value ticked, closed)
const tick = async (pg, filter, value) => {
  await pg.click(`.st-f-${filter} summary`);
  await pg.check(`.st-f-${filter} input[value="${value}"]`);
  await pg.keyboard.press('Escape');
};
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${String(detail).slice(0, 400)}`}`);
  if (!ok) failed += 1;
};

// (pages with a batch or group only count as unused: organising, not review; Stage's pages are all in batches)
const ORG = ['batch', 'group', 'representative'];
const used = new Set((await admin({ op: 'export' })).rows.filter((r) => !ORG.includes(r.kind)).map((r) => r.page));
const live = await (await fetch('https://main--stryker-com--strykerenterprise.aem.live/us/en/query-index.json?limit=2000')).json();
const PAGE = live.data.map((p) => p.path).filter((p) => !used.has(p) && p.startsWith('/us/en/about/')).sort()[0];
const TITLE = live.data.find((p) => p.path === PAGE)?.title || PAGE;
console.log(`test page: ${PAGE}`);
const AOE_NAME = 'tool test owners ui AOE';
const REV_NAME = 'tool test owners ui reviewer';
const aoe = await testPerson(admin, {
  name: AOE_NAME, role: 'aoe', paths: ['/'], space: SPACE,
});
const rev = await testPerson(admin, { name: REV_NAME, paths: ['/us/en/about'], space: SPACE });
// (the backend keeps the people list 10 s: the new test people in it)
await new Promise((ok) => { setTimeout(ok, 11000); });
const browser = await chromium.launch();
const errors = [];
const page = async (who) => {
  const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
  await ctx.route(/altcha|captcha/, (r) => r.abort());
  const p = await ctx.newPage();
  p.setDefaultTimeout(60000);
  p.on('pageerror', (e) => errors.push(String(e.stack || e).split('\n').slice(0, 2).join(' ').slice(0, 300)));
  // (signed in once: the session kept in the browser)
  await p.goto(`${base}/tools/review/launch.html#session=${encodeURIComponent(who.token)}`);
  await p.waitForSelector('.ln-hello b', { timeout: 60000 });
  return { ctx, p };
};
const statusFor = async (p) => {
  await p.goto(`${base}/tools/review/status.html`);
  await p.waitForSelector('.st-tiles .st-tile', { timeout: 90000 });
  await p.evaluate(() => document.querySelector('.st-clear')?.click());
  // (the dropdowns: the panel's Compact style, 18 Dec 2026)
  await p.click('.sp-style button[data-style="compact"]');
  await p.waitForTimeout(800);
};
const search = async (p, text) => {
  await p.fill('.st-search', text);
  await p.waitForTimeout(900);
};
const ownersCell = (p) => p.evaluate(() => document.querySelector('.st-table tbody tr .st-col-owners')?.textContent || '');
try {
  // 1. the AOE team: the selection bar, the column, the filter, a saved view
  const a = await page(aoe);
  await statusFor(a.p);
  await search(a.p, PAGE);
  await a.p.click('.st-table tbody tr input[type=checkbox]');
  // (the Actions bar, 18 Dec 2026: Assign owner… opens a line per team)
  await a.p.click('.st-bulk .sp-action:has-text("Assign owner")');
  const bar = a.p.locator('.st-bulk .sp-action-line', { hasText: 'For AOE Team' });
  const choices = await bar.locator('select option').allTextContents();
  check('Actions bar: Assign owner… for AOE Team (Nobody, Me first) and for Reviewers', choices[0] === 'Nobody' && choices[1] === `Me (${AOE_NAME})` && await a.p.locator('.st-bulk .sp-action-line', { hasText: 'For Reviewers' }).count() === 1, JSON.stringify(choices.slice(0, 4)));
  await bar.locator('select').selectOption({ label: `Me (${AOE_NAME})` });
  await bar.locator('button', { hasText: 'Assign' }).click();
  await a.p.waitForFunction(() => /assigned to/.test(document.querySelector('.st-org-msg')?.textContent || ''), null, { timeout: 30000 });
  const cell = await ownersCell(a.p);
  const mark = await a.p.evaluate(() => !!document.querySelector('.st-table tbody tr .st-owner-me'));
  check('the Owners column: AOE Team, my name, marked as mine', cell.includes(`AOE Team: ${AOE_NAME}`) && mark, cell);
  await a.p.click('.st-bulk-clear');
  await search(a.p, '');
  await tick(a.p, 'owner', 'me');
  await a.p.waitForTimeout(800);
  const rowsMine = await a.p.evaluate(() => [...document.querySelectorAll('.st-table tbody tr .st-col-page small')].map((x) => x.textContent));
  check('Owner filter "Assigned to me": just the page', rowsMine.length === 1 && rowsMine[0] === PAGE, JSON.stringify(rowsMine));
  // (a saved view, 18 Dec 2026 as a tab: the filters kept under a name; changed, then back to
  // them with Discard changes; deleted)
  await a.p.click('.sp-tab.sp-on .sp-tab-caret');
  await a.p.click('.sp-menu-item:has-text("Save as a new view")');
  await a.p.fill('.sp-view-name', 'zz test my pages');
  await a.p.click('.ui-dialog .ui-ask-btn:has-text("Save")');
  await a.p.waitForTimeout(600);
  const tabs = await a.p.$$eval('.sp-tab-btn', (b) => b.map((x) => x.textContent));
  await a.p.evaluate(() => document.querySelector('.st-clear').click());
  await a.p.waitForTimeout(600);
  const cleared = await a.p.evaluate(() => ({ rows: document.querySelectorAll('.st-table tbody tr').length, dot: !!document.querySelector('.sp-tab.sp-on .sp-changed') }));
  await a.p.click('.sp-tab.sp-on .sp-tab-caret');
  await a.p.click('.sp-menu-item:has-text("Discard changes")');
  await a.p.waitForTimeout(800);
  const applied = await a.p.evaluate(() => ({ owner: [...document.querySelectorAll('.st-f-owner input:checked')].map((i) => i.value).join(), rows: document.querySelectorAll('.st-table tbody tr').length }));
  check('a saved view: a tab (with the built-in Assigned to me); Clear all marks it changed, Discard changes brings its filters back', tabs.includes('zz test my pages') && tabs.includes('Assigned to me') && cleared.rows > 1 && cleared.dot && applied.owner === 'me' && applied.rows === 1, JSON.stringify({ tabs, cleared, applied }));
  await a.p.click('.sp-tab.sp-on .sp-tab-caret');
  await a.p.click('.sp-menu-item:has-text("Delete view")');
  await a.p.click('.ui-dialog .ui-ask-btn:has-text("Delete it")');
  await a.p.waitForTimeout(300);
  const afterDelete = await a.p.$$eval('.sp-tab-btn', (b) => b.map((x) => x.textContent));
  check('… and deleted', !afterDelete.includes('zz test my pages'), JSON.stringify(afterDelete));
  // (deleting the open view opens All pages, every page: the test page alone again)
  await search(a.p, PAGE);
  // (the row's Assign: the reviewers' owner)
  await a.p.click('.st-table tbody tr .st-col-owners button:has-text("Assign")');
  const rowPick = a.p.locator('.st-table tbody tr .st-col-owners label', { hasText: 'Reviewers' }).locator('select');
  const revChoices = await rowPick.locator('option').allTextContents();
  await rowPick.selectOption({ label: REV_NAME });
  await a.p.click('.st-table tbody tr .st-col-owners button:has-text("Save")');
  await a.p.waitForFunction(() => /owners saved/.test(document.querySelector('.st-org-msg')?.textContent || ''), null, { timeout: 30000 });
  const cell2 = await ownersCell(a.p);
  check('the row\'s Assign: the reviewers\' owner (only reviewers whose pages include it offered)', revChoices.includes(REV_NAME) && !revChoices.some((c) => c.includes(AOE_NAME)) && cell2.includes(`Reviewers: ${REV_NAME}`), JSON.stringify({ revChoices: revChoices.slice(0, 6), cell2 }));
  // (the page assigned to AOE Team, for the summary)
  await fetch(`${webBase(TEST.ns)}/save`, {
    method: 'POST',
    headers: { 'x-review-invite': rev.token, 'content-type': 'application/json', origin: 'http://localhost:3223' },
    body: JSON.stringify({ page: PAGE, changes: [{ item: 'page', kind: 'state', value: JSON.stringify('waiting-aoe'), rev: 0 }] }),
  });
  // 2. the reviewer: the filter, the names, the bar
  const r = await page(rev);
  await statusFor(r.p);
  await tick(r.p, 'owner', 'me');
  await r.p.waitForTimeout(800);
  const revRows = await r.p.evaluate(() => [...document.querySelectorAll('.st-table tbody tr')].map((tr) => ({ path: tr.querySelector('.st-col-page small')?.textContent, owners: tr.querySelector('.st-col-owners')?.textContent })));
  check('reviewer: "Assigned to me" lists it, with the AOE owner\'s name', revRows.length === 1 && revRows[0].path === PAGE && revRows[0].owners.includes(`AOE Team: ${AOE_NAME}`), JSON.stringify(revRows));
  await r.p.click('.st-table tbody tr input[type=checkbox]');
  await r.p.click('.st-bulk .sp-action:has-text("Assign owner")');
  const revBar = await r.p.$$eval('.st-bulk .sp-action-line', (g) => g.map((x) => x.textContent.split(' ').slice(0, 2).join(' ')));
  check('reviewer: only the Reviewers owner in the Actions bar', revBar.length === 1 && /Reviewers/.test(revBar[0]), JSON.stringify(revBar));
  // (the summary: the AOE team assigning the page to the reviewer is news for them)
  const rp = await r.ctx.newPage();
  await rp.goto(`${base}/tools/review/summary.html`);
  await rp.waitForSelector('#since .rs-since-head', { timeout: 90000 });
  await rp.waitForTimeout(1500);
  const news = await rp.evaluate(() => [...document.querySelectorAll('#since tbody tr')].map((tr) => tr.textContent).find((t) => /assigned to/.test(t)) || document.querySelector('#since').textContent.slice(0, 300));
  check('summary (reviewer): the AOE team assigning the page to them is news', /assigned to you by tool test owners ui AOE/.test(news), news);
  // 3. the review page: owners under the status; Assign to me
  await admin({ op: 'export' });
  await fetch(`${webBase(TEST.ns)}/save`, {
    method: 'POST',
    headers: { 'x-review-invite': aoe.token, 'content-type': 'application/json', origin: 'http://localhost:3223' },
    body: JSON.stringify({ page: PAGE, changes: [{ page: PAGE, item: 'page', kind: 'owner-reviewer', value: 'null', rev: 0 }] }),
  });
  await r.p.goto(`${base}/tools/review/index.html?page=${encodeURIComponent(PAGE)}`);
  await r.p.waitForSelector('.rv-status-owners', { timeout: 90000 });
  await r.p.waitForTimeout(1500);
  const line = await r.p.evaluate(() => document.querySelector('.rv-status-owners').textContent);
  check('review page: the owners under the status (the AOE owner by name, mine to choose)', line.includes(`AOE Team: ${AOE_NAME}`) && /Assign to me/.test(line), line);
  await r.p.click('.rv-owner-me');
  const saved = await r.p.waitForFunction(() => /All changes saved|Saved/i.test(document.querySelector('.rv-status')?.textContent || ''), null, { timeout: 30000 }).then(() => true).catch(() => false);
  await r.p.waitForTimeout(1500);
  const ov = await (await fetch(`${webBase(TEST.ns)}/overview`, { headers: { 'x-review-invite': rev.token, origin: 'http://localhost:3223' } })).json();
  const owners = ov.pages?.find((x) => x.page === PAGE)?.owners;
  check('… Assign to me saves me as the reviewers\' owner', saved && owners?.reviewer === ov.me, JSON.stringify({ saved, owners, me: ov.me }));
  // 4. the start page and the summary (the AOE member)
  await a.p.goto(`${base}/tools/review/launch.html`);
  await a.p.waitForSelector('.ln-mine', { timeout: 60000 });
  await a.p.waitForFunction(() => /assigned to you/.test(document.querySelector('.ln-mine').textContent), null, { timeout: 30000 }).catch(() => null);
  const mine = await a.p.evaluate(() => document.querySelector('.ln-mine').textContent);
  check('start page: "1 page assigned to you, 1 of them waiting for you now"', /^1 page assigned to you, 1 of them waiting for you now/.test(mine), mine);
  await a.p.goto(`${base}/tools/review/summary.html`);
  await a.p.waitForSelector('#waiting h3', { timeout: 90000 });
  await a.p.waitForTimeout(1500);
  const waiting = await a.p.evaluate(() => ({ head: document.querySelector('#waiting h3').textContent, row: document.querySelector('#waiting h3 + div, #waiting h3 + p')?.textContent || '' }));
  check('summary: "Assigned to you, waiting for you" first, with the page', /^Assigned to you, waiting for you \(1\)/.test(waiting.head) && waiting.row.includes(TITLE.slice(0, 30)), JSON.stringify(waiting).slice(0, 300));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await a.ctx.close();
  await r.ctx.close();
} finally {
  await browser.close();
  await dropPerson(admin, rev);
  await dropPerson(admin, aoe);
  await admin({ op: 'rebuild-summary' });
  const left = (await admin({ op: 'export' })).rows.filter((x) => x.page === PAGE && !ORG.includes(x.kind)).length;
  check('clean-up: nothing left on the test page', left === 0, left);
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
