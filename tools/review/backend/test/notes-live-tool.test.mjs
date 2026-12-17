#!/usr/bin/env node
/*
 * QA notes on what is on screen (16 Dec 2026, the customer's feedback), in the browser on the
 * review's dev server (Stage):
 * 1. a note over an open modal on the migrated page (the ProCare tile's dialog): its picture
 *    shows the modal and its shade (the page behind it only, before);
 * 2. the notes' outlines: hidden while a note is being added, shown again after; the toggle next
 *    to + Add QA note hides and shows them; a second click on the selected note (in the list or
 *    on its number) takes the selection off;
 * 3. a note on Render: note mode stays on Render, the picture is drawn from its copy, the outline
 *    shows over Render, the note is the screenshot's (view: live);
 * 4. with the review extension (0.5.0): a note on Live, note mode stays on Live, its picture from
 *    the extension's capture of the window, the outline over Live (view: real).
 * A test person, their notes removed after.
 * usage: node tools/review/backend/test/notes-live-tool.test.mjs <dev server whose pages come
 *   from the preview, e.g. http://localhost:3232> [page with a modal and a source screenshot]
 */
import { createRequire } from 'module';
import { mkdtempSync, cpSync } from 'fs';
import { fileURLToPath } from 'url';
import { actionUrl, TEST } from '../target.mjs';
import { testPerson, dropPerson } from './test-person.mjs';

const S = '/home/node/.excat-marketplaces/excat-marketplace/excat/skills/excat-content-import/scripts';
const { chromium } = createRequire(`${S}/package.json`)('playwright');
const admin = async (p) => (await (await fetch(actionUrl(TEST.ns), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ space: 'main', ...p }) })).json()).body;
const [base = 'http://localhost:3232', PAGE = '/us/en/drafts/standardisation/operon-d860'] = process.argv.slice(2);
const NAME = 'tool test notes live';
let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${String(detail).slice(0, 400)}`}`);
  if (!ok) failed += 1;
};
const rev = await testPerson(admin, { name: NAME, role: 'reviewer', paths: ['/'] });
const url = (cmp) => `${base}/tools/review/index.html?page=${encodeURIComponent(PAGE)}&mode=side&vp=1440&cmp=${cmp}#session=${encodeURIComponent(rev.token)}`;
const savedNotes = async () => (await admin({ op: 'export' })).rows
  .filter((r) => r.page === PAGE && r.kind === 'note' && r.reviewer === NAME)
  .map((r) => (typeof r.value === 'string' ? JSON.parse(r.value) : r.value));

