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

// without the flag (#638): a page without a font word does not change, not even a mixed-size heading
const runPlain = (html) => page.evaluate((h) => {
  document.body.innerHTML = h;
  window.Normalize.default(document.body, document, '', false);
  return document.body.innerHTML;
}, html);
const plainPage = '<h1>T</h1><p>:start-hl3:Big:end:</p><h2>:start-xl:One<br>:end::start-l:Two:end:</h2>';
assert.strictEqual(await runPlain(plainPage), plainPage);

// a title-like line with a serif word becomes a heading (H3 as a column title under an H2), the existing H1 stays
out = clean(await runPlain('<h1>Title</h1><div><p>:start-serif-xxl:Program overview:end:</p></div>'
  + '<div class="columns"><div><div><p>:start-xxl-serif:Application link:end:</p><p>Text</p></div></div></div>'));
assert.ok(out.includes('<h1>Title</h1>') && (out.match(/<h1/g) || []).length === 1, out);
assert.ok(out.includes('<h2>:start-xxl:<em>Program overview</em>:end:</h2>'), out);
assert.ok(out.includes('<h3>:start-xxl:<em>Application link</em>:end:</h3>'), out);

// a pull quote, a figure and a long line stay paragraphs, the font word goes, a box marker keeps its options
out = clean(await runPlain('<h1>T</h1><p>:start-xxxxl-serif:“Easier to put on.”:end:</p><p>:start-xxxl-serif:80:end:</p>'
  + `<p>:start-xl-serif:${'Long line of text. '.repeat(5)}:end:</p><p>:start-box-blue-white-serif-xl:Label:end:</p>`));
assert.ok(!/serif|<h[2-6]/.test(out), out);
assert.ok(out.includes('<p>:start-xxxxl:“Easier to put on.”:end:</p>') && out.includes('<p>:start-xxxl:80:end:</p>'), out);
assert.ok(out.includes('<p>:start-box-blue-white-xl:Label:end:</p>'), out);

// a heading with copy after its title: the copy moves to a paragraph, no italic
out = clean(await runPlain(`<h1>T</h1><h2>:start-hl2:<strong>Advancing</strong>:end:<br>:start-serif-hl2:${'It improves results. '.repeat(4)}:end:</h2>`));
assert.ok(out.includes('</h2><p>:start-hl2:It improves') && !out.includes('<em>'), out);

// a short second line of the page H1 stays in the H1 (one size marker, serif as italic)
out = clean(await runPlain('<h1>:start-hl3:<strong>Supplier Code</strong>\n:end:<br>:start-serif-hl25:We do :end::start-hl25:<strong><em>what\'s right</em></strong>:end:</h1>'));
assert.ok(out.includes('<h1>:start-hl3:<strong>Supplier Code</strong><br><em>We do</em> <strong><em>what\'s right</em></strong>:end:</h1>') && !out.includes('<p'), out);

// decorated, the heading carries no serif class
const classes = await page.evaluate((h) => {
  document.body.innerHTML = h;
  window.Normalize.default(document.body, document, '', false, true);
  document.body.innerHTML = document.body.innerHTML.replace(/:([a-z0-9-]+):/g, '<span class="icon icon-$1"></span>');
  window.Markers.default(document.body);
  return [...document.querySelectorAll('h2 *')].flatMap((e) => [...e.classList]).filter((c) => /^ts-/.test(c));
}, '<h1>T</h1><p>:start-serif-hl3:Your:end::start-hl3: <strong>way</strong>:end:</p>');
assert.ok(!classes.includes('ts-serif'), classes.join());

// the Code of Conduct pattern: the intro line is the H1, the source title the H2 under it
out = clean(await run('<div><p>:start-serif-hl45:We do what\'s right:end:</p><h1>Code of Conduct</h1></div>'));
assert.strictEqual((out.match(/<h1/g) || []).length, 1);
assert.ok(out.includes('<h1>:start-hl45:<em>We do what\'s right</em>:end:</h1>'), out);
assert.ok(out.includes('<h2>Code of Conduct</h2>'), out);

// a heading with a marker inside its bold runs across a line break keeps one size marker
out = clean(await run('<h1>:start-hl3:Meet Stryker at&nbsp;<br>:end:<strong>:start-hl3:Premier <br>Breakthroughs:end:</strong><br></h1>'));
assert.strictEqual(out, '<h1>:start-hl3:Meet Stryker at&nbsp;<br><strong>Premier <br>Breakthroughs</strong>:end:</h1>', out);

// a heading holding its intro copy at a second size: the copy moves to a paragraph under it
out = clean(await run('<h1>:start-hl3:<strong><em>Let\'s get started.</em></strong> :end:<br>:start-hl15:Please fill out the form.:end:</h1>'));
assert.strictEqual(
  out,
  '<h1>:start-hl3:<strong><em>Let\'s get started.</em></strong>:end:</h1><p>:start-hl15:Please fill out the form.:end:</p>',
  out,
);
out = clean(await run('<h1>:start-hl3:Title:end:<br>:start-serif-hl2:More. <br>Even more.:end:</h1>'));
assert.ok(out.includes('<p>:start-hl2:More. <br>Even more.:end:</p>') && !out.includes('<em>'), out);

// real CSS, body.corp.standardised.base: serif words of a heading in a block are the Egyptienne face,
// the gold bold + italic words keep Futura
const css = ['styles/styles.css', 'styles/styles-corp.css', 'templates/base/base.css',
  'blocks/cards-corp/cards-corp.css', 'blocks/columns/columns.css', 'blocks/columns/columns-corp.css']
  .map((f) => readFileSync(join(here, '../..', f), 'utf8')).join('\n');
await page.setContent('<body class="corp standardised base"><main><div class="section">'
  + '<div class="cards-corp block"><ul><li><div><h3>A <em id="c">history of</em> <strong><em id="cg">innovation</em></strong></h3></div></li></ul></div>'
  + '<div class="columns block"><div><div><h2><em id="k">control</em></h2></div></div></div>'
  + '</div></main></body>');
await page.addStyleTag({ content: css });
const families = await page.evaluate(() => ['c', 'cg', 'k'].map((id) => getComputedStyle(document.getElementById(id)).fontFamily));
assert.ok(/Egyptienne/.test(families[0]) && /Egyptienne/.test(families[2]), families.join(' | '));
assert.ok(!/Egyptienne/.test(families[1]), families.join(' | '));

await browser.close();
console.log('banner-headings: ok');
