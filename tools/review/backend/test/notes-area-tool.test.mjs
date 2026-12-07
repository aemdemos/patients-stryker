#!/usr/bin/env node
/*
 * QA notes as areas (30 Nov 2026), in the browser on the review's dev server (Stage): in note mode
 * a drag on the migrated page, one across both sides, one on the source screenshot, and a click
 * (a small area around the spot); each note's picture of its area made (not blank; across both
 * sides: both halves drawn), sent with its first message, its area (box, span) saved, its outline
 * drawn on the side where the drag began. A test person (test-person.mjs), removed after.
 * usage: node tools/review/backend/test/notes-area-tool.test.mjs <dev server with stryker.com's
 *   pages, e.g. http://localhost:3223> [page with a source screenshot]
 */
import { createRequire } from 'module';
import { actionUrl, TEST } from '../target.mjs';
import { testPerson } from './test-person.mjs';

const S = '/home/node/.excat-marketplaces/excat-marketplace/excat/skills/excat-content-import/scripts';
const { chromium } = createRequire(`${S}/package.json`)('playwright');
const admin = async (p) => (await (await fetch(actionUrl(TEST.ns), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ space: 'main', ...p }) })).json()).body;
const [base = 'http://localhost:3223', PAGE = '/us/en/about/corporate-responsibility/cr-hub'] = process.argv.slice(2);
let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${String(detail).slice(0, 400)}`}`);
  if (!ok) failed += 1;
};
const rev = await testPerson(admin, { name: 'tool test note areas', role: 'reviewer', paths: ['/'] });
const s = rev.token;
const browser = await chromium.launch();
const errors = [];
const consoleErr = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 950 } });
  await ctx.route(/altcha|captcha/i, (x) => x.abort());
  const p = await ctx.newPage();
  p.setDefaultTimeout(30000);
  p.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  p.on('console', (m) => { if (m.type() === 'error') consoleErr.push(m.text().slice(0, 200)); });
  await p.goto(`${base}/tools/review/index.html?page=${encodeURIComponent(PAGE)}&mode=side&vp=1440#session=${encodeURIComponent(s)}`);
  await p.waitForSelector('.rv-src-page img', { timeout: 60000 });
  await p.waitForTimeout(3000);
  await p.click('[data-action="note"]');
  await p.waitForFunction(() => !document.querySelector('.rv-src-check-busy'), null, { timeout: 240000 });
  const rect = async (sel) => p.locator(sel).boundingBox();
  const std = await rect('.rv-std');
  const src = await rect('.rv-src');
  const drag = async (x0, y0, x1, y1) => {
    await p.mouse.move(x0, y0);
    await p.mouse.down();
    await p.mouse.move(x1, y1, { steps: 8 });
    await p.mouse.up();
  };
  // (the picture in the editor, then the note added)
  const addNote = async (label, text) => {
    await p.waitForSelector('.rv-note-editor .rv-note-pic', { timeout: 10000 });
    await p.waitForSelector('.rv-note-editor .rv-note-pic img', { timeout: 60000 }).catch(() => null);
    const pic = await p.evaluate(async () => {
      const img = document.querySelector('.rv-note-editor .rv-note-pic img');
      const note = document.querySelector('.rv-note-editor .rv-note-pic .rv-meta')?.textContent || '';
      if (!img) return { img: false, note };
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      // (how varied each half is: a blank part is one colour)
      const varied = (x0, x1) => {
        const d = g.getImageData(x0, 0, Math.max(1, x1 - x0), c.height).data;
        const seen = new Set();
        for (let i = 0; i < d.length; i += 4 * 37) seen.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4}`);
        return seen.size;
      };
      return {
        img: true, w: c.width, h: c.height, left: varied(0, Math.floor(c.width / 2)), right: varied(Math.floor(c.width / 2), c.width), note,
      };
    });
    await p.fill('.rv-note-editor textarea', text);
    await p.click('.rv-note-editor .rv-primary');
    await p.waitForFunction(() => !document.querySelector('.rv-note-editor')?.childElementCount, null, { timeout: 60000 });
    await p.waitForTimeout(2500);
    console.log(`  ${label}: picture ${JSON.stringify(pic)}`);
    return pic;
  };
  // 1. a drag on the migrated page
  await drag(std.x + 120, std.y + 120, std.x + 420, std.y + 300);
  const a = await addNote('migrated page', 'tool test areas: the hero on the migrated page');
  check('a drag on the migrated page: a picture of the area (not blank)', a.img && a.w > 200 && a.left > 3, JSON.stringify(a));
  const after = await p.evaluate(() => ({
    pressed: document.querySelector('[data-action="note"]').getAttribute('aria-pressed'),
    layer: !document.querySelector('.rv-area-layer')?.hidden,
  }));
  check('saved: note mode ends (+ Add QA note not pressed, no drawing layer)', after.pressed === 'false' && !after.layer, JSON.stringify(after));
  // (Cancel on a new note: no note, and note mode ends too)
  await p.click('[data-action="note"]');
  await p.waitForTimeout(600);
  const listed = await p.evaluate(() => document.querySelectorAll('.rv-note').length);
  await drag(std.x + 140, std.y + 640, std.x + 360, std.y + 760);
  await p.waitForSelector('.rv-note-editor:not([hidden]) textarea', { timeout: 10000 });
  await p.click('.rv-note-editor .rv-primary + .rv-btn-light');
  await p.waitForTimeout(800);
  const cancelled = await p.evaluate(() => ({
    pressed: document.querySelector('[data-action="note"]').getAttribute('aria-pressed'),
    layer: !document.querySelector('.rv-area-layer')?.hidden,
    editor: !document.querySelector('.rv-note-editor')?.hidden,
    notes: document.querySelectorAll('.rv-note').length,
  }));
  check('Cancel on a new note: no note, the editor closed, note mode ends', cancelled.pressed === 'false' && !cancelled.layer && !cancelled.editor && cancelled.notes === listed, JSON.stringify({ ...cancelled, listed }));
  // 2. across both sides
  if (await p.getAttribute('[data-action="note"]', 'aria-pressed') !== 'true') await p.click('[data-action="note"]');
  await p.waitForTimeout(600);
  // (from the middle of the migrated page: its right edge can be blank, e.g. cr-hub since 4 Dec)
  await drag(std.x + std.width / 2, std.y + 380, src.x + 200, std.y + 560);
  const b = await addNote('both sides', 'tool test areas: across both sides');
  check('a drag across both sides: one picture with both (each half drawn)', b.img && b.left > 3 && b.right > 3, JSON.stringify(b));
  // 3. on the screenshot
  if (await p.getAttribute('[data-action="note"]', 'aria-pressed') !== 'true') await p.click('[data-action="note"]');
  await p.waitForTimeout(600);
  await drag(src.x + 100, src.y + 150, src.x + 380, src.y + 320);
  const c = await addNote('screenshot', 'tool test areas: on the screenshot');
  check('a drag on the screenshot: a picture cut from it (not blank)', c.img && c.left > 3, JSON.stringify(c));
  // 4. a click: a small area
  if (await p.getAttribute('[data-action="note"]', 'aria-pressed') !== 'true') await p.click('[data-action="note"]');
  await p.waitForTimeout(600);
  await p.mouse.click(std.x + 300, std.y + 650);
  const d = await addNote('click', 'tool test areas: a click');
  check('a click: a small area around the spot, with its picture', d.img && d.w >= 200 && d.w <= 260, JSON.stringify(d));
  // the outlines and the messages
  const marks = await p.evaluate(() => {
    const docStd = document.querySelector('.rv-std iframe').contentDocument;
    return {
      std: docStd.querySelectorAll('#rv-pins .rv-area').length,
      src: document.querySelectorAll('.rv-src-pins .rv-area').length,
      // (the spanning note's part on the screenshot: its number, its size in the screenshot's px)
      part: [...document.querySelectorAll('.rv-src-pins .rv-area.rv-part')].map((a) => ({ n: a.textContent, w: a.offsetWidth, h: a.offsetHeight })),
      spanN: [...document.querySelectorAll('.rv-note')].find((li) => /across both sides/.test(li.textContent))?.querySelector('.rv-note-n')?.textContent,
      list: [...document.querySelectorAll('.rv-note .rv-note-text')].map((x) => x.textContent).filter((t) => /tool test areas/.test(t)).length,
      // (the list's note numbers, top to bottom)
      order: [...document.querySelectorAll('.rv-notes > .rv-note')].map((li) => Number(li.querySelector('.rv-note-n')?.textContent)),
    };
  });
  check('outlines: 3 on the migrated page (with the spanning one), 2 on the screenshot (its own and the spanning one\'s part); 4 notes listed', marks.std === 3 && marks.src === 2 && marks.list === 4, JSON.stringify(marks));
  check('the list: the newest note on top (numbers going down)', marks.order.length >= 4 && marks.order.every((n, i) => !i || n < marks.order[i - 1]), JSON.stringify(marks.order));
  // the first messages carry the pictures (saved)
  const rows = (await admin({ op: 'export' })).rows.filter((r) => r.page === PAGE && /^reply:note:/.test(r.kind) && /tool test areas/.test(r.value));
  const withPics = rows.filter((r) => (JSON.parse(r.value).images || []).length === 1);
  check(`saved: 4 first messages, each with its picture (${withPics.length})`, rows.length === 4 && withPics.length === 4, JSON.stringify(rows.map((r) => r.value.slice(0, 120))));
  const notesSaved = (await admin({ op: 'export' })).rows.filter((r) => r.page === PAGE && r.kind === 'note' && JSON.parse(r.value).box);
  check('saved: the notes with their areas (box), one spanning', notesSaved.length === 4 && notesSaved.filter((r) => JSON.parse(r.value).span).length === 1, JSON.stringify(notesSaved.map((r) => r.value.slice(0, 160))));
  const spanning = notesSaved.map((r) => JSON.parse(r.value)).find((v) => v.span);
  check('saved: the spanning note\'s part on the screenshot (its box and screenshot)', spanning?.part?.side === 'src' && spanning.part.box?.w > 50 && !!spanning.part.shot, JSON.stringify(spanning?.part));
  check('drawn: that part on the screenshot, with the note\'s number', marks.part.length === 1 && marks.part[0].n === marks.spanN && marks.part[0].w > 50, JSON.stringify({ part: marks.part, spanN: marks.spanN }));
  // (after a reload: both parts drawn again from what was saved)
  await p.reload();
  await p.waitForFunction(() => document.querySelectorAll('.rv-note').length >= 4 && document.querySelector('.rv-src-page img'), null, { timeout: 90000 });
  await p.waitForTimeout(2500);
  const again = await p.evaluate(() => ({
    std: document.querySelector('.rv-std iframe').contentDocument.querySelectorAll('#rv-pins .rv-area').length,
    src: document.querySelectorAll('.rv-src-pins .rv-area').length,
  }));
  check('after a reload: the same outlines on both sides', again.std === 3 && again.src === 2, JSON.stringify(again));
  // 5. the other way: from the screenshot into the migrated page (its part tied to the page's text)
  if (await p.getAttribute('[data-action="note"]', 'aria-pressed') !== 'true') await p.click('[data-action="note"]');
  await p.waitForTimeout(600);
  await drag(src.x + 180, std.y + 420, std.x + std.width - 220, std.y + 600);
  await addNote('from the screenshot', 'tool test areas: from the screenshot across');
  const back = await p.evaluate(() => ({
    std: document.querySelector('.rv-std iframe').contentDocument.querySelectorAll('#rv-pins .rv-area').length,
    stdPart: [...document.querySelector('.rv-std iframe').contentDocument.querySelectorAll('#rv-pins .rv-area.rv-part')].map((x) => x.offsetWidth),
    src: document.querySelectorAll('.rv-src-pins .rv-area').length,
  }));
  check('from the screenshot across: its part outlined on the migrated page too', back.std === 4 && back.stdPart.length === 1 && back.stdPart[0] > 50 && back.src === 3, JSON.stringify(back));
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  check('no page errors', !errors.length, errors.join(' | '));
  if (consoleErr.length) console.log('  console errors:', consoleErr.slice(0, 4).join(' | '));
  await ctx.close();
} finally {
  await browser.close();
  const purged = await admin({ op: 'purge-invite', id: rev.id });
  await admin({ op: 'person-forget', email: rev.email });
  check('clean-up: the notes, their messages and pictures removed', purged.deleted >= 10 && purged.images >= 5, JSON.stringify(purged));
}
console.log(failed ? `${failed} failures` : 'all passed');
process.exit(failed ? 1 : 0);
