#!/usr/bin/env node
/*
 * The std-layer in the review (10 Dec 2026, std-layer.js; Stage only), in the browser: against
 * the Stage backend the migrated side offers Migrated / 1:1 / Standardised; 1:1 shows the /rs page
 * drawn by its own renderer (rs-code), Standardised the standardised copy with its breadcrumbs:
 * listed in the right panel, pinned on the page, a click highlights the element; the choice is
 * kept in the address. Against the Production backend none of it shows. A test reviewer, removed
 * after; nothing saved.
 * usage: node tools/review/backend/test/std-layer-tool.test.mjs <dev server serving /content/rs
 *   and /content/us/en/drafts/std, e.g. http://localhost:3228> [page]
 */
import { createRequire } from 'module';
import { actionUrl, TEST } from '../target.mjs';
import { testPerson } from './test-person.mjs';

const S = '/home/node/.excat-marketplaces/excat-marketplace/excat/skills/excat-content-import/scripts';
const { chromium } = createRequire(`${S}/package.json`)('playwright');
const admin = async (p) => (await (await fetch(actionUrl(TEST.ns), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ space: 'main', ...p }) })).json()).body;
const [base = 'http://localhost:3228', PAGE = '/us/en/acute-care/products/isolibrium'] = process.argv.slice(2);
let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${String(detail).slice(0, 400)}`}`);
  if (!ok) failed += 1;
};
const rev = await testPerson(admin, { name: 'tool test std layer', role: 'reviewer', paths: ['/'] });
const browser = await chromium.launch();
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 950 } });
  await ctx.route(/altcha|captcha/i, (x) => x.abort());
  const p = await ctx.newPage();
  p.setDefaultTimeout(60000);
  p.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  const url = (extra = '') => `${base}/tools/review/index.html?page=${encodeURIComponent(PAGE)}&mode=side&vp=1440${extra}#session=${encodeURIComponent(rev.token)}`;
  await p.goto(url());
  await p.waitForSelector('.rv-layers [data-layer]', { timeout: 60000 });
  const buttons = await p.evaluate(() => [...document.querySelectorAll('.rv-layers [data-layer]')].map((b) => `${b.textContent}${b.getAttribute('aria-pressed') === 'true' ? '*' : ''}`));
  check('against Stage: Migrated / 1:1 / Standardised, Migrated chosen', JSON.stringify(buttons) === JSON.stringify(['Migrated*', '1:1', 'Standardised']), JSON.stringify(buttons));
  const frameOf = () => p.frames().find((f) => f.parentFrame() && /\/(content\/)?(rs|us)\//.test(new URL(f.url()).pathname) && f.name() === '' && f.url().includes(PAGE.split('/').pop()));
  // 1:1
  await p.click('.rv-layers [data-layer="rs"]');
  await p.waitForFunction(() => /\/rs\//.test(document.querySelector('.rv-std iframe').src), null, { timeout: 20000 });
  await p.waitForTimeout(6000);
  const rs = await p.evaluate(() => {
    const f = document.querySelector('.rv-std iframe');
    return { src: new URL(f.src).pathname, base: f.contentWindow.hlx?.codeBasePath, tag: document.querySelector('.rv-std .rv-tag').textContent, box: document.querySelector('.rv-stdbox')?.hidden };
  });
  check('1:1: the /rs page, drawn by its own renderer (rs-code), labelled 1:1, no breadcrumbs box', /\/rs\/us\/en\//.test(rs.src) && rs.base === '/rs-code' && rs.tag === '1:1' && rs.box === true, JSON.stringify(rs));
  // Standardised
  await p.click('.rv-layers [data-layer="std"]');
  await p.waitForFunction(() => /\/us\/en\/drafts\/std\//.test(document.querySelector('.rv-std iframe').src), null, { timeout: 20000 });
  await p.waitForFunction(() => document.querySelectorAll('.rv-std-list .rv-std-item').length > 0, null, { timeout: 30000 }).catch(() => null);
  const std = await p.evaluate(() => {
    const f = document.querySelector('.rv-std iframe');
    return {
      src: new URL(f.src).pathname,
      tag: document.querySelector('.rv-std .rv-tag').textContent,
      box: !document.querySelector('.rv-stdbox').hidden,
      items: document.querySelectorAll('.rv-std-list .rv-std-item').length,
      pins: f.contentDocument.querySelectorAll('.std-crumb-pin span').length,
      first: document.querySelector('.rv-std-list .rv-std-item')?.textContent.slice(0, 120),
    };
  });
  check(`Standardised: the copy, labelled, its breadcrumbs listed (${std.items}) and pinned on the page (${std.pins})`, /\/us\/en\/drafts\/std\/us\/en\//.test(std.src) && std.tag === 'Standardised' && std.box && std.items > 0 && std.pins > 0, JSON.stringify(std));
  console.log(`  first: ${std.first}`);
  // a click: the element highlighted
  const n = await p.evaluate(() => {
    const f = document.querySelector('.rv-std iframe').contentDocument;
    return Number(f.querySelector('.std-crumb-pin span').dataset.n);
  });
  await p.click(`.rv-std-list .rv-std-item:nth-child(${n})`);
  await p.waitForTimeout(800);
  const hl = await p.evaluate(() => ({
    sel: document.querySelectorAll('.rv-std-item.rv-std-sel').length,
    hl: document.querySelector('.rv-std iframe').contentDocument.querySelectorAll('.std-crumb-hl').length,
  }));
  check('a click on a breadcrumb: selected, its element highlighted on the page', hl.sel === 1 && hl.hl === 1, JSON.stringify(hl));
  // every breadcrumb has its place (11 Dec 2026: half of them found nothing, a click did nothing):
  // its element, block, section or the gap before it, highlighted on a click; or the whole page
  const all = await p.evaluate(async () => {
    const items = [...document.querySelectorAll('.rv-std-list .rv-std-item')];
    const doc = document.querySelector('.rv-std iframe').contentDocument;
    const dead = [];
    for (const li of items) {
      li.click();
      await new Promise((r) => { setTimeout(r, 50); });
      const page = /the whole page/.test(li.textContent);
      if (/not found on the page/.test(li.textContent) || (!page && !doc.querySelector('.std-crumb-hl'))) dead.push(li.textContent.slice(0, 90));
    }
    return { n: items.length, dead };
  });
  check(`every breadcrumb has its place on the page, a click shows it (${all.n})`, all.dead.length === 0, all.dead.join(' | '));
  // the pins (12 Dec 2026: pins on one element hid each other, overflowed the frame, or stayed
  // where the element was before the page moved): one per element, none on another, each inside
  // the page's width and at its element's top-right corner, also after scrolling the page through
  const pinCheck = async () => p.evaluate(() => {
    const f = document.querySelector('.rv-std iframe');
    const d = f.contentDocument;
    const width = d.documentElement.clientWidth;
    const pins = [...d.querySelectorAll('.std-crumb-pin')].filter((x) => !x.hidden).map((x) => x.getBoundingClientRect());
    const overlaps = pins.filter((a, i) => pins.some((b, j) => j > i && a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2)).length;
    const outside = pins.filter((r) => r.left < -1 || r.right > width + 1).length;
    return { pins: pins.length, overlaps, outside };
  });
  await p.evaluate(async () => {
    const w = document.querySelector('.rv-std iframe').contentWindow;
    for (let y = 0; y < w.document.body.scrollHeight; y += 600) { w.scrollTo(0, y); await new Promise((r) => { setTimeout(r, 60); }); }
    w.scrollTo(0, 0);
  });
  await p.waitForTimeout(1500);
  const pc = await pinCheck();
  check(`the pins: one per element (${pc.pins}), none over another, all inside the page`, pc.pins > 0 && pc.overlaps === 0 && pc.outside === 0, JSON.stringify(pc));
  const near = await p.evaluate(() => {
    const d = document.querySelector('.rv-std iframe').contentDocument;
    const far = [];
    d.querySelectorAll('.std-crumb-pin').forEach((pin) => {
      if (pin.hidden) return;
      const n = Number(pin.querySelector('span').dataset.n);
      const li = document.querySelectorAll('.rv-std-list .rv-std-item')[n - 1];
      li.click();
      const t = d.querySelector('.std-crumb-hl');
      if (!t) return;
      const a = pin.getBoundingClientRect();
      const b = t.getBoundingClientRect();
      // (on the element's top edge, inside its width: its top-right corner, or left of a pin
      // already there)
      if (Math.abs(a.top - b.top) > 40 || a.right > b.right + 4 || a.left < b.left - 4) far.push(`${n}: pin ${Math.round(a.right)},${Math.round(a.top)} / element ${Math.round(b.right)},${Math.round(b.top)}`);
    });
    return far;
  });
  check('… each on its element\'s top edge (the corner, or beside a pin there)', near.length === 0, near.join(' | '));
  // kept in the address
  const addr = new URL(p.url());
  check('the choice in the address (layer=std)', addr.searchParams.get('layer') === 'std', p.url());
  await p.reload();
  await p.waitForSelector('.rv-layers [data-layer="std"][aria-pressed="true"]', { timeout: 60000 }).then(() => check('… and after a reload', true)).catch((e) => check('… and after a reload', false, e.message));
  // Production: none of it. (No Production session here: the review page goes to the sign-in;
  // the switch is checked on the tool's own origin, the Production backend chosen as the tool
  // keeps it, in the browser's storage)
  const prod = await ctx.newPage();
  await prod.goto(`${base}/tools/review/std-layer.js`);
  const gate = await prod.evaluate(async () => {
    window.localStorage.setItem('review-backend', 'production');
    const { REVIEW } = await import('/tools/review/config.js');
    const { ON } = await import('/tools/review/std-layer.js');
    window.localStorage.removeItem('review-backend');
    return { backend: REVIEW.backendEnv, on: ON };
  });
  check('against Production: the layers are off', gate.backend === 'production' && gate.on === false, JSON.stringify(gate));
  await prod.close();
  check('no page errors', errors.length === 0, errors.join(' | '));
} finally {
  await browser.close();
  await admin({ op: 'person-forget', email: rev.email });
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
