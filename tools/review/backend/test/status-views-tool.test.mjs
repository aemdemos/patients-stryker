#!/usr/bin/env node
/*
 * The Status page's new layout (18 Dec 2026, the client's redesign), in a browser on the review's
 * dev server (Stage by default), as an AOE member (a test person, nothing written to the review):
 * - the views as tabs: a first visit opens All pages; My team's turn shows the AOE team's pages
 *   (the tile's count); a filter ticked in the lists marks the view changed (a dot), its ▾ menu
 *   offers Save as a new view / Discard changes; + New view (no filters, in italics); Save this
 *   view with a name and a description; kept after a reload; Duplicate (a copy, not saved),
 *   closed from its ▾ (no × on the tab); Delete (asked first);
 * - the description folds away once the list scrolls;
 * - the panel: Filters (Lists, Compact) and Manage; a click on the open tab folds it; its width
 *   dragged at its left edge, kept after a reload;
 * - ⚙ Columns hides a column (Show every column again); ⇅ Sort; the summary's chips (× takes a
 *   filter off), Clear all;
 * - the review tool lists the pages of the view open on the Status page.
 * usage: node tools/review/backend/test/status-views-tool.test.mjs <dev server, e.g. http://localhost:3235>
 */
import { createRequire } from 'module';
import { REVIEW } from '../../config.js';
import { TEST, actionUrl } from '../target.mjs';
import { testPerson, dropPerson } from './test-person.mjs';

const S = '/home/node/.excat-marketplaces/excat-marketplace/excat/skills/excat-content-import/scripts';
const { chromium } = createRequire(`${S}/package.json`)('playwright');
const base = process.argv[2] || 'http://localhost:3235';
const SPACE = REVIEW.space;
const admin = async (p) => (await (await fetch(actionUrl(TEST.ns), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ space: SPACE, ...p }) })).json()).body;
let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${String(detail).slice(0, 300)}`}`);
  if (!ok) failed += 1;
};

