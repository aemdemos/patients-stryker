#!/usr/bin/env node
/*
 * Shared filters and the page picker (25 Nov 2026), in a browser on the review's dev server (Stage
 * by default): the status page and the review tool open in two tabs of one browser. A search and
 * a status set on the status page filter the tool's list at once (the Filter button dark, with
 * how many), the order too; Clear all in the tool clears them on the status page. The picker: the
 * page's title and full path (never cut, selectable, Copy), its list right below it with the
 * current page marked and whole paths (a drag selects one), a search that marks the words,
 * ↓ / Enter opens a page, Esc closes, / opens it. Signed in the DA way (30 Nov 2026): a test
 * person and a review session (`#session=`), removed after.
 * usage: node tools/review/backend/test/filters-tool.test.mjs <dev server, e.g. http://localhost:3220>
 */
import { createRequire } from 'module';
import { REVIEW } from '../../config.js';
import { TEST, actionUrl } from '../target.mjs';

const S = '/home/node/.excat-marketplaces/excat-marketplace/excat/skills/excat-content-import/scripts';
const { chromium } = createRequire(`${S}/package.json`)('playwright');
const base = process.argv[2] || 'http://localhost:3220';
const SPACE = REVIEW.space;
const admin = async (p) => (await (await fetch(actionUrl(TEST.ns), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ space: SPACE, ...p }) })).json()).body;
let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${String(detail).slice(0, 300)}`}`);
  if (!ok) failed += 1;
};

