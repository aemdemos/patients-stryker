#!/usr/bin/env node
/*
 * The standardisation pass (std-layer, 10 Dec 2026): a 1:1 reference page (/rs/…, the import
 * library's readable form, drawn by rs-code/) → its standardised copy (/us/en/drafts/std/…, the
 * standard vocabulary, drawn by the site's own code), plus a breadcrumb for every value that
 * changed: { section, block, where, property, before, after, rule, change, delta } (near: for a
 * line the pass removes, the line next to it). For the review, each also says where its section
 * is on the page (anchor, or page: true).
 * change: renamed (same look, the standard name) · snapped (within the standardisation's own
 * tolerance) · moved (beyond it) · dropped (the setting goes) · recarried (the same look, set
 * another way: e.g. a section's serif headings become Text style on each heading) · unmapped (no
 * rule yet: kept as it was).
 * The fragments the page uses get their standardised copies too (with their own breadcrumbs).
 *
 * usage: node tools/std-pass/std-pass.mjs <out dir> <page path …>   (e.g. /us/en/acute-care/products/isolibrium)
 *   reads content/rs<path>.plain.html (the 1:1 import; RS_CONTENT=<dir> for another folder) and
 *   writes <out>/us/en/drafts/std<path>.plain.html and <out>/breadcrumbs<path>.json
 *   (STD_DEPS=<dir with node_modules/linkedom>, default /tmp/run-outputs/std-deps)
 */
import { createRequire } from 'module';
import {
  readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, statSync,
} from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import {
  sectionStyle, blockOption, spaceStep, columnLayout, perRow, heroPosition, textSizeWord,
  styleWord, COPY_SIZE_STYLE, BLOCKS,
} from './rules.mjs';
import { convertLine } from './markers.mjs';

const { parseHTML } = createRequire(`${process.env.STD_DEPS || '/tmp/run-outputs/std-deps'}/package.json`)('linkedom');
const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '../..');
const RS = process.env.RS_CONTENT || join(REPO, 'content/rs');
export const STD_ROOT = '/us/en/drafts/std';
const [OUT, ...PAGES] = process.argv.slice(2);

/* class names the standard CSS styles (the site's own styles, blocks and templates, not rs-code) */
const known = new Set();
const scan = (dir) => readdirSync(dir).forEach((n) => {
  const p = join(dir, n);
  if (statSync(p).isDirectory()) scan(p);
  else if (n.endsWith('.css') || n.endsWith('.js')) for (const m of readFileSync(p, 'utf8').matchAll(/\.([a-z][a-z0-9-]+)/g)) known.add(m[1]);
});
['styles', 'blocks', 'templates', 'scripts'].forEach((d) => scan(join(REPO, d)));

const LINES = 'h1, h2, h3, h4, h5, h6, p, li';
// the 1:1 import's templates → the standard's (where it has its own)
const TEMPLATES = {
  'news-detail-engine': 'news-detail-std',
  'long-page-detail-corp-engine': 'long-page-detail-corp',
  'event-detail-engine': 'event-detail',
  'contactdivision-engine': 'contact-division',
  'product-detail': 'product-detail',
  'procedure-detail-corp': 'procedure-detail-corp',
};
const COPY_WORD = { small: 0.8, large: 1.25, 'x-large': 1.5 };

/** the readable rows of a Section Metadata block: { key: value } (and the block removed) */
function takeMetadata(section) {
  const meta = section.querySelector(':scope > .section-metadata');
  const rows = {};
  if (!meta) return rows;
  meta.querySelectorAll(':scope > div').forEach((r) => {
    const [k, v] = r.children;
    if (k && v) rows[k.textContent.trim()] = v.textContent.trim();
  });
  meta.remove();
  return rows;
}
function writeMetadata(doc, section, rows) {
  const entries = Object.entries(rows).filter(([, v]) => v);
  if (!entries.length) return;
  const meta = doc.createElement('div');
  meta.className = 'section-metadata';
  entries.forEach(([k, v]) => {
    const r = doc.createElement('div');
    const a = doc.createElement('div'); a.textContent = k;
    const b = doc.createElement('div'); b.textContent = v;
    r.append(a, b);
    meta.append(r);
  });
  section.append(meta);
}
const spacingEntries = (value) => value.split(',').map((e) => e.trim().match(/^(?:(padding|margin)\s+)?(top|bottom|left|right|sides|all)\s+(-?\d+(?:\.\d+)?)\s*%$/i)).filter(Boolean)
  .map((m) => ({ kind: (m[1] || 'padding').toLowerCase(), side: m[2].toLowerCase(), v: Number(m[3]) }));

