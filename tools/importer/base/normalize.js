/* global WebImporter */
/*
 * Final pass over every `base` page: one H1, no nested bold/italic/underline (DA turns them
 * into literal underscores) and no text that cannot wrap (underscore rules, long runs of
 * non-breaking spaces), which scrolls the page sideways on phones.
 */
import { parseMarker } from '../../../scripts/span-markers.js';
import { bannerHeadings, dropFontWords, serifFixes } from './banners.js';

const NBSP = '\u00a0';
const MAX_NBSP_RUN = 30;
const HEADING = 'h1, h2, h3, h4, h5, h6';

const key = (s) => (s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const inTable = (el) => !!el.closest('table');

function retag(el, tag, document) {
  const next = document.createElement(tag);
  [...el.attributes].forEach((a) => next.setAttribute(a.name, a.value));
  next.append(...el.childNodes);
  el.replaceWith(next);
  return next;
}

// <strong>A <em><strong>B</strong></em></strong> → <strong>A <em>B</em></strong>
function unwrapNested(main) {
  ['strong', 'em', 'u'].forEach((tag) => {
    let inner = main.querySelector(`${tag} ${tag}`);
    while (inner) {
      inner.replaceWith(...inner.childNodes);
      inner = main.querySelector(`${tag} ${tag}`);
    }
  });
}

function breakableText(main, document) {
  const walker = document.createTreeWalker(main, 4);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((node) => {
    if (!node.nodeValue.includes(NBSP)) return;
    node.nodeValue = node.nodeValue.replace(/[^ \t\r\n]+/g, (run) => (
      run.length > MAX_NBSP_RUN ? run.replaceAll(NBSP, ' ') : run));
  });
}

// A line of underscores is the source's decorative rule: it becomes the underline of the
// heading above it (a heading with Underline gets a bottom border).
function underscoreRules(main, document) {
  main.querySelectorAll(`${HEADING}, p`).forEach((el) => {
    if (inTable(el) || !/^_{5,}$/.test(el.textContent.replace(/\s/g, ''))) return;
    const title = el.previousElementSibling;
    if (title?.matches(HEADING) && !title.querySelector('u')) {
      const u = document.createElement('u');
      u.append(...title.childNodes);
      title.append(u);
    }
    el.remove();
  });
}

function heroHeadline(main) {
  const hero = [...main.querySelectorAll('table')]
    .find((t) => /^Hero Corp/i.test((t.querySelector('th') || t.querySelector('td'))?.textContent.trim()));
  return hero && [...hero.querySelectorAll('p, li')].find((p) => p.textContent.trim());
}

// a hero headline authored as a one-item list becomes the heading itself
function asHeading(el, document) {
  const list = el.parentElement;
  if (el.tagName === 'LI' && list.children.length === 1 && /^[OU]L$/.test(list.tagName)) {
    const h1 = document.createElement('h1');
    h1.append(...el.childNodes);
    list.replaceWith(h1);
    return h1;
  }
  return retag(el, 'h1', document);
}

// the first H2, when no text or other heading comes before it
function topHeading(main) {
  const h2 = main.querySelector('h2');
  const before = h2 && [...main.querySelectorAll('p, li, h1, h3, h4, h5, h6')]
    .some((n) => h2.compareDocumentPosition(n) === Node.DOCUMENT_POSITION_PRECEDING);
  return before ? null : h2;
}

// A title kept as the page's first paragraph: the paragraph is the page title, or opens with
// the title in bold on its own line, followed by the intro (which stays a paragraph).
function openingTitle(main, document, title) {
  const first = [...main.querySelectorAll('p, li, h2, h3, h4, h5, h6')].find((el) => el.textContent.trim());
  if (first?.tagName !== 'P') return null;
  if (key(first.textContent) === key(title)) return first;
  const bold = first.firstElementChild;
  if (bold?.tagName !== 'STRONG' || bold.nextElementSibling?.tagName !== 'BR') return null;
  const h1 = document.createElement('h1');
  h1.append(...bold.childNodes);
  bold.nextElementSibling.remove();
  bold.remove();
  first.before(h1);
  return h1;
}

/**
 * Leaves exactly one H1: the one the source has, else (when `promote`) its hero or first headline.
 * @returns {{ chosen: string, count: number }} text of the H1 and the source's H1 count
 */
function oneHeading(main, document, sourceH1, promote) {
  let h1s = [...main.querySelectorAll('h1')];
  if (!h1s.length && (sourceH1.length || promote)) {
    const wanted = sourceH1.map(key).filter(Boolean);
    const matches = (el) => wanted.includes(key(el.textContent));
    const title = document.title.replace(/\s*\|\s*Stryker\s*$/i, '');
    const candidate = [...main.querySelectorAll('p, h2, h3, h4, h5, h6')].find(matches)
      || heroHeadline(main)
      || (sourceH1.length ? main.querySelector('h2') : topHeading(main))
      || (promote && openingTitle(main, document, title));
    if (candidate) h1s = [candidate.tagName === 'H1' ? candidate : asHeading(candidate, document)];
  }
  h1s.slice(1).forEach((h) => retag(h, 'h2', document));
  return { chosen: h1s[0]?.textContent.replace(/\s+/g, ' ').trim() || '', count: sourceH1.length };
}

// A link that stops inside a word (stryker.com's "<a>Workplace communication</a>s") takes the rest
// of the word, so the whole word is the link.
function wholeWordLinks(main, document) {
  main.querySelectorAll('a[href]').forEach((a) => {
    const next = a.nextSibling;
    if (!next || next.nodeType !== 3 || !/^[a-z]/i.test(next.nodeValue) || !/[a-z]$/i.test(a.textContent)) return;
    const rest = next.nodeValue.match(/^[a-z]+/i)[0];
    const walker = document.createTreeWalker(a, 4);
    let last = null;
    while (walker.nextNode()) last = walker.currentNode;
    if (!last) return;
    last.nodeValue += rest;
    next.nodeValue = next.nodeValue.slice(rest.length);
  });
}

// The intro line under a title that opens the countries section (LINNC: "This page is intended for
// healthcare professionals in the following countries:") belongs with the list it introduces: it
// moves below the section break, above the block.
function introToList(main) {
  main.querySelectorAll('h1').forEach((h1) => {
    const intro = [];
    let node = h1.nextElementSibling;
    while (node && node.tagName === 'P') {
      intro.push(node);
      node = node.nextElementSibling;
    }
    if (!intro.length || !node || node.tagName !== 'HR') return;
    const list = node.nextElementSibling;
    if (!list || !list.matches('table') || !/^(columns|cards)/i.test(list.textContent.trim())) return;
    intro.forEach((p) => list.before(p));
  });
}

// Adjacent bold runs a non-breaking space apart become one bold run, so a line like
// "CHINESE | 中国 | 中國" keeps its links inside a single bold element.
function mergeBoldRuns(main, document) {
  main.querySelectorAll('strong').forEach((strong) => {
    if (!strong.isConnected) return;
    let gap = strong.nextSibling;
    while (gap) {
      const spacer = gap.nodeType === 3 && /^[\s\u00a0]+$/.test(gap.nodeValue);
      const next = spacer ? gap.nextSibling : gap;
      if (next?.nodeType !== 1 || next.tagName !== 'STRONG' || !(strong.querySelector('a') || next.querySelector('a'))) break;
      const text = document.createTextNode(spacer ? ' ' : '');
      strong.append(text, ...next.childNodes);
      if (spacer) gap.remove();
      next.remove();
      gap = strong.nextSibling;
    }
  });
}

// ":end:" directly followed by ":" ends a marker with its colon pulled into the text
// (":end::") — the colon belongs inside the marker
function strayMarkerColons(main, document) {
  // the marker end and the colon can be separate adjacent text nodes
  main.normalize();
  const walker = document.createTreeWalker(main, 4);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((node) => {
    node.nodeValue = node.nodeValue.replace(/:end::(?![a-z0-9-]+:)/g, '::end:');
  });
}

// An embed placeholder line is its own section with the standard gold box, so it is easy to notice
function placeholderSections(main, document) {
  [...main.children].forEach((p) => {
    if (p.tagName !== 'P' || !/^Embedded form placeholder:/.test(p.textContent.trim())) return;
    const hr = () => document.createElement('hr');
    if (p.previousElementSibling && p.previousElementSibling.tagName !== 'HR') p.before(hr());
    const meta = WebImporter.Blocks.createBlock(document, { name: 'Section Metadata', cells: { style: 'box-gold' } });
    p.after(meta);
    if (meta.nextElementSibling && meta.nextElementSibling.tagName !== 'HR') meta.after(hr());
  });
}

const MARKER = /:(start-[a-z0-9-]+|end):/g;

const BLOCKS = 'p, li, h1, h2, h3, h4, h5, h6, td, th';
const SERIF = /-serif(?=-|$)/;
// the options a marker's words make in the runtime grammar, as a sorted list to compare
const optionsOf = (words) => {
  const { classes, spacing } = parseMarker(words.join('-'));
  return [...classes, ...spacing.map((pair) => pair.join(':'))].sort();
};
const sameList = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// EDS turns ":name:" into a marker only when its digits end the name
const digitsLast = (words) => [...words.filter((w) => !/\d/.test(w)), ...words.filter((w) => /\d/.test(w))];
const permutations = (list) => (list.length < 2 ? [list] : list.flatMap((item, i) => permutations(
  [...list.slice(0, i), ...list.slice(i + 1)],
).map((rest) => [item, ...rest])));
const MAX_GROUPS = 4;
const MAX_WORDS = 6;

// The marker words that reopen around a bold run, as a list of markers (each a list of words), or
// null when no spelling keeps the options. Each open marker loses its font word; the options the
// runtime grammar reads from what is left must be exactly the options the marker had, minus the
// font (joined words can spell another option: "light" + "gray", "box-dark" + "gold", "pl" + "xl").
// The surviving markers join into one when the grammar reads the join as the same options (the
// orders of up to four markers are tried), else each reopens on its own.
function survivingMarkers(outer) {
  const wanted = [];
  const parts = [];
  const ok = outer.every((name) => {
    const words = name.split('-').slice(1);
    const rest = words.filter((w) => w !== 'serif');
    const target = optionsOf(words).filter((o) => o !== 'ts-serif');
    wanted.push(...target);
    if (!rest.length) return true;
    const spellings = [rest, ...(rest.length <= MAX_WORDS ? permutations(rest) : [])].map(digitsLast);
    const spelled = spellings.find((w) => sameList(optionsOf(w), target));
    if (spelled) parts.push(spelled);
    return !!spelled;
  });
  if (!ok) return null;
  if (parts.length < 2) return parts;
  const first = [...parts.filter((g) => !g.includes('box')), ...parts.filter((g) => g.includes('box'))];
  const orders = [first, ...(parts.length <= MAX_GROUPS ? permutations(parts) : [])];
  const joined = orders.map((order) => digitsLast(order.flat()))
    .find((words) => sameList(optionsOf(words), wanted.sort()));
  return joined ? [joined] : parts;
}

// Bold inside a serif Text style is the source's Futura bold: every marker open around a bold run
// closes before it and reopens after it as one marker of the surviving colour and size
// words. Markers can nest (":start-serif::start-xxxxl:") and the bold run can sit inside other
// inline elements (<sub><strong>).
export function boldOutOfSerif(main, document) {
  const reopen = (names) => names.map((n) => `:${n}:`).join('');
  const closeAll = (names) => ':end:'.repeat(names.length);
  const track = (stack, value) => {
    [...value.matchAll(MARKER)].forEach(([, name]) => {
      if (name === 'end') stack.pop();
      else stack.push(name);
    });
  };
  const walk = (parent, stack) => {
    [...parent.childNodes].forEach((node) => {
      if (node.nodeType === 3) {
        track(stack, node.nodeValue);
        return;
      }
      if (node.nodeType !== 1 || node.matches(BLOCKS)) return;
      if (!/^(STRONG|B)$/.test(node.tagName)) {
        walk(node, stack);
        return;
      }
      const outer = [...stack];
      const inner = [...stack];
      const walker = document.createTreeWalker(node, 4);
      while (walker.nextNode()) track(inner, walker.currentNode.nodeValue);
      if (!outer.some((n) => SERIF.test(n)) || inner.length !== outer.length) {
        stack.splice(0, stack.length, ...inner);
        return;
      }
      // the surviving size / colour words reopen as the options they stood for; the bold run itself
      // brings Futura. When no spelling keeps the options the bold run stays as it is.
      const parts = survivingMarkers(outer);
      if (!parts) {
        stack.splice(0, stack.length, ...inner);
        return;
      }
      const bold = parts.map((words) => `start-${words.join('-')}`);
      node.before(document.createTextNode(closeAll(outer) + reopen(bold)));
      node.after(document.createTextNode(closeAll(bold) + reopen(outer)));
    });
  };
  main.querySelectorAll(BLOCKS).forEach((el) => {
    walk(el, []);
    // a marker that opens and closes with nothing between (the bold run came first or last) goes
    el.normalize();
    const empty = /:start-[a-z0-9-]+::end:/;
    const clean = (parent) => [...parent.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        let value = n.nodeValue;
        while (empty.test(value)) value = value.replace(empty, '');
        n.nodeValue = value;
      }
      else if (n.nodeType === 1 && !n.matches(BLOCKS)) clean(n);
    });
    clean(el);
  });
}

