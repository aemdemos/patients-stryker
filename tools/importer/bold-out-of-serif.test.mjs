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
const script = readFileSync(file, 'utf8');

let pw;
try { pw = await import('@playwright/test'); } catch { pw = await import('playwright-core'); }
const browser = await pw.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const page = await browser.newPage();
await page.setContent('<body></body>');
await page.addScriptTag({ content: script });
const run = (html) => page.evaluate((h) => {
  document.body.innerHTML = h;
  window.Normalize.boldOutOfSerif(document.body, document);
  return document.body.innerHTML;
}, html);

// nested markers: every open marker closes before the bold run, reopens without `serif`, and the
// original markers come back after it; the bold run gets an explicit sans face
assert.strictEqual(
  await run('<p>:start-serif::start-xl:Lead <strong>bold</strong> tail:end::end:</p>'),
  '<p>:start-serif::start-xl:Lead :end::end::start-xl::start-sans:<strong>bold</strong>:end::end::start-serif::start-xl: tail:end::end:</p>',
);
// a surviving size option still gets an explicit sans face
assert.strictEqual(
  await run('<p>:start-serif::start-hl45:<strong>ACFAS</strong> tail:end::end:</p>'),
  '<p>:start-hl45::start-sans:<strong>ACFAS</strong>:end::end::start-serif::start-hl45: tail:end::end:</p>',
);
// bold nested in another inline element
const nested = await run('<p>:start-serif:Water<sub><strong>2</strong></sub> end:end:</p>');
assert.ok(!/:start-serif:(?:(?!:end:)[^])*<strong>/.test(nested), `bold left inside serif: ${nested}`);
// a bold run at the start leaves no empty marker pair
assert.ok(!/:start-[a-z0-9-]+::end:/.test(await run('<p>:start-serif:<strong>Bold</strong> rest:end:</p>')));
// a bold lead-in right before a serif run is Futura bold
assert.strictEqual(
  await run('<p><strong>The TARGET Registry</strong>:start-serif: is a study:end:</p>'),
  '<p>:start-sans:<strong>The TARGET Registry</strong>:end::start-serif: is a study:end:</p>',
);
// a space between the lead-in and the serif run does not hide it
assert.ok((await run('<p><strong>Lead</strong> :start-serif:is:end:</p>')).startsWith('<p>:start-sans:<strong>Lead</strong>:end:'));
// no serif marker: untouched
const plain = '<p>:start-xl:a <strong>b</strong>:end:</p>';
assert.strictEqual(await run(plain), plain);
await browser.close();
console.log('bold-out-of-serif: ok');
