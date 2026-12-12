/*
 * The std-layer in the review (10 Dec 2026; Stage only, for now). The migrated side shows one of:
 *   Migrated      the page at its final path, as migrated (the review's usual page)
 *   1:1           its 1:1 reference: the import's exact copy of the source page (/rs/…)
 *   Standardised  its standardised copy (/us/en/drafts/std/…), made from the 1:1 page by the
 *                 standardisation pass (tools/std-pass), with a breadcrumb for every value the
 *                 pass changed: listed in the right panel and pinned on the page.
 * So a difference between the source and the 1:1 page is a migration matter, one between the
 * 1:1 page and the standardised copy is the standardisation, and the breadcrumbs say which rule
 * made it. The breadcrumbs: tools/review/std/breadcrumbs/<page>.json (the page's and its
 * fragments', written next to the pass's output).
 */
import { REVIEW } from './config.js';

/** the layers are offered only against the Stage backend (test data) */
export const ON = REVIEW.backendEnv === 'stage';

export const LAYERS = [
  { id: 'migrated', label: 'Migrated', title: 'The page as migrated, at its final path' },
  { id: 'rs', label: '1:1', title: 'The 1:1 reference: the import\'s exact copy of the source page (/rs)' },
  { id: 'std', label: 'Standardised', title: 'The standardised copy, made from the 1:1 page; what changed is pinned on the page and listed on the right' },
];
const STD_ROOT = '/us/en/drafts/std';
// what the review lists: the changes that can show (renames and the same look set another way
// stay in the file)
const VISIBLE = ['snapped', 'moved', 'dropped', 'unmapped'];
const CHANGE_WORDS = {
  snapped: 'snapped (close)', moved: 'moved', dropped: 'dropped', unmapped: 'no rule yet', recarried: 'set another way', renamed: 'renamed',
};

/** the layer a page address asks for */
export const layerOf = (value) => (ON && LAYERS.some((l) => l.id === value) ? value : 'migrated');

/**
 * Where a page is on a layer.
 * @param {string} layer The layer
 * @param {string} base The review's own prefix (the migrated page)
 * @param {string} content The workspace preview's content prefix ('' on the site)
 */
export function prefixOf(layer, base, content) {
  if (layer === 'rs') return `${content}/rs`;
  if (layer === 'std') return `${content}${STD_ROOT}`;
  return base;
}
export const labelOf = (layer) => LAYERS.find((l) => l.id === layer)?.label || LAYERS[0].label;

/** the breadcrumbs of a page (its own and its fragments'), or [] */
export async function breadcrumbsOf(page) {
  try {
    const r = await fetch(`${window.hlx?.codeBasePath || ''}/tools/review/std/breadcrumbs${page}.json`);
    if (!r.ok) return [];
    const j = await r.json();
    return (j.breadcrumbs || []).filter((c) => VISIBLE.includes(c.change));
  } catch (e) {
    return [];
  }
}

// (texts compared without spaces or markers: the document's lines are joined with spaces, the
// page's elements often without)
const squash = (s) => String(s || '').replace(/:[a-z][a-z0-9-]*:/gi, '').replace(/[\s\u200b]+/g, '').toLowerCase();
const CANDIDATES = 'h1, h2, h3, h4, h5, h6, p, li, td, th, a, .section, .block, [class] > div > div';
// (what is written in a section's metadata, or a fragment's address: not on the page)
const NOT_SHOWN = /^\((section|page|blank line)\)$|^Box(:| end$)|^\/(rs|us)\/\S*\/fragments\//;

/**
 * The element in scope holding a text: in the block named first, then its text over an image's
 * alt text, the same text over a longer one holding it, then the smallest.
 */
function byText(scope, text, block = '') {
  const full = squash(text);
  const key = full.slice(0, 40);
  if (!scope || key.length < 2) return null;
  const inBlock = (e) => (block && !['section', 'metadata'].includes(block) && e.closest(`.${CSS.escape(block)}`) ? 0 : 1);
  const hits = [...scope.querySelectorAll(CANDIDATES)].map((e) => {
    const own = squash(e.textContent);
    const alts = squash([...e.querySelectorAll('img[alt]')].map((i) => i.alt).join(' '));
    if (!own.includes(key) && !alts.includes(key)) return null;
    const ownHit = own.includes(key);
    const held = ownHit ? own : alts;
    return { e, rank: [inBlock(e), ownHit ? 0 : 1, held === full ? 0 : 1, held.length] };
  }).filter(Boolean);
  hits.sort((a, b) => a.rank.reduce((d, v, i) => d || v - b.rank[i], 0));
  return hits[0]?.e || null;
}