/*
 * A card row that wrapped to a second source row (the evidence studies: four cards, then a fifth
 * on a row of its own) is one Cards block: a one-card block of the same options straight after a
 * card block, with nothing between them but section breaks, joins it.
 * @param {Element} main the built page
 * @param {Document} document the page's document
 */
function joinCardRows(main, document) {
  const nameOf = (t) => (t.querySelector('th, tr > td')?.textContent || '').trim();
  const cards = [...main.querySelectorAll('table')].filter((t) => /^cards corp/i.test(nameOf(t)));
  cards.forEach((card, i) => {
    const next = cards[i + 1];
    if (!next || !card.isConnected || !next.isConnected || nameOf(card) !== nameOf(next)) return;
    const rows = (t) => [...t.querySelectorAll(':scope > tbody > tr, :scope > tr')].slice(1);
    if (rows(card).length < 2 || rows(next).length !== 1) return;
    const range = document.createRange();
    range.setStartAfter(card);
    range.setEndBefore(next);
    const between = range.cloneContents();
    between.querySelectorAll('table, hr').forEach((el) => el.remove());
    if (between.textContent.trim()) return;
    const hole = card.querySelector('tbody') || card;
    hole.append(rows(next)[0]);
    const holder = next.closest('main > div') || next;
    if (holder !== next && !holder.querySelector(':scope > :not(table)')) holder.remove();
    else next.remove();
  });
}