const EMAIL = 'zz-tool-filters@example.com';
await admin({
  op: 'person-put', email: EMAIL, name: 'tool test filters reviewer', role: 'reviewer', paths: ['/'],
});
const { session } = await admin({ op: 'test-session', email: EMAIL });
const browser = await chromium.launch();
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 } });
  await ctx.route(/altcha|captcha/, (r) => r.abort());
  const tool = await ctx.newPage();
  tool.setDefaultTimeout(60000);
  tool.on('pageerror', (e) => errors.push(String(e.stack || e).split('\n').slice(0, 3).join(' ').slice(0, 300)));
  // (the session is kept in this browser: the status page's tab has it too)
  await tool.goto(`${base}/tools/review/index.html#session=${encodeURIComponent(session)}`);
  await tool.waitForFunction(() => /\/ \d+/.test(document.querySelector('.rv-count')?.textContent || ''), null, { timeout: 90000 });
  await tool.evaluate(() => document.querySelector('.rv-filter summary') && window.localStorage.length);
  const total = Number((await tool.textContent('.rv-count')).split('/ ')[1]);
  const status = await ctx.newPage();
  status.on('pageerror', (e) => errors.push(String(e.stack || e).split('\n').slice(0, 3).join(' ').slice(0, 300)));
  await status.goto(`${base}/tools/review/status.html`);
  await status.waitForFunction(() => /pages/.test(document.querySelector('.st-count')?.textContent || ''), null, { timeout: 90000 });
  // (start from no filter)
  if (!(await status.$eval('.st-clear', (b) => b.disabled))) await status.click('.st-clear');

  // 1. the status page's search and status reach the tool (words from this review's own pages:
  // the first page's area and next folder)
  const words = await status.evaluate(() => {
    const path = document.querySelector('.st-table .st-col-page small')?.textContent || '/us/en/about/news/x';
    const parts = path.split('/').filter(Boolean);
    return { search: parts.slice(2, 4).join(' '), mark: parts[3] || parts[2] };
  });
  await status.fill('.st-search', words.search);
  // (the status: its tile; 15 Dec 2026 the State select is gone, the tiles are the one choice)
  check('the status page: no State select (the tiles choose the states)', !(await status.$('.st-state')) && !!(await status.$('.st-tile.st-unreviewed')));
  await status.click('.st-tile.st-unreviewed');
  const statusShows = Number((await status.textContent('.st-count')).split(' of ')[0]);
  const got = await tool.waitForFunction((n) => document.querySelector('.rv-count').textContent.endsWith(`/ ${n}`), statusShows, { timeout: 10000 }).then(() => true).catch(() => false);
  const btn = await tool.evaluate(() => ({ on: document.querySelector('.rv-filter summary').classList.contains('rv-filter-on'), n: document.querySelector('.rv-filter-n')?.textContent }));
  check(`the status page's search and status filter the tool's list at once (${statusShows} of ${total})`, got && statusShows > 0 && statusShows < total, await tool.textContent('.rv-count'));
  check('… the Filter button dark, with how many filters', btn.on && btn.n === '2', JSON.stringify(btn));
  // 2. the picker: the filtered list, the current page marked, search marks the words
  await tool.click('.rv-pick-open');
  const pick = await tool.evaluate(() => ({
    open: !document.querySelector('.rv-pick-pop').hidden,
    items: document.querySelectorAll('.rv-pick-item').length,
    shows: document.querySelector('.rv-pick-shows').textContent,
    focused: document.activeElement?.classList.contains('rv-pick-search'),
    nul: /null/.test(document.querySelector('.rv-pick-pop').textContent),
  }));
  check('the picker opens below its box: the filtered pages, what is filtered, the search focused', pick.open && pick.items === statusShows && pick.shows.includes(`Filtered: "${words.search}"`) && pick.focused && !pick.nul, JSON.stringify(pick));
  await tool.keyboard.type(words.mark.slice(0, 4));
  const marks = await tool.evaluate(() => document.querySelectorAll('.rv-pick-item mark').length);
  check('… its search marks the words', marks > 0, marks);
  const before = await tool.textContent('.rv-pick-title');
  await tool.keyboard.press('ArrowDown');
  const target = await tool.evaluate(() => document.querySelector('.rv-pick-on .rv-pick-item-title').textContent);
  await tool.keyboard.press('Enter');
  const opened = await tool.waitForFunction((t) => document.querySelector('.rv-pick-title').textContent === t && document.querySelector('.rv-pick-pop').hidden, target, { timeout: 15000 }).then(() => true).catch(() => false);
  check('… ↓ and Enter open the next page', opened && target !== before, JSON.stringify({ before, target }));
  await tool.keyboard.press('/');
  const slash = await tool.evaluate(() => !document.querySelector('.rv-pick-pop').hidden);
  await tool.keyboard.press('Escape');
  const esc = await tool.evaluate(() => document.querySelector('.rv-pick-pop').hidden);
  check('… / opens it, Esc closes it', slash && esc, JSON.stringify({ slash, esc }));
  const box = await tool.evaluate(() => {
    const path = document.querySelector('.rv-pick-path');
    const item = document.querySelector('.rv-pick-item-path');
    return {
      path: path.textContent, select: getComputedStyle(path).userSelect, cut: path.scrollWidth > path.clientWidth, org: document.querySelector('.rv-pick-org')?.textContent || '', dot: !!document.querySelector('.rv-pick-open .rv-pick-dot'), copy: !!document.querySelector('.rv-pick-copy'), item: item?.textContent || '',
    };
  });
  check('… the box shows the full path, never cut, selectable; the status dot, no Copy (3 Dec 2026)', box.path.startsWith('/us/en/') && box.select !== 'none' && !box.cut && box.dot && !box.copy, JSON.stringify(box));
  // (a drag over a path in the list selects it and doesn't open the page)
  await tool.keyboard.press('/');
  // (the list settles first: it scrolls to the current page as it opens)
  await tool.waitForTimeout(600);
  const first = tool.locator('.rv-pick-item-path').first();
  const r = await first.boundingBox();
  const at = await tool.textContent('.rv-pick-title');
  await tool.mouse.move(r.x + 2, r.y + r.height / 2);
  await tool.mouse.down();
  await tool.mouse.move(r.x + r.width - 2, r.y + r.height / 2, { steps: 8 });
  await tool.mouse.up();
  await tool.waitForTimeout(800);
  const drag = await tool.evaluate(() => ({ sel: String(window.getSelection()), open: !document.querySelector('.rv-pick-pop').hidden }));
  check('… a path in the list: a drag selects it (the list stays, the page too)', drag.sel.startsWith('/us/en/') && drag.open && (await tool.textContent('.rv-pick-title')) === at, JSON.stringify(drag));
  await tool.keyboard.press('Escape');
  await tool.click('.rv-pick-path');
  // 3. the order, from the tool to the status page
  await tool.click('.rv-filter summary');
  await tool.selectOption('.rv-filter-body select[aria-label="Sort"]', 'path');
  const order = await status.waitForFunction(() => document.querySelector('.sp-sort')?.dataset.order === 'path', null, { timeout: 10000 }).then(() => true).catch(() => false);
  check('the tool\'s order reaches the status page', order);
  // 4. several areas (15 Dec 2026: every filter of choices takes several, with a search box):
  // on the status page, two areas by their search; the tool shows the pages of either
  await tool.click('.rv-filter-clear');
  await status.waitForFunction(() => document.querySelector('.st-search').value === '', null, { timeout: 10000 });
  // (the dropdowns: the panel's Compact style, 18 Dec 2026)
  await status.click('.sp-style button[data-style="compact"]');
  const areas = await status.evaluate(() => [...document.querySelectorAll('.st-f-area .ui-ms-item')]
    .map((l) => ({ value: l.querySelector('input').value, text: l.textContent, n: Number((l.textContent.match(/\((\d+)\)$/) || [])[1] || 0) }))
    .filter((a) => a.n > 0).slice(0, 2));
  await status.click('.st-f-area summary');
  // (the search box takes the focus once the dropdown has opened)
  await status.waitForFunction(() => document.activeElement?.classList.contains('ui-ms-search'), null, { timeout: 3000 }).catch(() => null);
  const open = await status.evaluate(() => ({ focused: document.activeElement?.classList.contains('ui-ms-search'), items: document.querySelectorAll('.st-f-area .ui-ms-item').length }));
  check('a filter of choices opens with its search box focused', open.focused && open.items >= 2, JSON.stringify(open));
  // (the first area's name typed: only it left, Enter ticks it)
  const word = areas[0].text.replace(/ \(\d+\)$/, '');
  await status.keyboard.type(word);
  const left = await status.evaluate(() => [...document.querySelectorAll('.st-f-area .ui-ms-item')].filter((l) => !l.hidden).length);
  await status.keyboard.press('Enter');
  await status.fill('.st-f-area .ui-ms-search', '');
  await status.check(`.st-f-area input[value="${areas[1].value}"]`);
  const both = areas[0].n + areas[1].n;
  const shownNow = Number((await status.textContent('.st-count')).split(' of ')[0]);
  const sum = await status.textContent('.st-f-area summary');
  check(`… its search narrows the list (${left} left for "${word}"), Enter ticks it; two areas: the pages of either (${shownNow} = ${both})`, left >= 1 && shownNow === both && /^Area: .+, .+/.test(sum), JSON.stringify({ left, shownNow, both, sum }));
  const inTool = await tool.waitForFunction((n) => document.querySelector('.rv-count').textContent.endsWith(`/ ${n}`), both, { timeout: 10000 }).then(() => true).catch(() => false);
  // (the filter panel: still open from the order)
  if (!(await tool.$eval('.rv-filter', (d) => d.open))) await tool.click('.rv-filter summary');
  const toolTicks = await tool.evaluate(() => [...document.querySelectorAll('.rv-f-areas input:checked')].map((i) => i.value));
  check('… the tool shows the same pages, its Area filter with both ticked', inTool && toolTicks.length === 2 && toolTicks.includes(areas[0].value) && toolTicks.includes(areas[1].value), JSON.stringify(toolTicks));
  // (Esc closes the status page's dropdown; a click elsewhere too)
  await status.click('.st-f-area summary');
  await status.keyboard.press('Escape');
  const closed = await status.evaluate(() => !document.querySelector('.st-f-area').open);
  check('… Esc closes the dropdown', closed);
  // 5. Clear all in the tool clears them on the status page
  await tool.click('.rv-filter-clear');
  const cleared = await status.waitForFunction(() => document.querySelector('.st-search').value === '' && !document.querySelector('.st-tile.st-picked') && document.querySelector('.st-f-area summary').textContent === 'Area: All', null, { timeout: 10000 }).then(() => true).catch(() => false);
  const after = await tool.evaluate(() => ({ count: document.querySelector('.rv-count').textContent, on: document.querySelector('.rv-filter summary').classList.contains('rv-filter-on') }));
  check('Clear all in the tool: no filter on the status page either, every page in the tool', cleared && after.count.endsWith(`/ ${total}`) && !after.on, JSON.stringify(after));
  // (the order stays: it is no filter; back to the default)
  await tool.selectOption('.rv-filter-body select[aria-label="Sort"]', 'waiting');
  // 6. whole addresses in the search (19 Dec 2026): a page's stryker.com address (from the scope
  // table) and its migrated one each find that page; both together, two pages
  const two = await status.evaluate(async () => {
    const { default: load } = await import('./pages.js');
    const shown = new Set([...document.querySelectorAll('.st-table .st-col-page small')].map((x) => x.textContent));
    return (await load({ all: true })).filter((x) => x.source && shown.has(x.path)).slice(0, 2)
      .map((x) => ({ path: x.path, source: x.source }));
  });
  const found = async (text) => {
    await status.fill('.st-search', text);
    await status.waitForTimeout(400);
    return status.$$eval('.st-table .st-col-page small', (xs) => xs.map((x) => x.textContent));
  };
  const bySource = await found(`  ${two[0].source}?utm=x#top `);
  const byMigrated = await found(`https://main--stryker-com--strykerenterprise.aem.page${two[0].path}`);
  const byBoth = await found(`${two[0].source}\n${two[1].source}`);
  check('the search takes whole addresses: the stryker.com one, the migrated one, several', bySource.join() === two[0].path && byMigrated.join() === two[0].path && byBoth.length === 2 && byBoth.includes(two[1].path), JSON.stringify({ two, bySource, byMigrated, byBoth }));
  const toolSees = await tool.waitForFunction(() => document.querySelector('.rv-count').textContent.endsWith('/ 2'), null, { timeout: 10000 }).then(() => true).catch(() => false);
  check('… the tool lists the same two pages', toolSees, await tool.textContent('.rv-count'));
  await status.fill('.st-search', '');
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
  await admin({ op: 'purge-invite', id: `p:${EMAIL}` });
  await admin({ op: 'person-forget', email: EMAIL });
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