/** the section of the page a breadcrumb's anchor names (the pass's anchor or anchorImage) */
function sectionFor(main, crumb) {
  if (crumb.anchor) {
    // (the anchor is the section's first line: the section whose text starts with it, the
    // innermost one; else one holding it)
    const key = squash(crumb.anchor).slice(0, 40);
    const starts = [...main.querySelectorAll('.section')].filter((s) => squash(s.textContent).startsWith(key));
    return starts.find((s) => !starts.some((o) => o !== s && s.contains(o)))
      || byText(main, crumb.anchor)?.closest('.section') || null;
  }
  if (crumb.anchorImage) {
    // (the media file's name, in an image's, a video's or its poster's address)
    const name = crumb.anchorImage.replace(/\.[a-z]+$/i, '').toLowerCase();
    const decoded = (v) => {
      try {
        return decodeURIComponent(String(v || '')).toLowerCase();
      } catch (e) {
        return String(v || '').toLowerCase();
      }
    };
    // (a video that loads when played has its address in data-src; its name is its label)
    const addresses = (e) => ['currentSrc', 'src', 'poster', 'srcset', 'href', 'data-src', 'aria-label']
      .map((k) => decoded(e[k] || e.getAttribute(k)));
    const media = [...main.querySelectorAll('img, video, source, iframe, a[href]')]
      .find((e) => addresses(e).some((v) => v.includes(name)));
    return media?.closest('.section') || null;
  }
  return null;
}

// what a breadcrumb's property is about: a section's own settings (spacing, style, widths,
// blank lines, the section-wide text sizes) and a block's (its grid, text box, options, headline
// position); the rest is about a line (its text size, colour, alignment, its box)
const SECTION_WIDE = /^(blank lines|columns?|margin|padding|section style|side-by-side widths|pieces per column|copy size|label size|headings|text|heading size)\b/i;
const BLOCK_WIDE = /^(grid|text box|cards per row|block option|headline position|column widths|cell colours|image borders)\b/i;

/**
 * Where a breadcrumb is on the page: { target, how } with how one of
 *   element  the element it is about (its text, in its section)
 *   block    the block it is about, in its section (its own text isn't on the page)
 *   section  its section (a section's setting)
 *   gap      the gap before the section (a section that shows nothing: a spacer, blank lines)
 *   page     the whole page (the template): no element
 * and hidden: true when that element doesn't show at this width (the nearest one that does).
 */
export function locate(doc, crumb) {
  const main = doc.querySelector('main');
  if (!main) return { target: null, how: null };
  if (crumb.page) return { target: null, how: 'page' };
  const section = sectionFor(main, crumb);
  const scope = section || main;
  let target = null;
  let how = null;
  const own = [crumb.where, crumb.near].filter((t) => t && !NOT_SHOWN.test(t));
  const named = crumb.block && !['section', 'metadata'].includes(crumb.block);
  const property = String(crumb.property || '');
  // (a section's own setting: the section, not the line it is named by; a block's setting: the
  // block, not the line it is named by)
  const sectionWide = !named && SECTION_WIDE.test(property);
  const blockWide = named && BLOCK_WIDE.test(property);
  if (!sectionWide) {
    own.some((t) => { target = byText(scope, t, crumb.block); return target; });
    if (target) how = 'element';
    if (target && blockWide) {
      target = target.closest(`.${CSS.escape(crumb.block)}`) || target;
      how = 'block';
    }
  }
  if (!target && section && named) {
    target = section.querySelector(`.${CSS.escape(crumb.block)}`);
    if (target) how = 'block';
  }
  if (!target && section) {
    target = section;
    how = crumb.gap ? 'gap' : 'section';
  }
  if (!target) return { target: null, how: null };
  // (in a closed tab, an accordion, or not shown at this width: the nearest one that shows)
  let shownAt = target;
  while (shownAt && shownAt !== main && !shownAt.getClientRects().length) {
    shownAt = shownAt.parentElement;
  }
  return { target: shownAt || target, how, hidden: shownAt !== target };
}

