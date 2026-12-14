#!/usr/bin/env node
/*
 * Baseline-grid validation report: turns the measurements of validate.mjs into a Markdown report
 * (formula, method, summary, every page's values, what is off and why), ready for the whitepaper
 * PDF template.
 * Usage: node tools/baseline-grid/report.mjs --config tools/baseline-grid/configs/<name>.json
 *        [--out <folder>] (the folder validate.mjs wrote;
 *        default migration-work/baseline-grid/<name>)
 * Writes <folder>/report.md.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import {
  lineSpacingOnFormula, lineSpacingReason, resultName, slugOf, summarise,
} from './rules.mjs';

const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const configPath = arg('config');
if (!configPath) {
  console.error('usage: node tools/baseline-grid/report.mjs --config <config.json> [--out <folder>]');
  process.exit(1);
}
const config = JSON.parse(readFileSync(configPath, 'utf8'));
const name = config.name || basename(configPath, '.json');
const out = arg('out') || join('migration-work', 'baseline-grid', name);
const unit = config.unit || 4;
const base = unit * 4;
const widths = config.widths || [1440, 390];
const screen = (w) => (w >= 900 ? `Desktop (${w}px)` : `Phone (${w}px)`);
const fmt = (v) => `${+(+v).toFixed(2)}`;
const pct = (a, b) => {
  const v = b ? (100 * a) / b : 100;
  return `${a}/${b} (${a === b || Math.round(v) < 100 ? Math.round(v) : v.toFixed(1)}%)`;
};
const load = (page, version, width) => {
  const file = join(out, resultName(page, version, width));
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
};

// author-facing names of the Text style classes
const TEXT_STYLE = {
  s: 'Small',
  l: 'Large',
  xl: 'X-large',
  xxl: 'XX-large',
  xxxl: '2×',
  xxxxl: '2.5×',
  hl15: 'Headline S',
  hl2: 'Headline M',
  hl3: 'Headline L',
  hl45: 'Headline XL',
  serif: 'Serif',
  sans: 'Sans',
  body: 'Body',
  black: 'Black',
};
const TAGS = {
  p: 'Paragraph', li: 'List item', blockquote: 'Quote',
};
const invisible = (text) => !text.replace(/[\u200b-\u200f\s]/g, '');

function textKind(t) {
  if (t.tag === 'span') {
    const words = t.cls.split(' ').filter((c) => c.startsWith('ts-')).map((c) => TEXT_STYLE[c.slice(3)] || c.slice(3));
    return `Text style: ${words.join(', ')}`;
  }
  if (t.tag === 'h5' && t.cls.includes('first-published')) return 'Date line';
  const kind = TAGS[t.tag] || `Heading ${t.tag.slice(1)}`;
  return invisible(t.text) ? `${kind} (no visible text)` : kind;
}

function spaceWhere(s) {
  const c = s.cls || '';
  const what = {
    marginTop: 'space above', marginBottom: 'space below', paddingTop: 'inner space, top', paddingBottom: 'inner space, bottom', rowGap: 'gap',
  }[s.prop];
  if (s.el === 'gap') {
    const block = (s.block || '').split(' ')[0] || 'layout';
    return `gap between stacked items (${block})`;
  }
  let kind;
  if (s.el === 'p') {
    if (c.includes('button-wrapper')) kind = 'button';
    else if (c.includes('text-marker-box')) kind = 'box around a line of text';
    else kind = 'paragraph';
  } else if (/^h[1-6]$/.test(s.el)) kind = c.includes('underline') ? 'heading with underline' : 'heading';
  else if (s.el === 'li') kind = 'list item';
  else if (c.includes('hero-corp-headline')) kind = c.includes('box-') ? 'headline box on a slide' : 'slide headline';
  else if (c.startsWith('hero-corp')) kind = 'slide';
  else if (c.split(' ').includes('section')) {
    if (c.includes('box-')) kind = 'coloured section box';
    else if (c.includes('divider')) kind = 'section with a divider';
    else kind = 'section';
  } else if (c.includes('columns-img-col')) kind = 'image column';
  else if (c.includes('default-content-wrapper')) kind = 'text area';
  else kind = 'block row or cell';
  return `${kind}: ${what}`;
}

const runs = (b) => b.runs.map((r) => r.replace(' for Stryker', '').replace(' 700 ', ' bold ').replace(' 400 ', ' ').replace(/\.0px/g, 'px')).join('; ');

// the measurements
const pages = config.pages.map((page) => ({
  ...page,
  slug: slugOf(page),
  data: Object.fromEntries(widths.map((w) => [w, { after: load(page, 'after', w), before: load(page, 'before', w) }])),
}));
const missing = pages.flatMap((p) => widths.filter((w) => !p.data[w].after).map((w) => `${p.slug} @${w}`));
if (missing.length) {
  console.error(`missing measurements (run validate.mjs first): ${missing.join(', ')}`);
  process.exit(1);
}
const rows = pages.flatMap((p) => widths.map((w) => ({
  page: p, width: w, s: summarise(p.data[w].after, unit),
})));
const total = rows.reduce((t, { s }) => ({
  lh: [t.lh[0] + s.lineHeights[0], t.lh[1] + s.lineHeights[1]],
  sp: [t.sp[0] + s.spaces[0], t.sp[1] + s.spaces[1]],
  ls: [t.ls[0] + s.lineSpacing[0], t.ls[1] + s.lineSpacing[1]],
}), { lh: [0, 0], sp: [0, 0], ls: [0, 0] });
const offSpaces = rows.flatMap(({ page, width }) => page.data[width].after.spaces
  .filter((s) => !s.onUnit).map((s) => ({ page, width, s })));
const offLines = rows.flatMap(({ page, width }) => page.data[width].after.texts
  .filter((t) => !t.formula).map((t) => ({ page, width, t })));
const hasBefore = pages.some((p) => widths.some((w) => p.data[w].before));

const L = [];
const A = (...lines) => L.push(...lines);
A(
  '---',
  `title: "${config.title || 'Baseline grid: validation report'}"`,
  `subtitle: "${config.subtitle || `${pages.length} pages measured line by line against the ${base}px baseline-grid formula`}"`,
  `date: "${config.date || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}"`,
  '---',
  '',
  `# ${config.title || 'Baseline grid: validation report'}`,
  '',
  'This report checks, page by page, whether the pages follow the baseline-grid formula derived from',
  'Stryker\'s digital brand guidelines. Every text element, its line spacing and every space in the',
  'page content were measured in the browser and compared with the value the formula gives.',
  '',
  `**Result in short:** line heights on the formula ${pct(...total.lh)}; spaces on the grid ${pct(...total.sp)};`,
  `paragraphs whose line spacing follows the formula ${pct(...total.ls)}.`,
  '',
  '## The formula',
  '',
  `The guideline measures in **rem**: 1rem is the size of the body text, **${base}px**, with a`,
  `**${base * 1.5}px** line height. Everything else is derived from it.`,
  '',
  '| Rule | Formula | Value |',
  '|:-----------------------------------|:-----------------------------------|:-----------------------------------|',
  `| Grid step | 0.25rem, a quarter of the body text | **${unit}px** |`,
  `| Line height, text | text size × 1.5, rounded up to the next step | body text ${base} × 1.5 = **${base * 1.5}px** |`,
  '| Line height, headings and large text | text size × 1.125, rounded up to the next step; large text is the Text style sizes X-large and larger, and the Headline sizes | a 32px heading: 32 × 1.125 = **36px** |',
  `| Space between elements | a whole number of steps | ${[1, 2, 3, 4, 6, 8].map((n) => n * unit).join(', ')} … px |`,
  `| Space below headings | 2rem page heading, 1.5rem section heading, 1rem subheading | **${base * 2} / ${base * 1.5} / ${base}px** |`,
  `| Space below paragraphs | 1.5rem | **${base * 1.5}px** |`,
  '',
  '## How it was measured',
  '',
  '- **What is checked:** every heading, paragraph, list item and piece of text styled with a Text',
  '  style choice in the page content; the space above, below and inside every section, block, row,',
  '  cell, paragraph and box; and the gap between items stacked in a row or grid.',
  '- **Line heights:** the measured line height must equal the formula\'s value for that text size.',
  `- **Spaces:** every margin, padding and gap must be a whole number of ${unit}px steps. Zero is not listed.`,
  '- **Line spacing (baselines):** in every paragraph of two lines or more, the position of each',
  '  line\'s baseline (the line the letters stand on) is measured on the screen. The distance from one',
  `  baseline to the next must be a whole number of ${unit}px steps, and in a paragraph set in one font it`,
  '  must be the formula\'s line height (twice that where a line is left empty). Footnote numbers,',
  '  which are raised above the line on purpose, are not counted.',
  '- **Not checked:** the site header and footer, and embedded videos, forms and widgets.',
  `- **Widths:** ${widths.map(screen).join(' and ')}.`,
  '',
  '## How to read the tables',
  '',
  '- **Text:** each kind of text on the page, its size, the line height the formula gives for that',
  '  size, and the line height measured on the page. **Count** is how many of that kind the page has.',
  `- **Spaces:** each distance measured on the page, in pixels and in ${unit}px steps, and where it is used:`,
  '  *space below* or *space above* an element, or *inner space* (the room inside a box or section',
  '  between its edge and its content). A *block row or cell* is a row or column of a layout block',
  '  such as Columns or Cards.',
  '- **Line spacing:** the paragraphs whose lines do not follow the formula, the fonts in them, the',
  '  distance measured from one line to the next, the formula\'s value, and why.',
  '',
  '## Summary',
  '',
  `| Page | Screen | Line heights on the formula | Spaces on the grid | Paragraphs whose line spacing follows the formula |${hasBefore ? ' On the step, before → after | Length change |' : ''}`,
  `|:---------------------------|:---------|:--------------|:--------------|:--------------|${hasBefore ? ':--------------|:------|' : ''}`,
);
rows.forEach(({ page, width, s }) => {
  const before = page.data[width].before && summarise(page.data[width].before, unit);
  const extra = before
    ? ` ${before.onStep} → ${s.onStep}% | ${s.height >= before.height ? '+' : ''}${(((s.height - before.height) / before.height) * 100).toFixed(1)}% |`
    : (hasBefore && ' – | – |') || '';
  A(`| ${page.name || page.slug} | ${screen(width).split(' ')[0]} | ${pct(...s.lineHeights)} | ${pct(...s.spaces)} | ${pct(...s.lineSpacing)} |${extra}`);
});
A(`| **All pages** | all | **${pct(...total.lh)}** | **${pct(...total.sp)}** | **${pct(...total.ls)}** |${hasBefore ? ' | |' : ''}`, '');
if (hasBefore) {
  A('**On the step** is the share of line heights and spaces that are a whole number of steps, on the page', 'without the grid (before) and with it (after). **Length** is how much longer (+) or shorter (−) the', 'page gets.', '');
}

pages.forEach((page) => {
  A(`## ${page.name || page.slug}`, '');
  const links = [`[Page](${page.url})`];
  if (page.before) links.push(`[without the grid](${page.before})`);
  if (page.source) links.push(`[stryker.com page](${page.source})`);
  A(links.join(' · '), '');
  widths.forEach((width) => {
    const d = page.data[width].after;
    A(`### ${page.name || page.slug}: ${screen(width).toLowerCase()}`, '', '**Text: size and line height**', '');
    A('| Text | Size | Rule | Formula gives | Measured | Count | Result |', '|:------------------------|:------|:----------|:--------|:--------|:-----|:----------|');
    const groups = new Map();
    d.texts.forEach((t) => {
      const key = JSON.stringify([
        textKind(t), t.fontSize, t.rule, t.expected, t.lineHeight, t.formula,
      ]);
      groups.set(key, (groups.get(key) || 0) + 1);
    });
    [...groups.entries()].map(([k, n]) => [JSON.parse(k), n])
      .sort((a, b) => b[0][1] - a[0][1] || a[0][0].localeCompare(b[0][0]))
      .forEach(([[kind, size, rule, expected, lh, ok], n]) => {
        A(`| ${kind} | ${fmt(size)}px | size × ${rule === 'heading' ? '1.125' : '1.5'} | ${fmt(expected)}px | ${fmt(lh)}px | ${n} | ${ok ? 'on the formula' : '**off**'} |`);
      });
    A('', '**Spaces: margins, padding and gaps**', '', `| Space | Steps of ${unit}px | Count | Where | Result |`, '|:------|:------|:-----|:-------------------------------------------|:----------|');
    const spaces = new Map();
    d.spaces.forEach((s) => {
      const e = spaces.get(s.value) || { n: 0, where: new Set(), ok: true };
      e.n += 1;
      e.where.add(spaceWhere(s));
      e.ok = e.ok && s.onUnit;
      spaces.set(s.value, e);
    });
    [...spaces.entries()].sort((a, b) => a[0] - b[0]).forEach(([v, e]) => {
      A(`| ${fmt(v)}px | ${fmt(v / unit)} | ${e.n} | ${[...e.where].sort().join('; ')} | ${e.ok ? 'on the grid' : '**off**'} |`);
    });
    const off = d.baselines.filter((b) => !lineSpacingOnFormula(b, unit));
    const n = d.baselines.length;
    A('');
    if (!off.length) {
      A(`**Line spacing:** in all ${n} paragraphs of two lines or more, the line spacing follows the formula.`);
    } else {
      A(`**Line spacing:** in ${n - off.length} of ${n} paragraphs of two lines or more, the line spacing follows the formula. Not following it:`, '');
      A('| Paragraph | Text in it: font, size / line height | Baseline to baseline: measured | Formula | Why |', '|:-------------------|:-------------------|:-----------|:-----|:-------------------|');
      off.forEach((b) => {
        const text = b.text.replace(/_{2,}/g, ' ').replace(/\|/g, '/').trim();
        const pitches = `${b.pitches.slice(0, 8).map(fmt).join(', ')}${b.pitches.length > 8 ? ' …' : ''}`;
        A(`| ${text} … | ${runs(b)} | ${pitches} px | ${fmt(b.step)}px | ${lineSpacingReason(b, unit)} |`);
      });
    }
    A('');
  });
});

A('## What is off the formula or the grid', '');
if (!offLines.length && !offSpaces.length) A('Nothing: every line height is on the formula and every space is a whole number of steps.', '');
offLines.forEach(({ page, width, t }) => A(`- **${page.name || page.slug}, ${screen(width).toLowerCase()}:** ${textKind(t)} at ${fmt(t.fontSize)}px has a ${fmt(t.lineHeight)}px line height; the formula gives ${fmt(t.expected)}px.`));
offSpaces.forEach(({ page, width, s }) => A(`- **${page.name || page.slug}, ${screen(width).toLowerCase()}:** ${fmt(s.value)}px (${fmt(s.value / unit)} steps), the ${spaceWhere(s)}.`));
A(
  '',
  '## Line spacing off the formula, and why',
  '',
  'Every line height can be set to the formula and lines can still end up further apart. The browser',
  'builds each line from the text on it and the paragraph\'s own line (usually the body text), even',
  'where all the text is in another font. Two different fonts stand at different heights on their',
  'line, so a line that holds both grows a little:',
  '',
  '- **Text in another font than the body text** (a paragraph set in bold, or in a serif): lines a',
  '  little further apart than the formula, off the grid by a pixel or two.',
  '- **Two fonts or sizes in one paragraph:** lines with both fonts grow more than lines with one, so',
  '  the spacing varies.',
  '- **Text smaller than the body text:** the lines keep the body text\'s spacing instead of their',
  '  own, smaller line height. On the grid, but looser than the formula.',
  '',
  'Line heights alone cannot fix this; it needs a rule that a paragraph takes the size and line height',
  'of the text in it (a decision for review).',
  '',
  '## Document information',
  '',
  '| | |',
  '|:--------------------------|:--------------------------------------------------------------------------|',
  `| Document | ${config.title || 'Baseline grid: validation report'} |`,
  `| Measured | ${widths.map(screen).join(' and ')} |`,
  `| Pages | ${pages.length} |`,
  '| Made with | tools/baseline-grid (validate.mjs, report.mjs) |',
  '',
  '*End of document.*',
  '',
);
writeFileSync(join(out, 'report.md'), L.join('\n'));
console.log(`written: ${join(out, 'report.md')}`);
