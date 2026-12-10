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

const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();

/** the element of the page a breadcrumb is about: the smallest one holding its text */
function elementFor(doc, crumb) {
  const key = norm(crumb.where).replace(/\(section\)|\(page\)|\(blank line\)/, '').slice(0, 40);
  if (!key) return null;
  const all = [...doc.querySelectorAll('main h1, main h2, main h3, main h4, main h5, main h6, main p, main li, main .section, main [class] > div > div')];
  const hits = all.filter((e) => norm(e.textContent).includes(key));
  return hits.sort((a, b) => a.textContent.length - b.textContent.length)[0] || null;
}

const PIN_STYLE = `
  .std-crumb-pin { position: absolute; z-index: 50; display: grid; place-items: center; min-inline-size: 22px; block-size: 22px;
    padding: 0 5px; border: 2px solid #fff; border-radius: 11px; background: #6e2bd9; color: #fff;
    font: 700 12px/1 system-ui, sans-serif; box-shadow: 0 1px 4px rgb(0 0 0 / 45%); cursor: pointer; transform: scale(var(--rv-unscale, 1)); transform-origin: 0 0; }
  .std-crumb-pin.std-sel { background: #ffb500; color: #000; }
  .std-crumb-hl { outline: 3px solid #6e2bd9 !important; outline-offset: 3px; }`;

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
    doc.querySelectorAll('.std-crumb-pin').forEach((p) => p.classList.toggle('std-sel', Number(p.dataset.n) === i + 1));
    const { target } = items[i];
    if (target) {
      target.classList.add('std-crumb-hl');
      target.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    items[i].li.scrollIntoView({ block: 'nearest' });
  };
  crumbs.forEach((c, i) => {
    const target = elementFor(doc, c);
    if (target) {
      const r = target.getBoundingClientRect();
      const pin = doc.createElement('span');
      pin.className = 'std-crumb-pin';
      pin.dataset.n = String(i + 1);
      pin.textContent = String(i + 1);
      pin.title = `${c.property}: ${c.before} → ${c.after}`;
      pin.style.left = `${Math.max(0, r.right + doc.defaultView.scrollX - 26)}px`;
      pin.style.top = `${Math.max(0, r.top + doc.defaultView.scrollY - 8)}px`;
      pin.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); select(i); });
      doc.body.append(pin);
    }
    const li = el(
      'li',
      { class: `rv-std-item rv-std-${c.change}`, tabindex: '0', title: c.rule ? `Rule: ${c.rule}` : '' },
      el('span', { class: 'rv-std-n' }, String(i + 1)),
      el(
        'span',
        { class: 'rv-std-text' },
        el('b', {}, c.property),
        ` ${c.before} → ${c.after}`,
        el('span', { class: 'rv-std-meta' }, `${CHANGE_WORDS[c.change] || c.change}${c.delta ? `, ${c.delta}` : ''}${target ? '' : ' · not found on the page'}`),
      ),
    );
    li.addEventListener('click', () => select(i));
    li.addEventListener('keydown', (e) => { if (e.key === 'Enter') select(i); });
    items.push({ li, target });
  });
  list.replaceChildren(...items.map((it) => it.li));
  if (!crumbs.length) list.replaceChildren(el('li', { class: 'rv-std-none' }, 'No breadcrumbs for this page: it was not standardised yet, or nothing changed that shows.'));
}

/** hides the breadcrumbs (another layer) */
export function hideCrumbs(box, doc) {
  box.hidden = true;
  doc?.querySelectorAll('.std-crumb-pin').forEach((p) => p.remove());
}