// what a breadcrumb is about, in the list: the section, the block (by its authoring name) or the
// line, before its property ("Section · margin bottom", "Hero · headline position")
const BLOCK_NAMES = {
  columns: 'Columns',
  'hero-corp': 'Hero',
  statistics: 'Statistics',
  'cards-corp': 'Cards',
  panel: 'Panel',
  video: 'Video',
  widget: 'Widget',
  metadata: 'Page',
  tabs: 'Tabs',
  accordion: 'Accordion',
  table: 'Table',
};
function subjectOf(c, how) {
  const property = String(c.property || '');
  if (c.page || c.block === 'metadata') return `Page · ${property}`;
  const named = c.block && c.block !== 'section';
  if (!named && (how === 'section' || how === 'gap' || SECTION_WIDE.test(property))) return `Section · ${property}`;
  if (named) return `${BLOCK_NAMES[c.block] || c.block} · ${property}`;
  return `Line · ${property}`;
}

const WHERE_WORDS = {
  block: ' · its block', section: ' · its section', gap: ' · the gap before this section', page: ' · the whole page',
};

// (a pin sits in its element's top-right corner and grows inwards: the frame is scaled down in
// the side view, --rv-unscale keeps the pin readable)
const PIN_STYLE = `
  .std-crumb-pin { position: absolute; z-index: 50; display: flex; gap: 4px; align-items: center; min-inline-size: 22px; block-size: 22px;
    padding: 0 6px; border: 2px solid #fff; border-radius: 11px; background: #6e2bd9; color: #fff; white-space: nowrap;
    font: 700 12px/1 system-ui, sans-serif; box-shadow: 0 1px 4px rgb(0 0 0 / 45%); cursor: pointer;
    transform: translateX(-100%) scale(var(--rv-unscale, 1)); transform-origin: 100% 0; }
  .std-crumb-pin span { cursor: pointer; }
  .std-crumb-pin span.std-sel { color: #000; background: #ffb500; border-radius: 6px; padding: 0 3px; }
  .std-crumb-hl { outline: 3px solid #6e2bd9 !important; outline-offset: 3px; }`;

/** places the pins at their elements' top-right corners (again when the page moves) */
function placePins(doc, pins) {
  const win = doc.defaultView;
  if (!win) return;
  const width = doc.documentElement.clientWidth;
  const taken = [];
  pins.forEach(({ pin, target }) => {
    const r = target.getBoundingClientRect();
    pin.hidden = !target.getClientRects().length;
    let left = Math.min(width - 2, Math.max(30, r.right - 4)) + win.scrollX;
    pin.style.left = `${left}px`;
    pin.style.top = `${Math.max(0, r.top + win.scrollY + 4)}px`;
    if (pin.hidden) return;
    // (elements sharing a corner, e.g. a section and the block at its top: side by side)
    const covers = (a) => (t) => a.left < t.right && t.left < a.right
      && a.top < t.bottom && t.top < a.bottom;
    let box = pin.getBoundingClientRect();
    let hit = taken.find(covers(box));
    for (let i = 0; hit && i < 20; i += 1) {
      left -= box.right - hit.left + 4;
      pin.style.left = `${left}px`;
      box = pin.getBoundingClientRect();
      hit = taken.find(covers(box));
    }
    taken.push(box);
  });
}

/**
 * Shows a page's breadcrumbs: pins on the standardised page (its frame's document) and the list
 * in the box given.
 * @param {Element} box The right panel's box for them
 * @param {Document} doc The standardised page's document
 * @param {object[]} crumbs The breadcrumbs
 * @param {Function} el The review's element helper
 */