/*
 * The select-your-location gateway: its heading, country links and picture are one Columns block
 * (33/67, white shadow box), the picture in the wide cell, not four sections.
 * @param {Element} main the built page
 * @param {Document} document the page's document
 */
function gatewayColumns(main, document) {
  const h1 = [...main.querySelectorAll('h1')].find((h) => /take me to our location/i.test(h.textContent));
  if (!h1) return;
  const first = h1;
  const run = [];
  let node = first;
  while (node && !node.matches('h2') && !node.querySelector('h2')) {
    run.push(node);
    node = node.nextElementSibling;
  }
  if (!node) return;
  const items = run.flatMap((el) => (el.tagName === 'DIV' ? [...el.children] : [el]));
  const isPicture = (el) => el.tagName === 'P' && el.querySelector('a[href*="/is/image/"]');
  const picture = items.find(isPicture);
  const text = items.filter((el) => el !== picture && !el.matches('.section-metadata, table, hr'));
  if (!picture || !text.length) return;
  const anchor = document.createElement('span');
  first.before(anchor);
  const block = WebImporter.Blocks.createBlock(document, {
    name: 'Columns (columns-33-67, box-white, shadow)',
    cells: [[text, picture]],
  });
  anchor.replaceWith(block);
  run.forEach((el) => { if (!block.contains(el)) el.remove(); });
  block.after(document.createElement('hr'));
}

/**
 * @param {Element} main the built page
 * @param {Document} document the page's document
 * @param {string[]} sourceH1 texts of the source's H1s, read before the page is built
 * @param {boolean} promote give a page whose source has no H1 one from its hero or first heading
 * @param {boolean} banners turn the page's large-headline banners into headings (#637)
 */
export default function normalizeBase(main, document, sourceH1, promote, banners = false) {
  unwrapNested(main);
  underscoreRules(main, document);
  wholeWordLinks(main, document);
  mergeBoldRuns(main, document);
  strayMarkerColons(main, document);
  boldOutOfSerif(main, document);
  if (banners) {
    bannerHeadings(main, document);
    dropFontWords(main, document);
  }
  placeholderSections(main, document);
  breakableText(main, document);
  const h1 = oneHeading(main, document, sourceH1, promote);
  if (!banners) serifFixes(main, document);
  gatewayColumns(main, document);
  introToList(main);
  joinCardRows(main, document);
  return h1;
}
