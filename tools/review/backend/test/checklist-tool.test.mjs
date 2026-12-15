#!/usr/bin/env node
/*
 * The QA checklist (14 Dec 2026, the customer's request), in a browser on the review's dev server
 * (Stage by default). A reviewer, on the review page: the Checklist box sits between the page's
 * status and its General page comments, closed at first; ticks two categories (saved, with the
 * reviewer's name), unticks one; the box stays open from page to page in the tab. The status
 * buttons each show their status's colour. The Status page: a QA checklist column (2/7), and the
 * checklist filter, "not checked yet for" and "checked for all of" a category, shared with the
 * tool's filter. Test people on two published pages nobody used (their entries removed after).
 * usage: node tools/review/backend/test/checklist-tool.test.mjs <dev server, e.g. http://localhost:3231>
 */
import { createRequire } from 'module';
import { REVIEW } from '../../config.js';
import { TEST, actionUrl } from '../target.mjs';
import { testPerson, dropPerson } from './test-person.mjs';

const S = '/home/node/.excat-marketplaces/excat-marketplace/excat/skills/excat-content-import/scripts';
const { chromium } = createRequire(`${S}/package.json`)('playwright');
const base = process.argv[2] || 'http://localhost:3231';
const SPACE = REVIEW.space;
const admin = async (p) => (await (await fetch(actionUrl(TEST.ns), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ space: SPACE, ...p }) })).json()).body;
const WEB = `https://${TEST.ns}.adobeioruntime.net/api/v1/web/std-review`;
let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${String(detail).slice(0, 300)}`}`);
  if (!ok) failed += 1;
};

const ORG = ['batch', 'group', 'representative'];
const used = new Set((await admin({ op: 'export' })).rows.filter((r) => !ORG.includes(r.kind)).map((r) => r.page));
const live = await (await fetch('https://main--stryker-com--strykerenterprise.aem.live/us/en/query-index.json?limit=2000')).json();
// (two pages nobody used, in one folder: a search for the folder shows them both)
const unused = live.data.map((p) => p.path).filter((p) => !used.has(p) && p.split('/').length > 4).sort();
const folderOf = (path) => path.slice(0, path.lastIndexOf('/'));
const FOLDER = [...new Set(unused.map(folderOf))]
  .find((f) => unused.filter((x) => folderOf(x) === f).length >= 2 && live.data.filter((x) => x.path.includes(f)).length < 200);
