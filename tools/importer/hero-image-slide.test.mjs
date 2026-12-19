// Hero image slide copy: node tools/importer/hero-image-slide.test.mjs (needs esbuild via npx and
// Playwright's Chromium; CHROME_PATH overrides the browser)
import assert from 'node:assert';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = mkdtempSync(join(tmpdir(), 'hero-slide-'));
const build = (name, defines) => {
  const file = join(out, `${name}.js`);
  execFileSync('npx', ['--yes', 'esbuild', join(here, 'parsers/hero-image-slide.js'), '--bundle',
    '--format=iife', '--global-name=Parser', ...defines, `--outfile=${file}`], { stdio: 'ignore' });
  return readFileSync(file, 'utf8');
};
const std = build('std', ['--define:STD_DRAFT=true', '--define:STD_PAGES=true']);
const normal = build('normal', []);

// the Code of Conduct banner: the intro paragraph shares the H1's line
const slide = `<div class="c-autocarousel"><div class="carouselslide">
  <div class="experienceFragment-ef"><img src="https://x/d.jpg" alt="Cover"></div>
  <div class="overlayparsys mobile_Overlay" style="position:absolute; top:10%; margin-left:10%; width:calc(100% - 10% - 40%);">
    <div class="c-largeheadline"><span class="line1 line"><span class="fontsize-3vw">We do <b>what's right</b></span></span>
    <span class="line2 line"><h1><span class="fontsize-1-5-vw">Code of Conduct</span></h1>
    <p><span class="fontsize-1vw">Our Code of Conduct aligns with our values.</span></p></span></div>
  </div></div></div>`;

let pw;
try { pw = await import('@playwright/test'); } catch { pw = await import('playwright-core'); }
const browser = await pw.chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const run = async (script, keep) => {
  const page = await browser.newPage();
  await page.setContent('<body></body>');
  await page.addScriptTag({ content: `window.WebImporter = { Blocks: { createBlock: (doc, { name, cells }) => {
    const t = doc.createElement('table');
    t.append(doc.createElement('tr'));
    t.rows[0].textContent = name;
    [].concat(Array.isArray(cells) ? cells : []).flat(2).forEach((c) => t.append(c instanceof Node ? c : doc.createTextNode(String(c))));
    return t;
  } } }; ${script}` });
  const text = await page.evaluate(([html, flag]) => {
    document.body.innerHTML = html;
    if (flag) document.body.setAttribute('data-keep-hero-copy', '');
    const el = document.querySelector('.c-autocarousel');
    window.Parser.default(el, { document });
    return document.body.textContent;
  }, [slide, keep]);
  await page.close();
  return text;
};

const copy = 'aligns with our values';
assert.ok((await run(std, true)).includes(copy), 'standardised base page keeps the paragraph of the heading line');
assert.ok(!(await run(std, false)).includes(copy), 'other standardised pages are unchanged');
assert.ok(!(await run(normal, true)).includes(copy), 'the normal build is unchanged');
await browser.close();
console.log('hero-image-slide: ok');
