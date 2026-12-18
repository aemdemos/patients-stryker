// Large-headline banners become headings (#637): node tools/importer/banner-headings.test.mjs (needs esbuild via
// npx and Playwright's Chromium; CHROME_PATH overrides the browser)
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const file = join(mkdtempSync(join(tmpdir(), 'banner-headings-')), 'normalize.js');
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
  window.Normalize.default(document.body, document, '', false, true);
  return document.body.innerHTML;
}, html);
const clean = (html) => html.replace(/\n/g, '');

// the banner over the short H1 is the page H1 and the old H1 follows as an H2
let out = clean(await run('<div><p>:start-serif-hl45:Stryker\'s:end::start-hl45:<strong><em> ACFAS</em></strong>:end:</p></div>'
  + '<div><h1>ACFAS</h1></div><div><p>:start-hl3:<strong>Fair</strong>:end:</p></div>'));
assert.strictEqual((out.match(/<h1/g) || []).length, 1);
assert.ok(out.includes('<h1>:start-hl45:<em>Stryker\'s</em><strong><em> ACFAS</em></strong>:end:</h1>'), out);
assert.ok(!/serif|sans/.test(out), out);
assert.ok(out.includes('<h2>:start-hl3:<strong>Fair</strong>:end:</h2>'), out);

// a banner in the page body becomes an H2, serif words in other markers go away
out = clean(await run('<h1>Title</h1><p>:start-serif-hl3:Your OR.:end::start-hl3:<strong>Your way</strong>:end:</p>'
  + '<p>:start-serif:Some text:end:</p>'));
assert.ok(out.includes('<h2>:start-hl3:<em>Your OR.</em><strong>Your way</strong>:end:</h2>'), out);
assert.ok(out.includes('<p>Some text</p>'), out);

// without the flag nothing changes
assert.strictEqual(
  await page.evaluate(() => {
    document.body.innerHTML = '<h1>T</h1><p>:start-serif-hl3:Big:end:</p>';
    window.Normalize.default(document.body, document, '', false);
    return document.body.innerHTML;
  }),
  '<h1>T</h1><p>:start-serif-hl3:Big:end:</p>',
);

// decorated, the heading carries no serif class
const classes = await page.evaluate((h) => {
  document.body.innerHTML = h;
  window.Normalize.default(document.body, document, '', false, true);
  document.body.innerHTML = document.body.innerHTML.replace(/:([a-z0-9-]+):/g, '<span class="icon icon-$1"></span>');
  window.Markers.default(document.body);
  return [...document.querySelectorAll('h2 *')].flatMap((e) => [...e.classList]).filter((c) => /^ts-/.test(c));
}, '<h1>T</h1><p>:start-serif-hl3:Your:end::start-hl3: <strong>way</strong>:end:</p>');
assert.ok(!classes.includes('ts-serif'), classes.join());

await browser.close();
console.log('banner-headings: ok');
