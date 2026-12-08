#!/usr/bin/env node
/*
 * Scroll Sync reaches both ends (1 Dec 2026), in a browser on the review's dev server (Stage by
 * default): on a page whose two sides differ a lot in layout, scrolling one side to its end
 * brings the other to its end too, and the top to the top, whichever side is scrolled; in between
 * the sides still follow each other. Side by side with the screenshot. A reviewer test person,
 * nothing written (removed after).
 * usage: node tools/review/backend/test/sync-ends-tool.test.mjs <dev server, e.g. http://localhost:3223> [page]
 */
import { createRequire } from 'module';
import { REVIEW } from '../../config.js';
import { TEST, actionUrl } from '../target.mjs';
import { testPerson, dropPerson } from './test-person.mjs';

const S = '/home/node/.excat-marketplaces/excat-marketplace/excat/skills/excat-content-import/scripts';
const { chromium } = createRequire(`${S}/package.json`)('playwright');
const base = process.argv[2] || 'http://localhost:3223';
const PAGE = process.argv[3] || '/us/en/about/corporate-responsibility/cr-hub';
const SPACE = REVIEW.space;
const admin = async (p) => (await (await fetch(actionUrl(TEST.ns), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ space: SPACE, ...p }) })).json()).body;
let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${String(detail).slice(0, 300)}`}`);
  if (!ok) failed += 1;
};

const rev = await testPerson(admin, { name: 'tool test sync ends', paths: [PAGE], space: SPACE });
const browser = await chromium.launch();
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 } });
  await ctx.route(/altcha|captcha/, (r) => r.abort());
  const p = await ctx.newPage();
  p.setDefaultTimeout(60000);
  p.on('pageerror', (e) => errors.push(String(e.stack || e).split('\n').slice(0, 2).join(' ').slice(0, 300)));
  await p.goto(`${base}/tools/review/index.html?page=${encodeURIComponent(PAGE)}&vp=1440&mode=side#session=${encodeURIComponent(rev.token)}`);
  await p.waitForFunction(() => document.querySelector('.rv-src-page img') && document.querySelector('.rv-std iframe').contentDocument?.body?.childElementCount, null, { timeout: 90000 });
  await p.waitForTimeout(4000);
  // (each side: where it is, how far it can go)
  const where = () => p.evaluate(() => {
    const w = document.querySelector('.rv-std iframe').contentWindow;
    const d = w.document.scrollingElement;
    const sc = document.querySelector('.rv-src-scroller');
    return {
      std: Math.round(w.scrollY),
      stdMax: Math.round(d.scrollHeight - w.innerHeight),
      src: Math.round(sc.scrollTop),
      srcMax: Math.round(sc.scrollHeight - sc.clientHeight),
    };
  });
  const scrollStd = (y) => p.evaluate((to) => document.querySelector('.rv-std iframe').contentWindow.scrollTo(0, to), y);
  const scrollSrc = (y) => p.evaluate((to) => {
    const sc = document.querySelector('.rv-src-scroller');
    sc.scrollTop = to;
  }, y);
  const settle = () => p.waitForTimeout(900);
  const near = (a, b) => Math.abs(a - b) <= 3;

  const start = await where();
  console.log('  sizes:', JSON.stringify(start));
  check('the two sides differ in length (a page that shows the problem)', Math.abs(start.stdMax - start.srcMax) > 200, JSON.stringify(start));
  // 1. the migrated page to its end: the screenshot to its end
  await scrollStd(start.stdMax + 1000);
  await settle();
  let at = await where();
  check('migrated page at its end → the screenshot at its end too', near(at.std, at.stdMax) && near(at.src, at.srcMax), JSON.stringify(at));
  // 2. back to the top
  await scrollStd(0);
  await settle();
  at = await where();
  check('migrated page at the top → the screenshot at the top too', at.std === 0 && near(at.src, 0), JSON.stringify(at));
  // 3. the other way: the screenshot to its end, then the top
  await scrollSrc(at.srcMax + 1000);
  await settle();
  at = await where();
  check('screenshot at its end → the migrated page at its end too', near(at.src, at.srcMax) && near(at.std, at.stdMax), JSON.stringify(at));
  await scrollSrc(0);
  await settle();
  at = await where();
  check('screenshot at the top → the migrated page at the top too', near(at.src, 0) && near(at.std, 0), JSON.stringify(at));
  // 4. in between: still following, never at an end
  await scrollStd(Math.round(start.stdMax / 2));
  await settle();
  at = await where();
  check('halfway on the migrated page → the screenshot in between too', at.src > 50 && at.src < at.srcMax - 50, JSON.stringify(at));
  // 5. step by step to the end with the wheel: the screenshot gets there with it
  await scrollStd(Math.round(start.stdMax * 0.8));
  await settle();
  const box = await p.evaluate(() => {
    const r = document.querySelector('.rv-std').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await p.mouse.move(box.x, box.y);
  for (let i = 0; i < 30; i += 1) {
    await p.mouse.wheel(0, 400);
    await p.waitForTimeout(60);
  }
  await settle();
  at = await where();
  check('the wheel on the migrated page to its end → the screenshot at its end too', near(at.std, at.stdMax) && near(at.src, at.srcMax), JSON.stringify(at));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
  await dropPerson(admin, rev);
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