const [A, B] = unused.filter((x) => folderOf(x) === FOLDER);
console.log(`test pages: ${A}, ${B}`);
const NAME = 'tool test checklist';
const rev = await testPerson(admin, { name: NAME, paths: ['/'], space: SPACE });
const overview = async () => (await (await fetch(`${WEB}/overview`, { headers: { 'x-review-invite': rev.token } })).json()).pages;
const browser = await chromium.launch();
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  await ctx.route(/altcha|captcha/, (r) => r.abort());
  const p = await ctx.newPage();
  p.setDefaultTimeout(60000);
  p.on('pageerror', (e) => errors.push(String(e.stack || e).split('\n').slice(0, 2).join(' ').slice(0, 300)));
  const review = (page) => p.goto(`${base}/tools/review/index.html?page=${encodeURIComponent(page)}&mode=side#session=${encodeURIComponent(rev.token)}`);

  // the review page: the box, closed, between the status and the page comments
  await review(A);
  await p.waitForSelector('.rv-checklist .rv-check-item', { state: 'attached' });
  const place = await p.evaluate(() => {
    const box = document.querySelector('.rv-checklist');
    return {
      open: box.open,
      before: box.previousElementSibling?.className,
      after: box.nextElementSibling?.className,
      count: box.querySelector('.rv-checklist-count').textContent,
      items: [...box.querySelectorAll('.rv-check-name')].map((x) => x.textContent),
    };
  });
  check('the review page: the QA checklist, closed, between the status and the General page comments', !place.open && /rv-statusbox/.test(place.before) && /rv-pagebox/.test(place.after), JSON.stringify(place));
  check('… the QA notes\' 7 categories, none checked', place.items.join('|') === 'Content|Images & Assets|Layout & Presentation|Responsive Behavior|Links, CTAs & Functionality|Accessibility|Other' && place.count === '0 of 7 checked', JSON.stringify(place));
  // the status buttons in their statuses' colours
  const colours = await p.$$eval('.rv-status-actions .rv-page-state', (bs) => bs.map((b) => [b.textContent, getComputedStyle(b).backgroundColor]));
  const want = {
    'In review': 'rgb(212, 167, 44)', 'Send to the AOE team': 'rgb(207, 34, 46)', Approve: 'rgb(143, 209, 158)', "Skip: don't migrate": 'rgb(31, 35, 40)',
  };
  check('the status buttons: each in its status\'s colour', colours.length === 4 && colours.every(([t, c]) => want[t] === c), JSON.stringify(colours));
  // ticks
  await p.click('.rv-checklist > summary');
  await p.check('.rv-check-item:nth-child(1) input');
  await p.check('.rv-check-item:nth-child(6) input');
  // (saved: no tick says "saving…" any more; the time it took, in the log)
  const t0 = Date.now();
  await p.waitForFunction(() => document.querySelectorAll('.rv-check-done').length === 2
    && ![...document.querySelectorAll('.rv-check-by')].some((x) => /saving/.test(x.textContent)), null, { timeout: 30000 }).catch(() => null);
  console.log(`  saved after ${Date.now() - t0} ms`);
  const shown = await p.evaluate(() => ({
    count: document.querySelector('.rv-checklist-count').textContent,
    by: [...document.querySelectorAll('.rv-check-done .rv-check-by')].map((x) => x.textContent),
  }));
  check('two ticked: "2 of 7 checked", each with who ticked it', shown.count === '2 of 7 checked' && shown.by.length === 2 && shown.by.every((x) => x.startsWith(NAME)), JSON.stringify(shown));
  const ov = (await overview()).find((x) => x.page === A)?.checks || {};
  check('… saved: Content and Accessibility, by the reviewer', Object.keys(ov).sort().join(',') === 'accessibility,text' && ov.text.by === NAME && !!ov.text.at, JSON.stringify(ov));
  // another page: the box stays open in this tab, its own (empty) list
  await review(B);
  await p.waitForSelector('.rv-checklist .rv-check-item', { state: 'attached' });
  const onB = await p.evaluate(() => ({ open: document.querySelector('.rv-checklist').open, count: document.querySelector('.rv-checklist-count').textContent }));
  check('the next page: the box still open, its own list (0 of 7)', onB.open && onB.count === '0 of 7 checked', JSON.stringify(onB));
  // back: what was saved shows
  await review(A);
  await p.waitForSelector('.rv-checklist .rv-check-item', { state: 'attached' });
  await p.waitForTimeout(1500);
  const back = await p.$$eval('.rv-check-item input', (xs) => xs.map((x) => x.checked));
  check('back on the first page: its ticks as saved', back[0] && back[5] && back.filter(Boolean).length === 2, JSON.stringify(back));

  // the Status page: the column and the filter
  await p.goto(`${base}/tools/review/status.html#session=${encodeURIComponent(rev.token)}`);
  await p.waitForFunction(() => /pages/.test(document.querySelector('.st-count')?.textContent || ''));
  await p.fill('.st-search', FOLDER);
  await p.waitForTimeout(800);
  const row = (path) => `.st-table tbody tr:has(small:text-is("${path}"))`;
  const cell = (path) => p.$eval(`${row(path)} .st-checks-n`, (x) => x.textContent).catch(() => 'not listed');
  const heads = await p.$$eval('.st-table thead th', (ths) => ths.map((th) => th.textContent.trim()));
  check('the Status page: a QA checklist column', heads.includes('QA checklist'), JSON.stringify(heads));
  check('… 2/7 for the page, 0/7 for the other', await cell(A) === '2/7' && await cell(B) === '0/7', `${await cell(A)} | ${await cell(B)}`);
  const listed = () => p.$$eval('.st-table tbody tr small.rs-muted', (s) => s.map((x) => x.textContent));
  await p.click('.st-checks-sum');
  await p.check('.st-checks-cat:has(input[data-category="text"]) input');
  await p.waitForTimeout(800);
  const missing = await listed();
  check('the filter, "Not checked yet for" Content: the other page, not the checked one', missing.includes(B) && !missing.includes(A), JSON.stringify(missing));
  await p.selectOption('.st-checks-mode', 'done');
  await p.waitForTimeout(800);
  const done = await listed();
  check('… "Checked for all of" Content: the checked page only', done.includes(A) && !done.includes(B), JSON.stringify(done));
  check('… the filter\'s button says what it shows', /checked · Content/.test(await p.textContent('.st-checks-sum')), await p.textContent('.st-checks-sum'));
  // the tool's filter: the same filter
  await review(A);
  await p.waitForSelector('.rv-checklist .rv-check-item', { state: 'attached' });
  await p.click('.rv-filter summary');
  await p.waitForSelector('.rv-checks-mode', { state: 'attached' });
  const inTool = await p.evaluate(() => ({
    mode: document.querySelector('.rv-checks-mode')?.value,
    ticked: [...document.querySelectorAll('.rv-checks-cat input:checked')].map((x) => x.dataset.category),
  }));
  check('the tool\'s filter: the same (shared with the Status page)', inTool.mode === 'done' && inTool.ticked.join() === 'text', JSON.stringify(inTool));
  await p.$eval('.rv-filter-clear', (b) => b.click());
  await p.click('.rv-filter summary');
  // untick
  await p.uncheck('.rv-check-item:nth-child(1) input');
  await p.waitForFunction(() => document.querySelectorAll('.rv-check-done').length === 1
    && ![...document.querySelectorAll('.rv-check-by')].some((x) => /saving/.test(x.textContent)), null, { timeout: 30000 }).catch(() => null);
  await p.waitForTimeout(1000);
  const ov2 = (await overview()).find((x) => x.page === A)?.checks || {};
  check('unticked: only Accessibility left', Object.keys(ov2).join() === 'accessibility', JSON.stringify(ov2));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
  await admin({ op: 'purge-by', by: NAME });
  await dropPerson(admin, rev);
  await admin({ op: 'rebuild-summary' });
  const left = (await admin({ op: 'export' })).rows.filter((x) => [A, B].includes(x.page) && !ORG.includes(x.kind)).length;
  check('clean-up: nothing left on the test pages', left === 0, left);
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