const aoe = await testPerson(admin, {
  name: 'tool test status views', paths: ['/'], space: SPACE, role: 'aoe',
});
const browser = await chromium.launch();
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.route(/altcha|captcha/, (r) => r.abort());
  const p = await ctx.newPage();
  p.setDefaultTimeout(30000);
  p.on('pageerror', (e) => errors.push(String(e.stack || e).split('\n').slice(0, 2).join(' ').slice(0, 300)));
  const ready = () => p.waitForFunction(() => /pages/.test(document.querySelector('.st-count')?.textContent || '') && document.querySelector('.sp-tab'), null, { timeout: 90000 });
  const count = async () => Number((await p.textContent('.st-count')).split(' of ')[0]);
  const tabs = () => p.$$eval('.sp-tab', (t) => t.map((x) => ({ name: x.querySelector('.sp-tab-btn')?.textContent || x.textContent, on: x.classList.contains('sp-on'), temp: x.classList.contains('sp-temp'), dot: !!x.querySelector('.sp-changed') })));
  const onTab = async () => (await tabs()).find((t) => t.on);
  const menu = async (item) => {
    await p.click('.sp-tab.sp-on .sp-tab-caret');
    if (item) await p.click(`.sp-menu-item:has-text("${item}")`);
  };
  await p.goto(`${base}/tools/review/status.html#session=${encodeURIComponent(aoe.token)}`);
  await ready();
  await p.waitForTimeout(1000);

  // 1. the views
  const first = await tabs();
  const total = await count();
  check('a first visit: All pages open; the built-in views, then + New view; no filter', first.find((t) => t.on)?.name === 'All pages' && first.map((t) => t.name).slice(0, 4).join('|') === 'My team\'s turn|Assigned to me|New for me|All pages' && /New view/.test(first.at(-1).name) && !(await p.$('.sp-chip')), JSON.stringify(first));
  await p.click('.sp-tab-btn:has-text("My team\'s turn")');
  await p.waitForTimeout(600);
  const tile = Number(await p.textContent('.st-tile.st-waiting-aoe b'));
  const turn = { n: await count(), chips: await p.$$eval('.sp-chip', (c) => c.map((x) => x.textContent.replace('×', ''))), desc: await p.textContent('.sp-desc') };
  check(`My team's turn: the pages assigned to Adobe (${tile}), its chip, its description`, turn.n === tile && turn.chips.join() === 'Status: Assigned to Adobe' && /assigned to Adobe/.test(turn.desc), JSON.stringify(turn));
  // (the review tool lists the view's pages)
  const tool = await ctx.newPage();
  await tool.goto(`${base}/tools/review/index.html`);
  await tool.waitForFunction(() => /\/ \d+/.test(document.querySelector('.rv-count')?.textContent || ''), null, { timeout: 90000 });
  const inTool = Number((await tool.textContent('.rv-count')).split('/ ')[1]);
  check(`the review tool lists the pages of the view open here (${inTool})`, inTool === turn.n, `${inTool} / ${turn.n}`);
  await tool.close();
  // (a filter ticked in the lists: the view changed)
  await p.click('.sp-tab-btn:has-text("All pages")');
  await p.waitForTimeout(400);
  const area = await p.$eval('.sp-facet[data-facet="area"] .sp-choice', (l) => ({ value: l.querySelector('input').value, n: Number(l.querySelector('em').textContent) }));
  await p.check(`.sp-facet[data-facet="area"] input[value="${area.value}"]`);
  await p.waitForTimeout(500);
  const changed = { tab: await onTab(), n: await count(), chips: await p.$$eval('.sp-chip', (c) => c.length) };
  await menu();
  const items = await p.$$eval('.sp-menu-item b', (x) => x.map((y) => y.textContent));
  check('a tick in the lists: the view marked changed, the pages of the area, a chip; its menu: Save as a new view, Discard changes, Duplicate', changed.tab.dot && changed.n === area.n && changed.chips === 1 && items.join('|') === 'Save as a new view…|Discard changes|Duplicate', JSON.stringify({ changed, items }));
  await p.click('.sp-menu-item:has-text("Discard changes")');
  await p.waitForTimeout(500);
  check('… Discard changes: the built-in view as it was', !(await onTab()).dot && await count() === total, JSON.stringify(await onTab()));
  // (+ New view, a filter, saved with a name and a description)
  await p.click('.sp-newtab');
  await p.waitForTimeout(400);
  const fresh = await onTab();
  check('+ New view: a tab in italics, every page', fresh.temp && /^New view \d+/.test(fresh.name) && await count() === total, JSON.stringify(fresh));
  await p.check(`.sp-facet[data-facet="area"] input[value="${area.value}"]`);
  await p.waitForTimeout(400);
  await menu('Save this view');
  await p.fill('.sp-view-name', 'zz test area view');
  await p.fill('.sp-view-desc', 'tool test: one area');
  await p.click('.ui-dialog .ui-ask-btn:has-text("Save")');
  await p.waitForTimeout(500);
  await p.reload();
  await ready();
  await p.waitForTimeout(1000);
  const kept = { tab: await onTab(), n: await count(), desc: await p.textContent('.sp-desc') };
  check('saved with a name and a description; after a reload: open, its filters, its description, ✎ to edit it', kept.tab.name === 'zz test area view' && !kept.tab.temp && kept.n === area.n && /tool test: one area/.test(kept.desc) && !!(await p.$('.sp-desc-edit')), JSON.stringify(kept));
  await menu('Duplicate');
  await p.waitForTimeout(400);
  const copy = await onTab();
  check('Duplicate: a copy, not saved yet, with the same filters', copy.name === 'zz test area view (copy)' && copy.temp && await count() === area.n, JSON.stringify(copy));
  // (no × on the tab: Close tab in its ▾, 19 Dec 2026)
  check('… no × on the tab', !(await p.$('.sp-tab-x')));
  await menu('Close tab');
  await p.waitForTimeout(400);
  check('… closed from its ▾', !(await tabs()).some((t) => t.name === 'zz test area view (copy)'));
  await p.click('.sp-tab-btn:has-text("zz test area view")');
  await p.waitForTimeout(400);
  await menu('Delete view');
  const asked = await p.textContent('dialog.ui-dialog');
  await p.click('.ui-dialog .ui-ask-btn:has-text("Delete it")');
  await p.waitForTimeout(500);
  check('Delete view: asked first, the tab gone, All pages open', /Delete the view "zz test area view"/.test(asked) && !(await tabs()).some((t) => t.name === 'zz test area view') && (await onTab()).name === 'All pages', asked.slice(0, 120));

  // 2. the description folds away once the list scrolls
  await p.evaluate(() => document.querySelector('.st-table').scrollTo(0, 600));
  await p.waitForTimeout(500);
  const folded = await p.evaluate(() => ({ body: document.body.classList.contains('sp-scrolled'), h: document.querySelector('.sp-desc').getBoundingClientRect().height }));
  await p.evaluate(() => document.querySelector('.st-table').scrollTo(0, 0));
  await p.waitForTimeout(500);
  const back = await p.evaluate(() => document.querySelector('.sp-desc').getBoundingClientRect().height);
  check('the description folds away while the list is scrolled, back at the top', folded.body && folded.h < 2 && back > 10, JSON.stringify({ folded, back }));

  // 3. the panel
  await p.click('.sp-style button[data-style="compact"]');
  const compact = await p.evaluate(() => ({ lists: document.querySelector('.sp-lists').hidden, compact: !document.querySelector('.sp-compact').hidden, dropdowns: document.querySelectorAll('.sp-compact .ui-ms').length }));
  await p.click('.sp-style button[data-style="lists"]');
  check('Filters: Lists or Compact (the dropdowns)', compact.lists && compact.compact && compact.dropdowns >= 5, JSON.stringify(compact));
  await p.click('.sp-vtab[data-tab="manage"]');
  const manage = await p.evaluate(() => ({ filters: document.querySelector('[data-body="filters"]').hidden, tools: [...document.querySelectorAll('[data-body="manage"] > details > summary')].filter((s) => !s.closest('details').hidden).map((s) => s.textContent.split(/[ :]/)[0]) }));
  check('Manage: the tools (pages from a list, tag names, groups, the migration scope)', manage.filters && manage.tools.join() === 'Select,Tag,Groups,Migration', JSON.stringify(manage));
  await p.click('.sp-vtab[data-tab="manage"]');
  const fold = await p.evaluate(() => ({ folded: document.querySelector('.sp-panel').classList.contains('sp-folded'), w: Math.round(document.querySelector('.sp-panel').getBoundingClientRect().width) }));
  await p.click('.sp-vtab[data-tab="filters"]');
  check('a click on the open tab folds the panel away (its tabs stay)', fold.folded && fold.w < 60, JSON.stringify(fold));
  const grip = await p.locator('.sp-resize').boundingBox();
  // (19 Dec 2026: the drag edge on the panel's left edge, the whole panel's height; it had moved
  // to the window's left edge when the page stopped scrolling, out of anyone's reach)
  const edge = await p.evaluate(() => document.querySelector('.sp-panel').getBoundingClientRect().toJSON());
  check('the panel\'s drag edge sits on its left edge, all along it', Math.abs(grip.x + grip.width / 2 - edge.left) <= 2 && Math.abs(grip.y - edge.top) <= 2 && Math.abs(grip.height - edge.height) <= 2, JSON.stringify({ grip, edge }));
  const w0 = await p.evaluate(() => document.querySelector('[data-body="filters"]').getBoundingClientRect().width);
  await p.mouse.move(grip.x + 4, grip.y + 300);
  await p.mouse.down();
  await p.mouse.move(grip.x - 96, grip.y + 300, { steps: 6 });
  await p.mouse.up();
  const w1 = await p.evaluate(() => document.querySelector('[data-body="filters"]').getBoundingClientRect().width);
  await p.reload();
  await ready();
  const w2 = await p.evaluate(() => document.querySelector('[data-body="filters"]').getBoundingClientRect().width);
  check(`the panel's width: dragged at its left edge (${Math.round(w0)} → ${Math.round(w1)} px), kept after a reload`, w1 > w0 + 60 && Math.abs(w2 - w1) < 3, JSON.stringify({ w0, w1, w2 }));
  await p.dblclick('.sp-resize');

  // 4. ⚙ and ⇅, chips, Clear all
  await p.click('.sp-cols');
  await p.uncheck('.sp-pop label:has-text("Area") input');
  const heads = await p.$$eval('.st-table thead th', (t) => t.map((x) => x.textContent.trim()).filter(Boolean));
  await p.click('.sp-cols');
  await p.click('.sp-pop button:has-text("Show every column again")');
  const again = await p.$$eval('.st-table thead th', (t) => t.map((x) => x.textContent.trim()).filter(Boolean));
  check('⚙ Columns: Area hidden, then every column again', !heads.includes('Area') && again.includes('Area') && heads.includes('Status') && heads.includes('Page'), JSON.stringify({ heads, again }));
  await p.click('.sp-sort');
  await p.click('.sp-pop input[value="path"]');
  await p.waitForTimeout(400);
  const paths = await p.$$eval('.st-table tbody tr .st-col-page small', (s) => s.slice(0, 20).map((x) => x.textContent));
  const sorted = [...paths].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const sortSet = await p.evaluate(() => ({ order: document.querySelector('.sp-sort').dataset.order, dot: document.querySelector('.sp-sort').classList.contains('sp-icon-set') }));
  check('⇅ Sort: Page path A–Z (the button marked)', sortSet.order === 'path' && sortSet.dot && JSON.stringify(paths) === JSON.stringify(sorted), JSON.stringify({ sortSet, paths: paths.slice(0, 4) }));
  await p.click('.sp-sort');
  await p.click('.sp-pop input[value="waiting"]');
  await p.click('.st-tile.st-in-review');
  await p.fill('.st-search', 'news');
  await p.waitForTimeout(500);
  const chips = await p.$$eval('.sp-chip', (c) => c.map((x) => x.textContent.replace('×', '')));
  await p.click('.sp-chip:has-text("news") .sp-chip-x');
  await p.waitForTimeout(400);
  const afterX = { chips: await p.$$eval('.sp-chip', (c) => c.length), search: await p.inputValue('.st-search') };
  await p.click('.st-clear');
  await p.waitForTimeout(400);
  const cleared = { chips: await p.$$eval('.sp-chip', (c) => c.length), n: await count(), clear: await p.$eval('.st-clear', (b) => b.hidden) };
  check('the summary: a chip per filter, × takes one off, Clear all takes them all (then hides)', chips.join('|') === '"news"|Status: In review' && afterX.chips === 1 && afterX.search === '' && cleared.chips === 0 && cleared.n === total && cleared.clear, JSON.stringify({ chips, afterX, cleared }));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
  await dropPerson(admin, aoe);
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
