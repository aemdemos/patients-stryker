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
await page.setContent('<body class="corp"></body>');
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
    const styles = [];
    for (let el = node.parentElement; el && el !== document.body; el = el.parentElement) {
      if (el.getAttribute('style')) styles.push(el.getAttribute('style'));
    }
    runs.push([node.nodeValue, [...classes].sort(), styles]);
  }
  return runs;
}, html);
const classesOf = (runs, text) => runs.find(([t]) => t === text)?.[1];
const stylesOf = (runs, text) => runs.find(([t]) => t === text)?.[2];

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
// the other collisions of joined words: padding and margin steps ("pl" + "xl", "m" + "xl" are
// different options when joined), and genuine compound options that stay one
runs = await decorated('<p>:start-pl::start-serif-xl:<strong>Bold</strong> tail:end::end:</p>');
assert.deepStrictEqual(classesOf(runs, 'Bold'), ['ts-pl', 'ts-xl']);
assert.deepStrictEqual(stylesOf(runs, 'Bold'), []);
runs = await decorated('<p>:start-m::start-serif-xl:<strong>Bold</strong> tail:end::end:</p>');
assert.deepStrictEqual(classesOf(runs, 'Bold'), ['ts-m', 'ts-xl']);
assert.deepStrictEqual(stylesOf(runs, 'Bold'), []);
runs = await decorated('<p>:start-serif-pl-xl:<strong>Bold</strong> tail:end:</p>');
assert.deepStrictEqual(classesOf(runs, 'Bold'), []);
assert.deepStrictEqual(stylesOf(runs, 'Bold'), ['padding-left: var(--space-section);']);
runs = await decorated('<p>:start-serif-box-dark-gold-xl:<strong>Bold</strong> tail:end:</p>');
assert.deepStrictEqual(classesOf(runs, 'Bold'), ['box-dark-gold', 'ts-xl']);
// within one marker the removed serif can join its neighbours into another option: the words
// reopen in an order that reads as the same options (a single marker is checked too) ...
runs = await decorated('<p>:start-light-serif-gray:<strong>Bold</strong> tail:end:</p>');
assert.deepStrictEqual(classesOf(runs, 'Bold'), ['color-grey', 'ts-light']);
runs = await decorated('<p>:start-pl-serif-xl:<strong>Bold</strong> tail:end:</p>');
assert.deepStrictEqual(classesOf(runs, 'Bold'), ['ts-pl', 'ts-xl']);
assert.deepStrictEqual(stylesOf(runs, 'Bold'), []);
// ... and the digit word goes last
assert.ok((await run('<p>:start-serif-hl45-gold:<strong>Bold</strong> tail:end:</p>')).includes(':start-gold-hl45:<strong>'));
// more open markers than the join tries: no unbounded work, options still kept
const deep = Array.from({ length: 12 }, (_, i) => `:start-${i ? 'xl' : 'serif'}-gold:`).join('');
assert.ok((await run(`<p>${deep}<strong>Bold</strong> tail${':end:'.repeat(12)}</p>`)).includes('<strong>'));
// every pair of option words, in two markers (serif in either) and in one marker (serif first or
// between): the markers reopened around the bold run read, with the runtime grammar, as exactly
// the original options without the font, with digit words last; when none does the bold run stays
const result = await page.evaluate(() => {
  const {
    parseMarker, COLOURS, FONTS, SIZES, DECORATIONS, SPACING, STEPS,
  } = window.Markers;
  const spacing = Object.keys(SPACING).flatMap((w) => Object.keys(STEPS).map((s) => `${w}-${s}`));
  const tokens = [...COLOURS, 'gray', ...FONTS.filter((f) => f !== 'serif'), ...SIZES,
    'xxxl', 'xxxxl', 'hl15', 'hl2', 'hl3', 'hl45', ...DECORATIONS, ...spacing,
    ...Object.keys(SPACING), ...Object.keys(STEPS)];
  const options = (name) => {
    const { classes, spacing: sp } = parseMarker(name);
    return [...classes, ...sp.map((x) => x.join(':'))].sort();
  };
  const counts = {
    joined: 0, separate: 0, untouched: 0, total: 0,
  };
  const failures = [];
  const forms = [
    (a, b) => [`:start-serif-${a}:`, `:start-${b}:`],
    (a, b) => [`:start-${a}:`, `:start-serif-${b}:`],
    (a, b) => [`:start-serif-${a}-${b}:`],
    (a, b) => [`:start-${a}-serif-${b}:`],
  ];
  forms.forEach((form) => tokens.forEach((a) => tokens.forEach((b) => {
    const open = form(a, b);
    const input = `<p>${open.join('')}x <strong>y</strong> z${':end:'.repeat(open.length)}</p>`;
    document.body.innerHTML = input;
    window.Normalize.boldOutOfSerif(document.body, document);
    const html = document.body.innerHTML;
    counts.total += 1;
    if (html === input) {
      counts.untouched += 1;
      return;
    }
    const run = html.match(/((?::start-[a-z0-9-]+:)*)<strong>/)[1];
    const names = [...run.matchAll(/:start-([a-z0-9-]+):/g)].map((m) => m[1]);
    if (names.length === 1) counts.joined += 1; else counts.separate += 1;
    const want = open.flatMap((m) => options(m.slice(7, -1)).filter((o) => o !== 'ts-serif')).sort();
    const got = names.flatMap(options).sort();
    const digitsLast = names.every((n) => {
      const words = n.split('-');
      return words.findLastIndex((w) => !/\d/.test(w)) < words.findIndex((w) => /\d/.test(w))
        || !words.some((w) => /\d/.test(w));
    });
    if (JSON.stringify(got) !== JSON.stringify(want) || !digitsLast) failures.push([open.join(''), html]);
  })));
  return { counts, failures };
});
console.log('marker pairs:', JSON.stringify(result.counts));
assert.deepStrictEqual(result.failures, [], `marker joins changed options: ${JSON.stringify(result.failures.slice(0, 3))}`);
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