// (the steps every part uses)
const drag = async (p, x0, y0, x1, y1) => {
  await p.mouse.move(x0, y0);
  await p.mouse.down();
  await p.mouse.move(x1, y1, { steps: 8 });
  await p.mouse.up();
};
// (the new note's picture: its size, how varied it is, how bright on average)
const picture = async (p) => {
  await p.waitForSelector('.rv-note-editor .rv-note-pic img', { timeout: 60000 }).catch(() => null);
  return p.evaluate(async () => {
    const img = document.querySelector('.rv-note-editor .rv-note-pic img');
    const said = document.querySelector('.rv-note-editor .rv-note-pic .rv-meta')?.textContent || '';
    if (!img) return { img: false, said };
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    const seen = new Set();
    let sum = 0;
    let n = 0;
    for (let i = 0; i < d.length; i += 4 * 29) {
      seen.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4}`);
      sum += (d[i] + d[i + 1] + d[i + 2]) / 3;
      n += 1;
    }
    return {
      img: true, w: c.width, h: c.height, colours: seen.size, bright: Math.round(sum / n), said,
    };
  });
};
const cancel = (p) => p.click('.rv-note-editor button:has-text("Cancel")');
const send = async (p, text) => {
  await p.fill('.rv-note-editor textarea', text);
  await p.click('.rv-note-editor .rv-primary');
  await p.waitForFunction(() => !document.querySelector('.rv-note-editor')?.childElementCount, null, { timeout: 60000 });
  await p.waitForTimeout(2500);
};

const browser = await chromium.launch();
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 950 } });
  await ctx.route(/altcha|captcha/i, (x) => x.abort());
  const p = await ctx.newPage();
  p.setDefaultTimeout(30000);
  p.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));

  // 1. a note over the open modal
  await p.goto(url('src'));
  // (the migrated page in its frame, with its ProCare tile)
  const std = () => p.frames().find((f) => f.parentFrame() && new URL(f.url()).pathname.includes(PAGE.split('/').pop()) && !/\/rs\//.test(f.url()));
  await p.waitForFunction(() => document.querySelector('.rv-std iframe')?.contentDocument?.querySelector('.procare-open'), null, { timeout: 90000 });
  await p.waitForTimeout(3000);
  const frame = std();
  await frame.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((r) => { setTimeout(r, 80); }); }
    document.querySelector('.procare-open').scrollIntoView({ block: 'center' });
  });
  await p.waitForTimeout(800);
  const box = await p.locator('.rv-std').boundingBox();
  const area = [box.x + box.width * 0.3, box.y + box.height * 0.25, box.x + box.width * 0.7, box.y + box.height * 0.75];
  const noteOver = async () => {
    await p.click('[data-action="note"]');
    await p.waitForFunction(() => !document.querySelector('.rv-src-check-busy'), null, { timeout: 240000 });
    await drag(p, ...area);
    const pic = await picture(p);
    await cancel(p);
    if (await p.getAttribute('[data-action="note"]', 'aria-pressed') === 'true') await p.click('[data-action="note"]');
    return pic;
  };
  await frame.evaluate(() => document.querySelector('.procare-open').click());
  await p.waitForTimeout(1500);
  const open = await frame.evaluate(() => !!document.querySelector('dialog.procare-dialog[open]'));
  const withModal = await noteOver();
  await frame.evaluate(() => document.querySelector('dialog.procare-dialog[open]')?.close());
  await p.waitForTimeout(800);
  const without = await noteOver();
  console.log(`  modal open: ${JSON.stringify(withModal)}; closed: ${JSON.stringify(without)}`);
  check('a note over an open modal: its picture shows the modal and its shade (not the page behind)', open && withModal.img && without.img && Math.abs(withModal.bright - without.bright) > 15, JSON.stringify({ open, withModal, without }));

  // 2. the outlines
  await p.click('[data-action="note"]');
  await drag(p, ...area);
  await picture(p);
  await send(p, 'tool test notes live: an outline to hide');
  const shownStd = () => frame.evaluate(() => [...document.querySelectorAll('#rv-pins .rv-area')].filter((e) => getComputedStyle(e).display !== 'none').length);
  check('a note\'s outline on the page', await shownStd() >= 1, await shownStd());
  await p.click('[data-action="note"]');
  await p.waitForTimeout(400);
  const inMode = { outlines: await shownStd(), label: await p.textContent('.rv-notes-toggle') };
  check('note mode: the other notes\' outlines hidden; the toggle says Show outlines', inMode.outlines === 0 && /Show outlines/.test(inMode.label), JSON.stringify(inMode));
  await p.keyboard.press('Escape');
  await p.waitForTimeout(400);
  check('… back after note mode', await shownStd() >= 1, await shownStd());
  await p.click('.rv-notes-toggle');
  await p.waitForTimeout(300);
  const off = await shownStd();
  await p.click('.rv-notes-toggle');
  await p.waitForTimeout(300);
  check('the toggle hides them, and shows them again', off === 0 && await shownStd() >= 1, `${off} / ${await shownStd()}`);
  // (15 Dec 2026: a click on the selected note, in the list or on its number, takes the selection
  // off; with the outlines hidden, only the selected note's shows)
  const selectedNow = async () => ({
    list: await p.evaluate(() => document.querySelectorAll('.rv-note.rv-on').length),
    page: await frame.evaluate(() => document.querySelectorAll('#rv-pins .rv-area.rv-sel').length),
  });
  const listButton = p.locator('.rv-note', { hasText: 'an outline to hide' }).locator('.rv-note-main');
  await listButton.click();
  await p.waitForTimeout(500);
  const on1 = await selectedNow();
  await listButton.click();
  await p.waitForTimeout(500);
  const off1 = await selectedNow();
  check('a click on a note in the list selects it; a second click takes the selection off', on1.list === 1 && on1.page === 1 && off1.list === 0 && off1.page === 0, JSON.stringify({ on1, off1 }));
  await p.click('.rv-notes-toggle');
  await p.waitForTimeout(300);
  await listButton.click();
  await p.waitForTimeout(500);
  const hiddenSel = await shownStd();
  // (its number on the page: the pin at the outline's corner; the frame may be drawn scaled)
  const pin = await frame.evaluate(() => !!document.querySelector('#rv-pins .rv-area.rv-sel > .rv-pin'));
  if (pin) await frame.click('#rv-pins .rv-area.rv-sel > .rv-pin');
  await p.waitForTimeout(500);
  const off2 = { ...(await selectedNow()), shown: await shownStd() };
  check('… outlines hidden: the selected note\'s shows; a click on its number takes the selection off, and it is hidden too', hiddenSel === 1 && !!pin && off2.list === 0 && off2.page === 0 && off2.shown === 0, JSON.stringify({ hiddenSel, pin, off2 }));
  await p.click('.rv-notes-toggle');
  await p.waitForTimeout(300);

  // 3. a note on Render
  await p.click('[data-cmp="live"]');
  await p.waitForFunction(() => document.querySelector('.rv-live iframe')?.src.startsWith('blob:') && document.querySelector('.rv-live .rv-live-msg')?.hidden, null, { timeout: 90000 });
  await p.waitForTimeout(2500);
  await p.click('[data-action="note"]');
  await p.waitForTimeout(500);
  const stays = await p.getAttribute('[data-cmp="live"]', 'aria-pressed');
  check('note mode on Render: stays on Render', stays === 'true', stays);
  const live = await p.locator('.rv-live').boundingBox();
  await drag(p, live.x + live.width * 0.2, live.y + live.height * 0.3, live.x + live.width * 0.6, live.y + live.height * 0.6);
  const onRender = await picture(p);
  console.log(`  on Render: ${JSON.stringify(onRender)}`);
  check('… its picture drawn from Render\'s copy', onRender.img && onRender.colours > 8, JSON.stringify(onRender));
  await send(p, 'tool test notes live: on Render');
  const overRender = await p.evaluate(() => document.querySelectorAll('.rv-live .rv-src-over .rv-area').length);
  check('… its outline over Render', overRender >= 1, overRender);
  const renderNote = (await savedNotes()).find((n) => n.view === 'live');
  check('… saved as a source note, made on Render', renderNote?.side === 'src' && !!renderNote.box, JSON.stringify(renderNote));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
}

// 4. with the extension: a note on Live
const EXT = mkdtempSync('/tmp/run-outputs/ext-copy-');
cpSync(fileURLToPath(new URL('../../extension', import.meta.url)), EXT, { recursive: true });
const ctx = await chromium.launchPersistentContext(mkdtempSync('/tmp/run-outputs/ext-profile-'), {
  headless: true,
  channel: 'chromium',
  args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
  viewport: { width: 1600, height: 950 },
});
try {
  await ctx.route(/altcha|captcha/i, (x) => x.abort());
  const p = await ctx.newPage();
  p.setDefaultTimeout(30000);
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await p.goto(url('real'));
  await p.waitForFunction(() => /^Live stryker\.com/.test(document.querySelector('.rv-real .rv-tag')?.textContent || '') && !/loading/.test(document.querySelector('.rv-real .rv-tag').textContent), null, { timeout: 90000 });
  await p.waitForTimeout(3000);
  const capture = await p.evaluate(() => document.documentElement.dataset.reviewCapture);
  check('the extension 0.5.0: it can capture the window', capture === '1', capture);
  const real = await p.locator('.rv-real').boundingBox();
  // (the real page scrolled a little, and the pointer moved over it: its messages say where the
  // pointer is, which is not where the page is scrolled to, 16 Dec 2026)
  const live = p.frames().find((f) => /www\.stryker\.com/.test(f.url()));
  await live.evaluate(() => window.scrollTo(0, 600));
  await p.waitForTimeout(800);
  for (let y = 0.1; y < 0.9; y += 0.2) await p.mouse.move(real.x + real.width / 2, real.y + real.height * y, { steps: 4 });
  await p.waitForTimeout(500);
  await p.click('[data-action="note"]');
  await p.waitForTimeout(500);
  const stays = await p.getAttribute('[data-cmp="real"]', 'aria-pressed');
  check('note mode on Live: stays on Live', stays === 'true', stays);
  const outlined = await p.evaluate(() => getComputedStyle(document.querySelector('.rv-real')).outlineStyle);
  check('… Live outlined like the migrated page (yellow)', outlined === 'solid', outlined);
  const scale = real.width / 1440;
  const scrolled = await live.evaluate(() => window.scrollY);
  await drag(p, real.x + real.width * 0.2, real.y + real.height * 0.25, real.x + real.width * 0.7, real.y + real.height * 0.55);
  const onLive = await picture(p);
  console.log(`  on Live: ${JSON.stringify(onLive)}`);
  check('… its picture from the capture of the window (the real page)', onLive.img && onLive.colours > 8 && !/could not/.test(onLive.said), JSON.stringify(onLive));
  await send(p, 'tool test notes live: on Live');
  const overLive = await p.evaluate(() => document.querySelectorAll('.rv-real .rv-src-over .rv-area').length);
  check('… its outline over Live', overLive >= 1, overLive);
  const liveNote = (await savedNotes()).find((n) => n.view === 'real');
  check('… saved as a source note, made on Live', liveNote?.side === 'src' && !!liveNote.box, JSON.stringify(liveNote));
  // (its area where it was drawn on the real page: its scroll plus the drag's place)
  const expected = Math.round(scrolled + (real.height * 0.25) / scale);
  check(`… its area where it was drawn on the page (y ${liveNote?.box?.y}, expected about ${expected})`, Math.abs((liveNote?.box?.y ?? -999) - expected) < 12, JSON.stringify(liveNote?.box));
  // (the pointer over Live again: its outline stays where it is)
  const where = () => p.evaluate(() => Math.round(document.querySelector('.rv-real .rv-src-over .rv-area')?.getBoundingClientRect().top ?? -1));
  const before = await where();
  const tops = [];
  for (let y = 0.1; y < 0.9; y += 0.2) {
    await p.mouse.move(real.x + real.width / 2, real.y + real.height * y, { steps: 4 });
    await p.waitForTimeout(150);
    tops.push(await where());
  }
  check('… the pointer moving over Live leaves its outline in place', tops.every((t) => Math.abs(t - before) <= 1), JSON.stringify({ before, tops }));
  check('no page errors (with the extension)', errs.length === 0, errs.join(' | '));
} finally {
  await ctx.close();
  await admin({ op: 'purge-by', by: NAME });
  await dropPerson(admin, rev);
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
