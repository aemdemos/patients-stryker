#!/usr/bin/env node
/*
 * Colour tags and the Status page's table (7 Dec 2026), in a browser on the review's dev server
 * (Stage by default). A reviewer: tags a page in its row (the 8 colours' menu), names a colour in
 * the Tags box (the name shows in the filter), filters by the tag, tags two pages from the
 * selection bar and takes the tag off again (asked first); the review page shows the page's tag.
 * The table: a click on Page orders by path (again: the other way), a dragged header edge keeps
 * its width after a reload, and the table scrolls sideways when wider than the window. Test people
 * on two published pages nobody used (their entries and the colour's name removed after).
 * usage: node tools/review/backend/test/tags-tool.test.mjs <dev server, e.g. http://localhost:3223>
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

const ORG = ['batch', 'group', 'representative'];
const used = new Set((await admin({ op: 'export' })).rows.filter((r) => !ORG.includes(r.kind)).map((r) => r.page));
const live = await (await fetch('https://main--stryker-com--strykerenterprise.aem.live/us/en/query-index.json?limit=2000')).json();
// (two pages nobody used, in one folder: a search for the folder shows them both; any section,
// since people try tags on Stage too, e.g. every news page tagged on 7 Dec 2026)
const unused = live.data.map((p) => p.path).filter((p) => !used.has(p) && p.split('/').length > 4).sort();
const folderOf = (path) => path.slice(0, path.lastIndexOf('/'));
const FOLDER = [...new Set(unused.map(folderOf))]
  .find((f) => unused.filter((x) => folderOf(x) === f).length >= 2 && live.data.filter((x) => x.path.includes(f)).length < 200);
const [A, B] = unused.filter((x) => folderOf(x) === FOLDER);
const SEARCH = FOLDER;
console.log(`test pages: ${A}, ${B}`);
const NAME = 'tool test tags ui';
const rev = await testPerson(admin, { name: NAME, paths: ['/'], space: SPACE });
const browser = await chromium.launch();
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 950 } });
  await ctx.route(/altcha|captcha/, (r) => r.abort());
  const p = await ctx.newPage();
  p.setDefaultTimeout(60000);
  p.on('pageerror', (e) => errors.push(String(e.stack || e).split('\n').slice(0, 2).join(' ').slice(0, 300)));
  p.on('dialog', (d) => d.accept());
  const ready = () => p.waitForFunction(() => /pages/.test(document.querySelector('.st-count')?.textContent || ''));
  const row = (path) => `.st-table tbody tr:has(small:text-is("${path}"))`;
  const tagsOf = (path) => p.$eval(`${row(path)} .ui-tags-btn`, (b) => b.textContent).catch(() => 'not listed');
  await p.goto(`${base}/tools/review/status.html#session=${encodeURIComponent(rev.token)}`);
  await ready();
  // (the two test pages in view: searched for)
  await p.fill('.st-search', SEARCH);
  await p.waitForTimeout(800);

  // the table
  const heads = await p.$$eval('.st-table thead th', (ths) => ths.map((th) => th.textContent.trim()));
  check('the table: a Tags column', heads.includes('Tags'), JSON.stringify(heads));
  const wide = await p.$eval('.st-table', (b) => ({ sw: b.scrollWidth, cw: b.clientWidth }));
  check('the table scrolls sideways when wider than the window', wide.sw > wide.cw, JSON.stringify(wide));
  const paths = () => p.$$eval('.st-table tbody tr small.rs-muted', (s) => s.map((x) => x.textContent).slice(0, 8));
  await p.click('.st-table thead th.st-col-page .st-sort');
  await p.waitForTimeout(300);
  const up = await paths();
  check('a click on Page: ordered by path, A to Z', up.length >= 2 && up.every((x, i) => i === 0 || up[i - 1].localeCompare(x, undefined, { numeric: true }) <= 0), JSON.stringify(up));
  await p.click('.st-table thead th.st-col-page .st-sort');
  await p.waitForTimeout(300);
  const down = await paths();
  check('… again: Z to A', down.every((x, i) => i === 0 || down[i - 1].localeCompare(x, undefined, { numeric: true }) >= 0), JSON.stringify(down));
  // (the edge in view first: the table scrolls in its box)
  const grip = await p.$('.st-table thead th.st-col-area .st-resize');
  await grip.scrollIntoViewIfNeeded();
  const g = await grip.boundingBox();
  const before = await p.$eval('.st-table thead th.st-col-area', (th) => th.getBoundingClientRect().width);
  await p.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
  await p.mouse.down();
  await p.mouse.move(g.x + g.width / 2 + 90, g.y + g.height / 2, { steps: 6 });
  await p.mouse.up();
  await p.waitForTimeout(300);
  await p.reload();
  await ready();
  const after = await p.$eval('.st-table thead th.st-col-area', (th) => th.getBoundingClientRect().width);
  check('a column dragged wider keeps its width after a reload', after - before > 60, JSON.stringify({ before, after }));
  const sortKept = await p.$eval('.st-table thead th.st-col-page', (th) => th.getAttribute('aria-sort'));
  check('… and the order by Page (Z to A) too', sortKept === 'descending', sortKept);

  // a tag in a row
  await p.fill('.st-search', SEARCH);
  await p.waitForTimeout(800);
  await p.click(`${row(A)} .ui-tags-btn`);
  await p.click('.ui-tag-menu .ui-tag-item:nth-child(2)');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(2500);
  check('a row\'s menu: the page tagged red', /Red/.test(await tagsOf(A)), await tagsOf(A));
  // a colour's name
  // (the panel's Manage tab, 18 Dec 2026)
  if (await p.locator('.sp-vtab[data-tab="manage"]').getAttribute('aria-selected') !== 'true') await p.click('.sp-vtab[data-tab="manage"]');
  await p.click('.st-tags-box > summary');
  await p.fill('.st-tag-row:nth-child(2) .st-tag-name', 'tool test: hero to check');
  await p.press('.st-tag-row:nth-child(2) .st-tag-name', 'Enter');
  await p.waitForFunction(() => /Saved/.test(document.querySelector('.st-tag-row:nth-child(2) .st-tag-said')?.textContent || ''), null, { timeout: 15000 }).catch(() => null);
  await p.waitForTimeout(800);
  check('the colour\'s name in the row', /tool test: hero to check/.test(await tagsOf(A)), await tagsOf(A));
  // (the dropdowns: the panel's Filters tab, its Compact style, 18 Dec 2026)
  if (await p.locator('.sp-vtab[data-tab="filters"]').getAttribute('aria-selected') !== 'true') await p.click('.sp-vtab[data-tab="filters"]');
  await p.click('.sp-style button[data-style="compact"]');
  const opts = await p.$$eval('.st-f-tag .ui-ms-item', (o) => o.map((x) => x.textContent));
  // (other pages may carry the colour already: people try tags on Stage too)
  check('… and in the Tag filter', opts.some((t) => /tool test: hero to check \(\d+\)/.test(t)), JSON.stringify(opts));
  // the filter
  await p.fill('.st-search', '');
  // (15 Dec 2026: several tags may be ticked; here the one)
  await p.click('.st-f-tag summary');
  await p.check('.st-f-tag input[value="red"]');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(800);
  const only = await p.$$eval('.st-table tbody tr small.rs-muted', (s) => s.map((x) => x.textContent));
  check('the Tag filter: the tagged page, not the other one', only.includes(A) && !only.includes(B), JSON.stringify(only));
  // (two tags: red or "no tag" shows both pages, the other one has no tag)
  await p.fill('.st-search', SEARCH);
  await p.click('.st-f-tag summary');
  await p.check('.st-f-tag input[value="none"]');
  await p.waitForTimeout(800);
  const either = await p.$$eval('.st-table tbody tr small.rs-muted', (s) => s.map((x) => x.textContent));
  const sum = await p.textContent('.st-f-tag summary');
  check('several tags: the pages with either (the tagged page and the untagged one)', either.includes(A) && either.includes(B) && /^Tag: .+, no tag$/.test(sum), JSON.stringify({ either: either.length, sum }));
  await p.click('.st-f-tag .ui-ms-clear');
  await p.keyboard.press('Escape');
  // the selection bar: both pages, then the tag off again
  await p.fill('.st-search', SEARCH);
  await p.waitForTimeout(800);
  await p.check(`${row(A)} input[type=checkbox]`);
  await p.check(`${row(B)} input[type=checkbox]`);
  // (the Actions bar, 18 Dec 2026: the action's choices open above it)
  await p.click('.st-bulk .sp-action:has-text("Add or remove a tag")');
  await p.selectOption('.st-bulk .st-tag-pick', 'red');
  await p.click('.st-bulk .st-bulk-group:has(.st-tag-pick) button:has-text("Add")');
  await p.waitForFunction(() => /tagged/.test(document.querySelector('.st-org-msg')?.textContent || ''), null, { timeout: 30000 }).catch(() => null);
  await p.waitForTimeout(1000);
  check('the selection bar: both pages tagged', /hero to check/.test(await tagsOf(A)) && /hero to check/.test(await tagsOf(B)), `${await tagsOf(A)} | ${await tagsOf(B)}`);
  if (await p.locator('.st-bulk .st-tag-pick').isHidden()) await p.click('.st-bulk .sp-action:has-text("Add or remove a tag")');
  await p.selectOption('.st-bulk .st-tag-pick', 'red');
  await p.click('.st-bulk .st-bulk-group:has(.st-tag-pick) button:has-text("Remove")');
  const asked = await p.waitForSelector('dialog.ui-dialog', { timeout: 5000 }).catch(() => null);
  check('taking a tag off: asked first', !!asked);
  if (asked) await p.click('dialog.ui-dialog .ui-ask-actions button:first-child');
  await p.waitForFunction(() => /untagged/.test(document.querySelector('.st-org-msg')?.textContent || ''), null, { timeout: 30000 }).catch(() => null);
  await p.waitForTimeout(1000);
  check('… then off both pages', /No tags/.test(await tagsOf(A)) && /No tags/.test(await tagsOf(B)), `${await tagsOf(A)} | ${await tagsOf(B)}`);
  const ov = await (await fetch(`${WEB}/overview`, { headers: { 'x-review-invite': rev.token } })).json();
  check('… in the backend too', ![A, B].some((x) => ov.pages.find((pg) => pg.page === x)?.tags?.length), JSON.stringify([A, B].map((x) => ov.pages.find((pg) => pg.page === x)?.tags)));

  // the review page
  await p.goto(`${base}/tools/review/index.html?page=${encodeURIComponent(B)}&mode=side#session=${encodeURIComponent(rev.token)}`);
  await p.waitForSelector('.rv-tags-btn');
  await p.click('.rv-tags-btn');
  // (the colour's name as the review shows it now: people name the colours on Stage too)
  const picked = (await p.textContent('.ui-tag-menu .ui-tag-item:nth-child(6) .ui-tag-name')).trim();
  await p.click('.ui-tag-menu .ui-tag-item:nth-child(6)');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(3000);
  const line = await p.textContent('.rv-status-tags');
  check('the review page: the page\'s tag under its status', line.includes(picked), `${line} (wanted ${picked})`);
  const ov2 = await (await fetch(`${WEB}/overview`, { headers: { 'x-review-invite': rev.token } })).json();
  check('… saved', JSON.stringify(ov2.pages.find((pg) => pg.page === B)?.tags) === '["blue"]', JSON.stringify(ov2.pages.find((pg) => pg.page === B)?.tags));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
  await fetch(`${WEB}/overview`, {
    method: 'POST', headers: { 'x-review-invite': rev.token, 'content-type': 'application/json' }, body: JSON.stringify({ op: 'tag-name', colour: 'red', name: '' }),
  });
  await admin({ op: 'purge-by', by: NAME });
  await dropPerson(admin, rev);
  await admin({ op: 'rebuild-summary' });
  const left = (await admin({ op: 'export' })).rows.filter((x) => [A, B].includes(x.page) && !ORG.includes(x.kind)).length;
  check('clean-up: nothing left on the test pages', left === 0, left);
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
