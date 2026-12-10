#!/usr/bin/env node
/*
 * A QA note's category (10 Dec 2026, the team's list), in the browser on the review's dev server
 * (Stage): the editor offers Content, Images & Assets, Layout & Presentation, Responsive Behavior,
 * Links, CTAs & Functionality, Performance Score, Accessibility, Other, in that order, Content
 * first for a new note; a note saved with a new one (Accessibility) shows it in the list, also
 * after a reload. A test person (test-person.mjs), removed after with everything it wrote.
 * usage: node tools/review/backend/test/notes-topics-tool.test.mjs <dev server with stryker.com's
 *   pages, e.g. http://localhost:3223> [page]
 */
import { createRequire } from 'module';
import { actionUrl, TEST } from '../target.mjs';
import { testPerson } from './test-person.mjs';

const S = '/home/node/.excat-marketplaces/excat-marketplace/excat/skills/excat-content-import/scripts';
const { chromium } = createRequire(`${S}/package.json`)('playwright');
const admin = async (p) => (await (await fetch(actionUrl(TEST.ns), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ space: 'main', ...p }) })).json()).body;
const [base = 'http://localhost:3223', PAGE = '/us/en/about/corporate-responsibility/cr-hub'] = process.argv.slice(2);
const TOPICS = ['Content', 'Images & Assets', 'Layout & Presentation', 'Responsive Behavior', 'Links', 'CTAs & Functionality', 'Performance Score', 'Accessibility', 'Other'];
let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${String(detail).slice(0, 400)}`}`);
  if (!ok) failed += 1;
};
const rev = await testPerson(admin, { name: 'tool test note topics', role: 'reviewer', paths: ['/'] });
const browser = await chromium.launch();
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 950 } });
  await ctx.route(/altcha|captcha/i, (x) => x.abort());
  const p = await ctx.newPage();
  p.setDefaultTimeout(30000);
  p.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  const url = `${base}/tools/review/index.html?page=${encodeURIComponent(PAGE)}&mode=side&vp=1440#session=${encodeURIComponent(rev.token)}`;
  await p.goto(url);
  await p.waitForSelector('.rv-src-page img', { timeout: 60000 });
  await p.waitForTimeout(3000);
  await p.click('[data-action="note"]');
  await p.waitForFunction(() => !document.querySelector('.rv-src-check-busy'), null, { timeout: 240000 });
  const std = await p.locator('.rv-std').boundingBox();
  await p.mouse.click(std.x + 300, std.y + 400);
  await p.waitForSelector('.rv-note-editor:not([hidden]) select[aria-label="Category"]', { timeout: 10000 });
  const offered = await p.evaluate(() => {
    const s = document.querySelector('.rv-note-editor select[aria-label="Category"]');
    return { labels: [...s.options].map((o) => o.textContent), chosen: s.selectedOptions[0]?.textContent };
  });
  check('the editor offers the nine categories, in the team\'s order', JSON.stringify(offered.labels) === JSON.stringify(TOPICS), JSON.stringify(offered.labels));
  check('… a new note starts on Content', offered.chosen === 'Content', offered.chosen);
  await p.selectOption('.rv-note-editor select[aria-label="Category"]', { label: 'Accessibility' });
  await p.fill('.rv-note-editor textarea', 'tool test topics: the button has no accessible name');
  await p.click('.rv-note-editor .rv-primary');
  await p.waitForFunction(() => !document.querySelector('.rv-note-editor')?.childElementCount, null, { timeout: 60000 });
  await p.waitForTimeout(2500);
  const listed = () => p.evaluate(() => [...document.querySelectorAll('.rv-note .rv-note-text')].map((e) => e.textContent));
  const first = await listed();
  check('saved: the note listed as Accessibility', first.some((t) => t.startsWith('Accessibility')), JSON.stringify(first));
  await p.reload();
  await p.waitForSelector('.rv-note .rv-note-text', { timeout: 60000 });
  await p.waitForTimeout(1500);
  const again = await listed();
  check('… after a reload too', again.some((t) => t.startsWith('Accessibility')), JSON.stringify(again));
  check('no page errors', errors.length === 0, errors.join(' | '));
} finally {
  await browser.close();
  const purged = await admin({ op: 'purge-invite', id: rev.id });
  await admin({ op: 'person-forget', email: rev.email });
  check('clean-up: the note and its message removed', purged.deleted >= 2, JSON.stringify(purged));
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
