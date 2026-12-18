// Bold inside a serif Text style: node tools/importer/bold-out-of-serif.test.mjs (needs esbuild via
// npx and Playwright's Chromium; CHROME_PATH overrides the browser)
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const file = join(mkdtempSync(join(tmpdir(), 'bold-serif-')), 'normalize.js');
execFileSync('npx', ['--yes', 'esbuild', join(here, 'base/normalize.js'), '--bundle', '--format=iife',
  '--global-name=Normalize', `--outfile=${file}`], { stdio: 'ignore' });
const markers = join(dirname(file), 'span-markers.js');
execFileSync('npx', ['--yes', 'esbuild', join(here, '../../scripts/span-markers.js'), '--bundle', '--format=iife',
  '--global-name=Markers', `--outfile=${markers}`], { stdio: 'ignore' });
const script = readFileSync(file, 'utf8');

let pw;
try { pw = await import('@playwright/test'); } catch { pw = await import('playwright-core'); }
const browser = await pw.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage();
await page.setContent('<body></body>');
await page.addScriptTag({ content: script });
await page.addScriptTag({ content: readFileSync(markers, 'utf8') });
const run = (html) => page.evaluate((h) => {
  document.body.innerHTML = h;
  window.Normalize.boldOutOfSerif(document.body, document);
  return document.body.innerHTML;
}, html);

// nested markers: every open marker closes before the bold run, reopens as one marker of the
// surviving words (no font word), and the original markers come back after it
assert.strictEqual(
  await run('<p>:start-serif::start-xl:Lead <strong>bold</strong> tail:end::end:</p>'),
  '<p>:start-serif::start-xl:Lead :end::end::start-xl:<strong>bold</strong>:end::start-serif::start-xl: tail:end::end:</p>',
);
// the real decoration (body.corp): the text runs with the classes of the marker span around them
const decorated = (html) => page.evaluate((h) => {
  document.body.innerHTML = h;
  window.Normalize.boldOutOfSerif(document.body, document);
  document.body.innerHTML = document.body.innerHTML.replace(/:([a-z0-9-]+):/g, '<span class="icon icon-$1"></span>');
  window.Markers.default(document.body);
  const runs = [];
  const walker = document.createTreeWalker(document.body, 4);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const classes = new Set();
    for (let el = node.parentElement; el && el !== document.body; el = el.parentElement) {
      el.classList.forEach((c) => { if (/^(color|ts)-|^box-/.test(c)) classes.add(c); });
    }
    runs.push([node.nodeValue, [...classes].sort()]);
  }
  return runs;
}, html);
const classesOf = (runs, text) => runs.find(([t]) => t === text)?.[1];

// the size survives on the bold run, no font class is added, and the tail renders as the
// text before the bold run does (stacked markers keep only the inner style in the runtime)
let runs = await decorated('<p>:start-serif::start-hl45:Lead <strong>ACFAS</strong> tail:end::end:</p>');
assert.deepStrictEqual(classesOf(runs, 'ACFAS'), ['ts-hl45']);
assert.deepStrictEqual(classesOf(runs, ' tail'), classesOf(runs, 'Lead '));
runs = await decorated('<p>:start-gold-serif-xl:<strong><em>Bold</em></strong> tail:end:</p>');
assert.deepStrictEqual(classesOf(runs, 'Bold'), ['color-gold', 'ts-xl']);
assert.deepStrictEqual(classesOf(runs, ' tail'), ['color-gold', 'ts-serif', 'ts-xl']);
// a colour and a box look stay two options, not the distinct "box-dark-gold" box
runs = await decorated('<p>:start-box-dark::start-serif-gold:<strong>Bold</strong> tail:end::end:</p>');
assert.deepStrictEqual(classesOf(runs, 'Bold'), ['box-dark', 'color-gold']);
// separate light and gray words stay two options, not the colour "light-gray"; a genuine
// light-gray stays one colour
runs = await decorated('<p>:start-light::start-serif-gray-xl:<strong>Bold</strong> tail:end::end:</p>');
assert.deepStrictEqual(classesOf(runs, 'Bold'), ['color-grey', 'ts-light', 'ts-xl']);
runs = await decorated('<p>:start-serif-light-gray-xl:<strong>Bold</strong> tail:end:</p>');
assert.deepStrictEqual(classesOf(runs, 'Bold'), ['color-light-gray', 'ts-xl']);
// the other collisions of joined words: padding and margin steps ("pl" + "xl" is a different
// option), and genuine compound options that stay one
runs = await decorated('<p>:start-serif-pl::start-xl:<strong>Bold</strong> tail:end::end:</p>');
assert.deepStrictEqual(classesOf(runs, 'Bold'), ['ts-pl', 'ts-xl']);
runs = await decorated('<p>:start-serif-box-dark-gold-xl:<strong>Bold</strong> tail:end:</p>');
assert.deepStrictEqual(classesOf(runs, 'Bold'), ['box-dark-gold', 'ts-xl']);
// every ordered pair of option words: the markers before the bold run read, with the runtime
// grammar, as exactly the options of the two original markers
const bad = await page.evaluate(() => {
  const { parseMarker, COLOURS, SIZES, BOXES, SPACING, STEPS } = window.Markers;
  const spacing = Object.keys(SPACING).flatMap((w) => Object.keys(STEPS).map((s) => `${w}-${s}`));
  const tokens = [...COLOURS, 'gray', ...SIZES, 'rule-gold', ...BOXES, ...spacing, 'hl45'];
  const options = (name) => {
    const { classes, spacing: sp } = parseMarker(name);
    return JSON.stringify([...classes, ...sp.map((x) => x.join(':'))].sort());
  };
  const failures = [];
  tokens.forEach((a) => tokens.forEach((b) => {
    document.body.innerHTML = `<p>:start-serif-${a}::start-${b}:x <strong>y</strong> z:end::end:</p>`;
    window.Normalize.boldOutOfSerif(document.body, document);
    const html = document.body.innerHTML;
    const open = html.match(/((?::start-[a-z0-9-]+:)+)<strong>/);
    const names = open ? [...open[1].matchAll(/:start-([a-z0-9-]+):/g)].map((m) => m[1]) : [];
    const all = JSON.stringify([...JSON.parse(options(a)), ...JSON.parse(options(b))].sort());
    const got = JSON.stringify(names.flatMap((n) => JSON.parse(options(n))).sort());
    if (got !== all) failures.push([a, b, html]);
  }));
  return failures;
});
assert.deepStrictEqual(bad, [], `marker joins changed options: ${JSON.stringify(bad.slice(0, 3))}`);
// bold nested in another inline element
const nested = await run('<p>:start-serif:Water<sub><strong>2</strong></sub> end:end:</p>');
assert.ok(!/:start-serif:(?:(?!:end:)[^])*<strong>/.test(nested), `bold left inside serif: ${nested}`);
// a bold run at the start leaves no empty marker pair
assert.ok(!/:start-[a-z0-9-]+::end:/.test(await run('<p>:start-serif:<strong>Bold</strong> rest:end:</p>')));
// a bold lead-in before a serif run is left to the Futura bold default: no font marker is added
const lead = '<p><strong>The TARGET Registry</strong>:start-serif: is a study:end:</p>';
assert.strictEqual(await run(lead), lead);
// no serif marker: untouched
const plain = '<p>:start-xl:a <strong>b</strong>:end:</p>';
assert.strictEqual(await run(plain), plain);
await browser.close();
console.log('bold-out-of-serif: ok');