// a line as the page shows it: no markers, one space between words
const shown = (t) => String(t || '').replace(/:[a-z][a-z0-9-]*:/gi, '').replace(/\s+/g, ' ').trim();
const FRAGMENT_LINK = /^\/(rs|us)\/\S*\/fragments\//;
// (a line the pass removes, a box or a blank line: the text next to it, which stays)
function nearLine(p) {
  for (const e of [p.nextElementSibling, p.previousElementSibling]) {
    const t = shown(e?.textContent);
    if (t && !/^Box(:| end$)/.test(t) && !FRAGMENT_LINK.test(t)) return t.slice(0, 70);
  }
  return '';
}

/**
 * Where each section of a standardised document is on the page, for the review: its first line
 * that shows (not a fragment's link, not a metadata row), else the fragment it holds (whose
 * sections replace it on the page).
 */
function sectionAnchors(html) {
  const { document } = parseHTML(`<html><body><main>${html}</main></body></html>`);
  const shows = (e) => !e.closest('.section-metadata, .metadata');
  return [...document.querySelector('main').children].map((section) => {
    // (a line, else a block's cell text, not a cell with an option word, which the page turns
    // into a class: "gold", nor a figure alone, which Statistics counts up to: "74%")
    const line = [...section.querySelectorAll(`${LINES}, div`)]
      .filter((e) => shows(e) && (e.matches(LINES) || !e.querySelector('div, p, h1, h2, h3, h4, h5, h6, li')))
      .map((e) => shown(e.textContent))
      .find((t) => t && !FRAGMENT_LINK.test(t) && !/^[a-z-]+$/.test(t) && !/^[\d\s$%.,+×x-]+$/.test(t));
    const img = [...section.querySelectorAll('img')].filter(shows).map((i) => i.getAttribute('src') || '')[0];
    const link = [...section.querySelectorAll('a[href*="/fragments/"]')].map((a) => a.getAttribute('href'))[0];
    return {
      text: (line || '').slice(0, 70),
      image: img ? img.replace(/[?#].*$/, '').split('/').pop() : '',
      fragment: link ? link.replace(/[?#].*$/, '').replace(STD_ROOT, '') : '',
    };
  });
}

function standardise(path, html, fragments) {
  const { document } = parseHTML(`<html><body><main>${html}</main></body></html>`);
  const main = document.querySelector('main');
  const crumbs = [];
  let si = 0;
  [...main.children].forEach((section) => {
    si += 1;
    // (a section by its first line that shows: a heading or paragraph that isn't only a
    // fragment's link, which the page replaces by the fragment; else the section's text)
    const strip = (t) => t.replace(/:[a-z][a-z0-9-]*:/gi, '').replace(/\s+/g, ' ').trim();
    const sectionText = () => {
      const line = [...section.querySelectorAll('h1, h2, h3, h4, h5, h6, p, li')]
        .find((e) => strip(e.textContent) && !/^\/(rs|us)\//.test(strip(e.textContent)));
      return (line ? strip(line.textContent) : strip(section.textContent)).slice(0, 70) || '(section)';
    };
    const add = (c) => crumbs.push({ section: si, ...c, where: c.where || sectionText() });
    const rows = takeMetadata(section);
    const out = {};
    const styles = [];
    const lineWords = {
      heading: [], text: [], h1: [], 'h2, h3': [], 'p, li': [],
    };
    const bold = { text: false };
    // section styles
    (rows.style || '').split(',').map((s) => s.trim()).filter(Boolean).forEach((token) => {
      const r = sectionStyle(token, known);
      styles.push(...r.to);
      const cp = token.match(COPY_SIZE_STYLE);
      if (cp) { const w = textSizeWord(Number(`${cp[1]}.${cp[2] || 0}`)); if (w.word) lineWords['p, li'].push(w.word); }
      if (r.text) lineWords[r.text.on].push(...r.text.words);
      if (token === 'bold-body') bold.text = true;
      if (r.change !== 'same') {
        add({
          block: 'section', property: 'section style', before: token, after: r.after, rule: r.change === 'recarried' ? 'section-not-style' : r.change === 'dropped' ? 'section-not-style' : 'section-style', change: r.change,
        });
      }
    });
    delete rows.style;
    // id → anchor
    if (rows.id) { out.anchor = rows.id; delete rows.id; }
    // spacing rows: the standard gap
    ['Padding', 'Margin'].forEach((k) => {
      if (!rows[k]) return;
      spacingEntries(rows[k]).forEach((e) => add({
        block: 'section', property: `${k.toLowerCase()} ${e.side}`, before: `${e.v}%`, after: 'the standard gap', rule: e.kind === 'margin' ? 'outer-spacing' : 'inner-spacing', change: Math.abs(e.v) <= 2 ? 'snapped' : 'moved', delta: `${Math.abs(e.v)} points`,
      }));
      delete rows[k];
    });
    // sizes for the section's lines
    if (rows['Copy size']) {
      const x = COPY_WORD[rows['Copy size'].toLowerCase()] || Number((rows['Copy size'].match(/(\d+(?:\.\d+)?)\s*×/) || [])[1]);
      if (x) {
        const w = textSizeWord(x); if (w.word) lineWords['p, li'].push(w.word); add({
          block: 'section', property: 'copy size', before: rows['Copy size'], after: `Text style ${w.after} on each paragraph`, rule: 'text-size', change: w.change === 'renamed' ? 'recarried' : w.change, delta: w.delta,
        });
      }
      delete rows['Copy size'];
    }
    if (rows['Heading size']) {
      const x = Number((rows['Heading size'].match(/(\d+(?:\.\d+)?)\s*×/) || [])[1]);
      if (x) {
        const w = textSizeWord(x); if (w.word) lineWords.heading.push(w.word); add({
          block: 'section', property: 'heading size', before: rows['Heading size'], after: `Text style ${w.after} on each heading`, rule: 'text-size', change: w.change === 'renamed' ? 'recarried' : w.change, delta: w.delta,
        });
      }
      delete rows['Heading size'];
    }
    // Label size: a paragraph that is one bold run (a label) takes it instead of the copy size
    let labelWord = '';
    if (rows['Label size']) {
      const x = { large: 1.75 }[rows['Label size'].toLowerCase()] || Number((rows['Label size'].match(/(\d+(?:\.\d+)?)\s*×/) || [])[1]);
      if (x) {
        const w = textSizeWord(x); labelWord = w.word; add({
          block: 'section', property: 'label size', before: rows['Label size'], after: `Text style ${w.after} on each label (a paragraph that is one bold run)`, rule: 'text-size', change: w.change === 'renamed' ? 'recarried' : w.change, delta: w.delta,
        });
      }
      delete rows['Label size'];
    }
    ['Headings', 'Text'].forEach((k) => {
      if (!rows[k]) return;
      const target = k === 'Headings' ? 'heading' : 'text';
      rows[k].split(',').map((s) => s.trim()).filter(Boolean).forEach((name) => {
        // (the same words as the inline markers)
        lineWords[target].push(`@${name}`);
      });
      add({
        block: 'section', property: k.toLowerCase(), before: rows[k], after: `Text style on each ${target === 'heading' ? 'heading' : 'paragraph'}`, rule: 'section-not-style', change: 'recarried',
      });
      delete rows[k];
    });
    // the section's blocks
    const blocks = [...section.querySelectorAll(':scope > div[class]')];
    const nth = (k) => { const m = k.match(/\((\d+)\)$/); return m ? Number(m[1]) - 1 : 0; };
    const blockFor = (k, names) => blocks.filter((b) => names.includes(b.className.split(' ')[0]))[nth(k)];
    Object.keys(rows).forEach((key) => {
      const base = key.replace(/\s*\(\d+\)$/, '');
      const value = rows[key];
      if (base === 'Column widths') {
        const b = blockFor(key, ['columns']);
        const w = value.split('/').map((x) => Number(x.replace('%', '').trim())).filter((x) => !Number.isNaN(x));
        if (b && w.length) {
          const r = columnLayout(w); b.classList.add(r.option); add({
            block: 'columns', property: 'column widths', before: value, after: r.after, rule: 'column-layout', change: r.change, delta: r.delta,
          });
        }
        delete rows[key];
      } else if (base === 'Grid') {
        const desk = (value.match(/desktop:\s*([\d,\s]+)/) || [])[1];
        const ws = desk ? desk.split(',').map((x) => Number(x.trim())).filter(Boolean) : [];
        const cards = blockFor(key, ['cards-corp']);
        if (cards && ws.length) {
          const r = perRow(Math.round(12 / ws[0])); ['two-up', 'three-up', 'five-up', 'six-up'].forEach((c) => cards.classList.remove(c)); cards.classList.add(r.option); add({
            block: 'cards-corp', property: 'cards per row', before: value, after: r.after, rule: 'cards-per-row', change: ws.every((x) => x === ws[0]) ? r.change : 'moved',
          });
        } else if (ws.length) {
          const cols = blockFor(key, ['columns']);
          if (cols) {
            const r = columnLayout(ws.map((x) => (x / 12) * 100)); cols.classList.add(r.option); add({
              block: 'columns', property: 'grid', before: value, after: r.after, rule: 'column-layout', change: r.change,
            });
          }
        }
        delete rows[key];
      } else if (base === 'Text box' && blocks[0]?.matches('.hero-corp.image-slide:not(.text-above)')) {
        const pos = { left: 5, right: 50, top: 15 };
        value.split(',').forEach((e) => { const m = e.trim().match(/^(top|left|right)\s+(\d+(?:\.\d+)?)%$/); if (m) pos[m[1]] = Number(m[2]); });
        const r = heroPosition(pos.left, pos.right, pos.top);
        blocks[0].classList.add(...r.options);
        add({
          block: 'hero-corp', property: 'headline position', before: `left ${pos.left}%, right ${pos.right}%, top ${pos.top}%`, after: r.after, rule: 'hero-position', change: r.change, delta: r.delta,
        });
        delete rows[key];
      } else if (base === 'Text box') {
        const b = blockFor(key, ['columns']) || blocks[0];
        const pads = [];
        value.split(';').forEach((part) => spacingEntries(part.replace(/^\s*column \d+:\s*/, '')).forEach((e) => {
          if (e.kind === 'margin') {
            add({
              block: b?.className.split(' ')[0] || 'section', property: `text box margin ${e.side}`, before: `${e.v}%`, after: 'the standard gap', rule: 'outer-spacing', change: Math.abs(e.v) <= 2 ? 'snapped' : 'moved', delta: `${Math.abs(e.v)} points`,
            });
          } else pads.push(e.v);
        }));
        if (pads.length && b) {
          const avg = pads.reduce((s, v) => s + v, 0) / pads.length;
          const r = spaceStep(avg);
          if (r.option) b.classList.add(r.option);
          add({
            block: b.className.split(' ')[0], property: 'text box padding', before: value, after: `space ${r.after}`, rule: 'inner-spacing', change: pads.every((v) => v === pads[0]) ? r.change : 'moved', delta: r.delta,
          });
        }
        delete rows[key];
      } else if (base === 'Cell colours') {
        const b = blockFor(key, ['columns']);
        const cells = value.split(',').map((e) => e.split(':').map((x) => x.trim())).filter((x) => x.length === 2);
        if (b && cells.length) {
          const colour = cells[0][1].toLowerCase().replace(/\s+/g, '-');
          const box = {
            'light-gray': 'box-gray', gray: 'box-pale-gray', silver: 'box-mid-gray', 'dark-gray': 'box-dark',
          }[colour] || `box-${colour}`;
          const n = b.querySelector(':scope > div')?.children.length || 2;
          const which = cells.length >= n ? 'box-all' : cells[0][0] === '1' ? 'box-first' : '';
          const same = cells.every((c) => c[1] === cells[0][1]);
          b.classList.add(box); if (which) b.classList.add(which);
          add({
            block: 'columns', property: 'cell colours', before: value, after: [box, which || '(last cell)'].join(', '), rule: 'box-colour', change: same && BLOCKS.columns.values.has(box) ? 'renamed' : 'moved',
          });
        }
        delete rows[key];
      } else if (base === 'Image borders') {
        const b = blockFor(key, ['columns', 'cards-corp']);
        const c = (value.split(',')[0].split(':')[1] || '').trim().toLowerCase();
        const opt = { black: 'image-border-black', teal: 'image-border-teal' }[c] || 'image-border';
        if (b) b.classList.add(opt);
        add({
          block: b?.className.split(' ')[0] || 'section', property: 'image borders', before: value, after: opt, rule: 'image-border', change: ['black', 'teal', 'grey', 'gray'].includes(c) ? 'renamed' : 'moved',
        });
        delete rows[key];
      }
    });
    // what is left of the rows: kept, listed
    Object.entries(rows).forEach(([k, v]) => {
      out[k] = v; add({
        block: 'section', property: k, before: v, after: `${k}: ${v} (kept: no rule)`, rule: 'unmapped', change: 'unmapped',
      });
    });
    // block options
    blocks.forEach((b) => {
      const name = b.className.split(' ')[0];
      if (name === 'section-metadata') return;
      // the product page hero: the image on the right, text below on phones → Page intro
      // (before the options: image-right is part of this layout, not an option of its own)
      if (name === 'hero-corp' && b.classList.contains('image-right')) {
        b.classList.remove('image-slide', 'image-right');
        b.classList.add('page-hero');
        add({
          block: 'hero-corp', property: 'layout', before: 'image-slide, image-right', after: 'page-hero (Page intro)', rule: 'block-option', change: 'renamed',
        });
      }
      b.className.split(/\s+/).slice(1).filter(Boolean).forEach((token) => {
        const r = blockOption(name, token, known);
        if (r.change === 'same') return;
        b.classList.remove(token);
        r.to.forEach((t) => b.classList.add(t));
        add({
          block: name, property: 'block option', before: token, after: r.after, rule: 'block-option', change: r.change,
        });
      });
    });
    // linked images: the 1:1 form writes them as a link whose title is the image address; the
    // standard writes the image on its line and the link alone on the next one, and the Columns
    // block's `media-pair` makes the image clickable
    section.querySelectorAll('a[title]').forEach((a) => {
      const img = a.getAttribute('title');
      if (!/^https:\/\/[^ ]+\/(is\/image|content\/dam)\/|\.(jpe?g|png|gif|webp|svg)(\?|$)/i.test(img)) return;
      const p = a.closest('p') || a;
      const label = a.textContent.trim();
      const pic = document.createElement('p');
      const ia = document.createElement('a');
      ia.setAttribute('href', img);
      ia.textContent = label;
      pic.append(ia);
      const link = document.createElement('p');
      const la = document.createElement('a');
      la.setAttribute('href', a.getAttribute('href'));
      la.textContent = label;
      link.append(la);
      p.replaceWith(pic, link);
      const block = pic.closest('div[class]');
      if (block?.className.split(' ')[0] === 'columns') block.classList.add('media-pair');
      add({
        where: label, block: block?.className.split(' ')[0] || 'section', property: 'linked image', before: 'a link with the image address in its title', after: 'the image, then its link on the next line (media-pair)', rule: 'linked-image', change: 'renamed',
      });
    });
    // Box lines inside cells: the box is dropped (the standard has boxes as Panel blocks or the
    // Columns cell box), its content stays
    section.querySelectorAll('p').forEach((p) => {
      const t = p.textContent.trim();
      if (/^Box(:| end$)/.test(t)) {
        add({
          where: t, near: nearLine(p), block: p.closest('div[class]')?.className.split(' ')[0] || 'section', property: 'box inside the text', before: t, after: 'no box (content kept)', rule: 'box-colour', change: 'moved',
        });
        p.remove();
      }
    });
    // blank lines: the standard gap
    section.querySelectorAll('p').forEach((p) => {
      if (p.textContent.trim() === ':blank-line:') {
        add({
          where: '(blank line)', near: nearLine(p), block: 'section', property: 'blank line', before: ':blank-line:', after: 'the standard gap', rule: 'spacing-words', change: 'dropped',
        }); p.remove();
      }
    });
    // the lines: their markers, with the section's text style (a Headings / Text row's style
    // names through the same rules as the markers)
    const words = (target) => lineWords[target].flatMap((w) => {
      if (!w.startsWith('@')) return [w];
      const r = styleWord(w.slice(1));
      return r?.word ? [r.word] : [];
    });
    section.querySelectorAll(LINES).forEach((line) => {
      if (line.parentElement.closest(LINES)) return;
      const isHeading = /^H\d$/.test(line.tagName);
      // (a label: the line's text is all inside one bold run)
      const strong = line.tagName === 'P' && line.querySelector('strong, b');
      const isLabel = labelWord && strong && strong.textContent.replace(/:[a-z][a-z0-9-]*:/gi, '').trim() === line.textContent.replace(/:[a-z][a-z0-9-]*:/gi, '').trim();
      if (isLabel) {
        convertLine(line, [...words('text'), labelWord], (c) => add({ block: line.closest('div[class]')?.className.split(' ')[0] || 'section', ...c }), { boldBody: bold.text, sectionFont: true });
        return;
      }
      const lw = [
        ...(isHeading ? words('heading') : words('text')),
        ...(line.tagName === 'H1' ? words('h1') : []),
        ...(['H2', 'H3'].includes(line.tagName) ? words('h2, h3') : []),
        ...(['P', 'LI'].includes(line.tagName) ? words('p, li') : []),
      ];
      convertLine(line, lw, (c) => add({ block: line.closest('div[class]')?.className.split(' ')[0] || 'section', ...c }), { boldBody: bold.text, sectionFont: true });
    });
    // block cells that hold text directly (no paragraph)
    section.querySelectorAll('div[class] > div > div').forEach((cell) => {
      if (cell.querySelector(LINES)) return;
      if (/:[a-z][a-z0-9-]*:/i.test(cell.textContent)) convertLine(cell, [], (c) => add({ block: cell.closest('div[class]')?.className.split(' ')[0] || 'section', ...c }));
    });
    if (styles.length) out.style = [...new Set(styles)].join(', ');
    writeMetadata(document, section, { ...(out.style ? { style: out.style } : {}), ...Object.fromEntries(Object.entries(out).filter(([k]) => k !== 'style')) });
  });
  // the page's template: the standard name where the standard has its own (the 1:1 import's
  // per-template rule sets are named <template>-engine)
  main.querySelectorAll('.metadata > div').forEach((row) => {
    const [k, v] = row.children;
    if (!k || !v || k.textContent.trim().toLowerCase() !== 'template') return;
    const from = v.textContent.trim();
    const to = TEMPLATES[from];
    if (to && to !== from) {
      v.textContent = to;
      crumbs.push({
        section: 0, block: 'metadata', where: '(page)', property: 'template', before: from, after: to, rule: 'template', change: 'renamed',
      });
    } else if (!to && !existsSync(join(REPO, 'templates', from))) {
      crumbs.push({
        section: 0, block: 'metadata', where: '(page)', property: 'template', before: from, after: `${from} (kept: the standard has no template of that name; the page has the site's own styles)`, rule: 'template', change: 'unmapped',
      });
    }
  });
  // links: /rs/ (the reference's fragments) → the standardised copies
  main.querySelectorAll('a[href^="/rs/"]').forEach((a) => {
    const to = `${STD_ROOT}${a.getAttribute('href').slice(3)}`;
    if (/\/fragments\//.test(a.getAttribute('href'))) fragments.add(a.getAttribute('href').slice(3).replace(/[?#].*$/, ''));
    if (a.textContent.trim() === a.getAttribute('href')) a.textContent = to;
    a.setAttribute('href', to);
  });
  // ids the server would derive from markers: dropped (it derives them again)
  main.querySelectorAll('[id]').forEach((e) => { if (/^h\d$/i.test(e.tagName)) e.removeAttribute('id'); });
  return { html: main.innerHTML, crumbs };
}

/* ---------- run ---------- */
if (OUT && PAGES.length) {
  const todo = [...PAGES];
  const uses = new Map();
  const done = new Set();
  const summary = [];
  while (todo.length) {
    const path = todo.shift();
    if (done.has(path)) continue;
    done.add(path);
    const file = join(RS, `${path.endsWith('/') ? `${path}index` : path}.plain.html`);
    if (!existsSync(file)) { console.log(`missing: ${file}`); continue; }
    const fragments = new Set();
    const { html, crumbs } = standardise(path, readFileSync(file, 'utf8'), fragments);
    const target = join(OUT, `${STD_ROOT}${path}.plain.html`);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, html);
    const bc = join(OUT, 'breadcrumbs', `${path}.json`);
    mkdirSync(dirname(bc), { recursive: true });
    writeFileSync(bc, JSON.stringify({
      page: path, std: `${STD_ROOT}${path}`, reference: `/rs${path}`, made: new Date().toISOString(), breadcrumbs: crumbs,
    }, null, 1));
    fragments.forEach((f) => todo.push(f));
    uses.set(path, { crumbs, fragments: [...fragments], anchors: sectionAnchors(html) });
    const by = crumbs.reduce((m, c) => { m[c.change] = (m[c.change] || 0) + 1; return m; }, {});
    summary.push({ path, ...by });
    console.log(`${path}: ${crumbs.length} breadcrumbs ${JSON.stringify(by)}`);
  }
  // for the review: per page its breadcrumbs and those of every fragment it uses (tagged with the
  // fragment), <out>/review<page>.json (tools/review/std/breadcrumbs/ on the branch)
  // Each breadcrumb gets where its section is on the page, or page: true for a page-wide one (the
  // template): anchor, the section's first line there (a section that only holds a fragment is
  // drawn as the fragment's sections), else anchorImage, its first image's file; a section that
  // shows nothing (a spacer, blank lines) is the gap before the next one (gap: true)
  const anchorOf = (doc, si, depth = 0) => {
    const list = uses.get(doc)?.anchors || [];
    const a = list[si - 1];
    if (!a || depth > 4) return {};
    if (a.text) return { anchor: a.text };
    if (a.image) return { anchorImage: a.image };
    if (a.fragment) return anchorOf(a.fragment, 1, depth + 1);
    const next = si < list.length ? anchorOf(doc, si + 1, depth + 1) : {};
    if (Object.keys(next).length) return { ...next, gap: true };
    // (the last one: the gap after the one before)
    const before = si > 1 && !depth ? anchorOf(doc, si - 1, depth + 1) : {};
    return Object.keys(before).length ? { ...before, gap: true } : {};
  };
  const located = (c, doc) => (c.where === '(page)' ? { ...c, page: true } : { ...c, ...anchorOf(doc, c.section) });
  PAGES.forEach((page) => {
    const all = [];
    const seen = new Set();
    const visit = (p, doc) => {
      if (seen.has(p) || !uses.has(p)) return;
      seen.add(p);
      uses.get(p).crumbs.forEach((c) => all.push(located(doc ? { ...c, fragment: p } : c, p)));
      uses.get(p).fragments.forEach((f) => visit(f, true));
    };
    visit(page, false);
    const file = join(OUT, 'review', `${page}.json`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify({ page, std: `${STD_ROOT}${page}`, reference: `/rs${page}`, breadcrumbs: all }));
  });
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, 'summary.json'), JSON.stringify(summary, null, 1));
}