export function showCrumbs(box, doc, crumbs, el) {
  box.hidden = false;
  const list = box.querySelector('.rv-std-list');
  box.querySelector('.rv-std-count').textContent = crumbs.length ? `(${crumbs.length})` : '';
  doc.querySelectorAll('.std-crumb-pin').forEach((p) => p.remove());
  if (!doc.getElementById('std-crumb-style')) {
    const s = doc.createElement('style');
    s.id = 'std-crumb-style';
    s.textContent = PIN_STYLE;
    doc.head.append(s);
  }
  const items = [];
  const select = (i) => {
    items.forEach((it, j) => it.li.classList.toggle('rv-std-sel', i === j));
    doc.querySelectorAll('.std-crumb-hl').forEach((e) => e.classList.remove('std-crumb-hl'));
    doc.querySelectorAll('.std-crumb-pin span').forEach((n) => n.classList.toggle('std-sel', Number(n.dataset.n) === i + 1));
    const { target, how } = items[i];
    if (how === 'page') doc.defaultView.scrollTo({ top: 0, behavior: 'smooth' });
    if (target) {
      target.classList.add('std-crumb-hl');
      target.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    items[i].li.scrollIntoView({ block: 'nearest' });
  };
  // one pin per element, with the numbers of all its breadcrumbs
  const pins = new Map();
  crumbs.forEach((c, i) => {
    const { target, how, hidden } = locate(doc, c);
    if (target) {
      let entry = pins.get(target);
      if (!entry) {
        const pin = doc.createElement('span');
        pin.className = 'std-crumb-pin';
        doc.body.append(pin);
        entry = { pin, target };
        pins.set(target, entry);
      }
      const n = doc.createElement('span');
      n.dataset.n = String(i + 1);
      n.textContent = String(i + 1);
      n.title = `${c.property}: ${c.before} → ${c.after}`;
      n.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); select(i); });
      entry.pin.append(n);
    }
    const li = el(
      'li',
      { class: `rv-std-item rv-std-${c.change}`, tabindex: '0', title: c.rule ? `Rule: ${c.rule}` : '' },
      el('span', { class: 'rv-std-n' }, String(i + 1)),
      el(
        'span',
        { class: 'rv-std-text' },
        el('b', {}, subjectOf(c, how)),
        ` ${c.before} → ${c.after}`,
        el('span', { class: 'rv-std-meta' }, `${CHANGE_WORDS[c.change] || c.change}${c.delta ? `, ${c.delta}` : ''}${how ? WHERE_WORDS[how] || '' : ' · not found on the page'}${hidden ? ' (hidden at this width: shown where it would be)' : ''}`),
      ),
    );
    li.addEventListener('click', () => select(i));
    li.addEventListener('keydown', (e) => { if (e.key === 'Enter') select(i); });
    items.push({ li, target, how });
  });
  // (kept on their elements while the page moves: late images, carousels, a resize)
  const placed = [...pins.values()];
  const place = () => placePins(doc, placed);
  place();
  doc.stdCrumbsObserver?.disconnect();
  if (doc.defaultView?.ResizeObserver) {
    doc.stdCrumbsObserver = new doc.defaultView.ResizeObserver(place);
    doc.stdCrumbsObserver.observe(doc.body);
  }
  list.replaceChildren(...items.map((it) => it.li));
  if (!crumbs.length) list.replaceChildren(el('li', { class: 'rv-std-none' }, 'No breadcrumbs for this page: it was not standardised yet, or nothing changed that shows.'));
}

/**
 * Waits until the page has settled: every section loaded (fragments and late blocks included),
 * at most 20 s.
 * @param {Document} doc The page's document
 */
export async function settled(doc) {
  const until = Date.now() + 20000;
  const ready = () => {
    const sections = [...doc.querySelectorAll('main .section')];
    return sections.length && sections.every((s) => !s.dataset.sectionStatus || s.dataset.sectionStatus === 'loaded')
      && ![...doc.querySelectorAll('main .block')].some((b) => b.dataset.blockStatus && b.dataset.blockStatus !== 'loaded');
  };
  await new Promise((resolve) => {
    const check = () => {
      if (Date.now() >= until || !doc.defaultView || ready()) resolve();
      else setTimeout(check, 250);
    };
    check();
  });
  await new Promise((r) => { setTimeout(r, 600); });
}

/** hides the breadcrumbs (another layer) */
export function hideCrumbs(box, doc) {
  box.hidden = true;
  doc?.stdCrumbsObserver?.disconnect();
  doc?.querySelectorAll('.std-crumb-pin').forEach((p) => p.remove());
}
