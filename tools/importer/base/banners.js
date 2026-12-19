/*
 * Large-headline banners of the stryker.com pages listed in shared.js (BANNER_PAGES, #637): the
 * source builds them from paragraphs of Text style markers with a font word per run
 * (`:start-serif-hl45:Stryker's:end::start-hl45:<strong>ACFAS Experience</strong>:end:`). They become
 * real headings, authored with the formatting the site already reads: the serif words in italic (an
 * italic inside a heading is the Egyptienne face), Futura bold words in bold, and one size-only
 * Text style around the whole heading. No font word stays on these pages.
 */
import { parseMarker } from '../../../scripts/span-markers.js';

const BLOCKS = 'p, li, h1, h2, h3, h4, h5, h6, td, th';
const HEADINGS = 'h1, h2, h3, h4, h5, h6';
const FONTS = ['serif', 'sans'];
// the sizes a banner is set in (above the standard H2) and the sizes a heading keeps
const BANNER_SIZES = ['hl25', 'hl3', 'hl45', 'xxxl', 'xxxxl'];
const HEADING_SIZES = ['s', 'l', 'xl', 'xxl', 'xxxl', 'xxxxl', 'hl15', 'hl2', 'hl25', 'hl3', 'hl45'];
const MAX_BANNER = 140;
const MARKER = /(:(?:start-[a-z0-9-]+|end):)/;
const START = /^:start-([a-z0-9-]+):$/;
const BLANK = /^[\s\u00a0]*$/;

const key = (s) => (s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const wordsOf = (name) => name.split('-');

function retag(el, tag, document) {
  const next = document.createElement(tag);
  [...el.attributes].forEach((a) => next.setAttribute(a.name, a.value));
  next.append(...el.childNodes);
  el.replaceWith(next);
  return next;
}

/*
 * The content of an element as runs: text and elements, each with the markers open around it.
 * Null when a marker sits inside an inline element or the markers do not pair up.
 */
function runsOf(el) {
  const runs = [];
  const stack = [];
  const ok = [...el.childNodes].every((node) => {
    if (node.nodeType === 3) {
      return node.nodeValue.split(MARKER).every((part) => {
        const open = part.match(START);
        if (open) stack.push(open[1]);
        else if (part === ':end:') return !!stack.pop();
        else if (part) runs.push({ text: part, stack: [...stack] });
        return true;
      });
    }
    if (node.nodeType === 1 && /:(start-[a-z0-9-]+|end):/.test(node.textContent)) return false;
    runs.push({ node, stack: [...stack] });
    return true;
  });
  return ok && !stack.length ? runs : null;
}

const textOf = (run) => (run.node ? run.node.textContent : run.text);
const isContent = (run) => !BLANK.test(textOf(run)) || (run.node && run.node.querySelector?.('img'));

/*
 * The size of a heading's words when its runs hold only font and size words (and one size at
 * most): { size } ('' for none), else null.
 */
function simpleSize(runs, sizes, requireSize) {
  const content = runs.filter(isContent);
  if (!content.length) return null;
  const found = new Set();
  const ok = content.every((run) => {
    const words = run.stack.flatMap(wordsOf);
    if (!words.every((w) => FONTS.includes(w) || sizes.includes(w))) return false;
    const size = words.filter((w) => sizes.includes(w));
    if (new Set(size).size > 1 || (requireSize && !size.length)) return false;
    size.forEach((w) => found.add(w));
    return true;
  });
  if (!ok || found.size > 1) return null;
  const size = [...found][0] || '';
  // a size marker wraps the whole heading, so every word must be inside one
  if (size && content.some((run) => !run.stack.flatMap(wordsOf).includes(size))) return null;
  return { size };
}

// "text" of an inline run, trimmed of the spaces and line breaks around it
function trimEnds(nodes) {
  const isEdge = (n) => (n.nodeType === 3 && BLANK.test(n.nodeValue)) || n.nodeName === 'BR';
  while (nodes.length && isEdge(nodes[0])) nodes.shift();
  while (nodes.length && isEdge(nodes[nodes.length - 1])) nodes.pop();
  const first = nodes[0];
  if (first?.nodeType === 3) first.nodeValue = first.nodeValue.replace(/^[\s\u00a0]+/, '');
  const last = nodes[nodes.length - 1];
  if (last?.nodeType === 3) last.nodeValue = last.nodeValue.replace(/[\s\u00a0]+$/, '');
  return nodes;
}

// serif words in italic, the spaces around them outside the italic run
function italic(text, document) {
  const [, lead, core, trail] = text.match(/^([\s\u00a0]*)([\s\S]*?)([\s\u00a0]*)$/);
  if (!core) return [document.createTextNode(text)];
  const em = document.createElement('em');
  em.textContent = core;
  return [document.createTextNode(lead), em, document.createTextNode(trail)].filter((n) => n.nodeValue !== '');
}

/*
 * The new content of a heading: serif words in <em>, one size marker around everything.
 * Only runs that are plain text carry the italic: a run that holds elements (bold, a link) keeps
 * its own formatting.
 */
function headingNodes(runs, size, document) {
  const nodes = runs.flatMap((run) => {
    const serif = run.stack.flatMap(wordsOf).includes('serif');
    if (run.node) return [run.node];
    return serif && !BLANK.test(run.text) ? italic(run.text, document) : [document.createTextNode(run.text)];
  });
  trimEnds(nodes);
  if (size) {
    nodes.unshift(document.createTextNode(`:start-${size}:`));
    nodes.push(document.createTextNode(':end:'));
  }
  return nodes;
}

/*
 * Banner paragraph: a short line wholly inside size markers (and serif), nothing else around.
 * @returns {{ size: string, runs: object[] }|null}
 */
function bannerOf(el) {
  if (el.closest('li') || !el.matches('p, h1, h2, h3, h4, h5, h6')) return null;
  const runs = runsOf(el);
  if (!runs) return null;
  const simple = simpleSize(runs, BANNER_SIZES, true);
  const length = runs.reduce((sum, run) => sum + textOf(run).trim().length, 0);
  if (!simple || length > MAX_BANNER) return null;
  // a figure and its caption ("80" / "years of innovation") are not titles
  const figure = (n) => n && /^[\d.,+%\s]+$/.test(n.textContent.trim());
  if (figure(el) || figure(el.previousElementSibling)) return null;
  return { size: simple.size, runs };
}

/*
 * A heading whose markers the simple path cannot read (a marker inside bold, two sizes, a marker
 * across a line break): its size and font words come off every marker, the heading gets one size
 * marker (the size of its first line), and lines set in another size (an intro or form instruction
 * the source put in the same heading) move to a paragraph under it. Only headings whose markers
 * carry just font and size words are touched.
 * @returns {boolean} whether the heading was rewritten
 */
function mixedHeading(el, document, keepTitle = false) {
  const sizeOf = new Map();
  const italics = new Set();
  const texts = [];
  const walker = document.createTreeWalker(el, 4);
  while (walker.nextNode()) texts.push(walker.currentNode);
  const stack = [];
  let seen = false;
  const parsed = [];
  const ok = texts.every((node) => node.nodeValue.split(MARKER).every((part) => {
    const open = part.match(START);
    if (open) {
      seen = true;
      const words = wordsOf(open[1]);
      if (!words.every((w) => FONTS.includes(w) || HEADING_SIZES.includes(w))) return false;
      stack.push(words);
    } else if (part === ':end:') {
      return !!stack.pop();
    } else if (part) {
      const words = stack.flat();
      parsed.push({ node, text: part, serif: words.includes('serif'), size: words.find((w) => HEADING_SIZES.includes(w)) || '' });
    }
    return true;
  }));
  if (!ok || !seen || stack.length) return false;

  const bySource = new Map();
  parsed.forEach((seg) => {
    const plain = seg.serif && !BLANK.test(seg.text) && seg.node.parentElement === el;
    const made = plain ? italic(seg.text, document) : [document.createTextNode(seg.text)];
    if (!bySource.has(seg.node)) bySource.set(seg.node, []);
    bySource.get(seg.node).push(...made);
    if (plain) made.forEach((n) => { if (n.nodeName === 'EM') italics.add(n); });
    made.forEach((n) => { if (!BLANK.test(n.nodeValue)) sizeOf.set(n, seg.size); });
  });
  texts.forEach((node) => {
    const made = bySource.get(node) || [];
    node.replaceWith(...made);
  });
  const sizeIn = (node) => {
    if (sizeOf.has(node)) return sizeOf.get(node);
    const w = document.createTreeWalker(node, 4);
    while (w.nextNode()) {
      if (sizeOf.has(w.currentNode)) return sizeOf.get(w.currentNode);
    }
    return '';
  };
  const kids = [...el.childNodes];
  // the first child (after the first line) whose size differs from the title's starts the copy
  const title = kids.map(sizeIn).find(Boolean) || '';
  let cut = kids.findIndex((n, i) => {
    const size = sizeIn(n);
    return size && size !== title && kids.slice(0, i).some((k) => k.nodeName === 'BR');
  });
  if (cut < 0) cut = kids.length;
  // a short second line of the page H1 is part of its title: it stays in the H1
  const tail = kids.slice(cut).map((n) => n.textContent).join('').replace(/:[a-z0-9-]+:/g, '').trim();
  if (keepTitle && el.tagName === 'H1' && tail.length <= MAX_TITLE) cut = kids.length;
  let moved = kids.slice(cut);
  const copySize = moved.map(sizeIn).find(Boolean) || '';
  const head = trimEnds(kids.slice(0, cut));
  // copy under the heading is body text: its serif words are not italic
  moved = trimEnds(moved).map((n) => (italics.has(n) ? document.createTextNode(n.textContent) : n));
  el.replaceChildren(...head);
  if (moved.length) {
    const p = document.createElement('p');
    p.append(...moved);
    if (copySize) {
      p.prepend(document.createTextNode(`:start-${copySize}:`));
      p.append(document.createTextNode(':end:'));
    }
    el.after(p);
  }
  if (title) {
    el.prepend(document.createTextNode(`:start-${title}:`));
    el.append(document.createTextNode(':end:'));
  }
  return true;
}

// a heading that already exists and has serif words: they become italic, one size marker
function fixHeading(el, document, keepTitle = false) {
  const runs = runsOf(el);
  const simple = runs && simpleSize(runs, HEADING_SIZES, false);
  if (!simple) {
    mixedHeading(el, document, keepTitle);
    return;
  }
  if (!runs.some((run) => run.stack.flatMap(wordsOf).some((w) => FONTS.includes(w)))) return;
  el.replaceChildren(...headingNodes(runs, simple.size, document));
}

function makeHeading(el, tag, banner, document) {
  const heading = document.createElement(tag);
  heading.append(...headingNodes(banner.runs, banner.size, document));
  el.replaceWith(heading);
  return heading;
}

// the banner above the page's short H1 becomes the H1; the old H1 is merged into it when it is a
// banner itself (Introducing / RISE), becomes the H2 under it when it follows the banner (the Code of
// Conduct intro line over the title), is dropped when it only repeats the banner, else stays as an
// H2 when it is a banner (RISE in its column) or a plain line
function heroBanner(el, banner, h1, document) {
  const plain = (node) => key(node.textContent.replace(/:[a-z0-9-]+:/g, ''));
  const adjacent = el.nextElementSibling === h1;
  const oldBanner = bannerOf(h1);
  if (adjacent && oldBanner) {
    const br = { node: document.createElement('br'), stack: [] };
    h1.remove();
    makeHeading(el, 'h1', { size: oldBanner.size, runs: [...banner.runs, br, ...oldBanner.runs] }, document);
    return;
  }
  const repeated = plain(el).includes(plain(h1));
  const oldRuns = runsOf(h1);
  makeHeading(el, 'h1', banner, document);
  if (adjacent) {
    const sub = retag(h1, 'h2', document);
    if (oldRuns) sub.replaceChildren(...headingNodes(oldRuns, '', document));
  } else if (repeated) h1.remove();
  else retag(h1, oldBanner ? 'h2' : 'p', document);
}

/**
 * Turns the large-headline banners of a page into headings.
 * @param {Element} main the built page
 * @param {Document} document the page's document
 */
export function bannerHeadings(main, document) {
  const h1 = main.querySelector('h1');
  let hero = false;
  [...main.querySelectorAll('p, h1, h2, h3, h4, h5, h6')].forEach((el) => {
    if (!el.isConnected) return;
    if (el.matches(HEADINGS)) {
      fixHeading(el, document);
      return;
    }
    const banner = bannerOf(el);
    if (!banner) return;
    const beforeH1 = h1?.isConnected && !!(h1.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING);
    if (beforeH1) {
      if (hero) return;
      hero = true;
      heroBanner(el, banner, h1, document);
      return;
    }
    const above = el.previousElementSibling;
    makeHeading(el, above?.tagName === 'H2' ? 'h3' : 'h2', banner, document);
  });
}

/*
 * The font word of every marker of a page goes: serif / sans are not an authoring choice for a
 * headline or for body text (the page's text is the site's own face). A marker keeps its other
 * words only when the runtime grammar reads them as the options the marker had, minus the font
 * (joined words can spell another option: "light" + "gray"); a marker left empty goes with its end.
 * @param {Element} main the built page
 * @returns {string[]} markers that could not lose their font word
 */
export function dropFontWords(main, document) {
  const skipped = [];
  const optionsOf = (words) => {
    const { classes, spacing } = parseMarker(words.join('-'));
    return [...classes, ...spacing.map((pair) => pair.join(':'))].sort();
  };
  const permutations = (list) => (list.length < 2 ? [list] : list.flatMap((item, i) => permutations(
    [...list.slice(0, i), ...list.slice(i + 1)],
  ).map((rest) => [item, ...rest])));
  // EDS turns ":name:" into a marker only when its digits end the name
  const digitsLast = (words) => [...words.filter((w) => !/\d/.test(w)), ...words.filter((w) => /\d/.test(w))];
  const rename = (name) => {
    const words = name.split('-');
    const rest = words.filter((w) => !FONTS.includes(w));
    if (rest.length === words.length) return name;
    if (!rest.length) return '';
    const target = optionsOf(words).filter((o) => !/^ts-(serif|sans)$/.test(o));
    const tries = [rest, ...(rest.length <= 6 ? permutations(rest) : [])].map(digitsLast);
    const spelled = tries.find((w) => JSON.stringify(optionsOf(w)) === JSON.stringify(target));
    return spelled ? spelled.join('-') : null;
  };

  const groups = new Map();
  const walker = document.createTreeWalker(main, 4);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (node.nodeValue.includes(':')) {
      const group = node.parentElement.closest(BLOCKS) || main;
      if (!groups.has(group)) groups.set(group, []);
      groups.get(group).push(node);
    }
  }
  groups.forEach((nodes) => {
    const tokens = [];
    nodes.forEach((node) => {
      node.nodeValue.split(MARKER).reduce((offset, part) => {
        if (part === ':end:' || START.test(part)) tokens.push({ node, offset, part });
        return offset + part.length;
      }, 0);
    });
    const stack = [];
    tokens.forEach((token) => {
      if (token.part === ':end:') {
        const open = stack.pop();
        if (open) token.open = open;
      } else {
        stack.push(token);
      }
    });
    const edits = new Map();
    const edit = (token, text) => {
      if (!edits.has(token.node)) edits.set(token.node, []);
      edits.get(token.node).push({ offset: token.offset, length: token.part.length, text });
    };
    tokens.filter((t) => t.part !== ':end:').forEach((token) => {
      const name = token.part.match(START)[1];
      const next = rename(name);
      if (next === name) return;
      const end = tokens.find((t) => t.open === token);
      if (next === null) {
        skipped.push(token.part);
      } else if (next === '') {
        if (!end) return;
        edit(token, '');
        edit(end, '');
      } else {
        edit(token, `:start-${next}:`);
      }
    });
    edits.forEach((list, node) => {
      let value = node.nodeValue;
      list.sort((a, b) => b.offset - a.offset)
        .forEach(({ offset, length, text }) => { value = value.slice(0, offset) + text + value.slice(offset + length); });
      node.nodeValue = value;
    });
  });
  return skipped;
}

/*
 * Pages outside BANNER_PAGES: only elements that hold a font word are touched. Their headings get
 * the banner mapping, short title-like lines become headings, the font word goes everywhere else.
 */
const FONT_MARKER = /:start-(?:[a-z0-9]+-)*(?:serif|sans)(?:-[a-z0-9]+)*:/;
const hasFont = (el) => FONT_MARKER.test(el.textContent);
const TITLE_SIZES = HEADING_SIZES.slice(HEADING_SIZES.indexOf('xl'));
const MAX_TITLE = 60;

// the text of an element with its marker words: [{ text, words }], null when the markers do not pair up
function segmentsOf(el, document) {
  const stack = [];
  const segs = [];
  const walker = document.createTreeWalker(el, 4);
  while (walker.nextNode()) {
    const ok = walker.currentNode.nodeValue.split(MARKER).every((part) => {
      const open = part.match(START);
      if (open) stack.push(wordsOf(open[1]));
      else if (part === ':end:') return !!stack.pop();
      else if (part && !BLANK.test(part)) segs.push({ text: part, words: stack.flat() });
      return true;
    });
    if (!ok) return null;
  }
  return stack.length ? null : segs;
}

/*
 * The size of a one-line title: a paragraph (not in a list, no link) wholly inside markers of font
 * and one size words (xl or larger), short, without digits (figures, dates) or a leading quotation
 * mark (pull quote). With `serif` false the line must not hold a font word (a line joining a title).
 */
function titleSize(el, document, serif) {
  if (el.tagName !== 'P' || el.closest('li') || el.querySelector('a, img')) return '';
  const segs = segmentsOf(el, document);
  if (!segs?.length) return '';
  const sizes = new Set();
  const ok = segs.every(({ words }) => {
    if (!words.every((w) => FONTS.includes(w) || HEADING_SIZES.includes(w))) return false;
    const size = words.filter((w) => HEADING_SIZES.includes(w));
    if (new Set(size).size !== 1) return false;
    sizes.add(size[0]);
    return true;
  });
  const hasSerif = segs.some(({ words }) => words.includes('serif'));
  const text = segs.map((s) => s.text).join('').replace(/\s+/g, ' ').trim();
  if (!ok || sizes.size !== 1 || hasSerif !== serif || !TITLE_SIZES.includes([...sizes][0])) return '';
  if (text.length > MAX_TITLE || /\d/.test(text) || /^["“‘]/.test(text)) return '';
  return [...sizes][0];
}

const balanced = (nodes) => {
  let depth = 0;
  return nodes.every((node) => (node.nodeValue || node.textContent).split(MARKER).every((part) => {
    if (START.test(part)) depth += 1;
    else if (part === ':end:') depth -= 1;
    return depth >= 0;
  })) && depth === 0;
};

// the lines of a heading after a line break that are copy, not title, move to a paragraph under it
function splitCopy(el, document) {
  const kids = [...el.childNodes];
  const at = kids.findIndex((n, i) => i > 0 && n.nodeName === 'BR');
  if (at < 0) return;
  const head = kids.slice(0, at);
  const tail = kids.slice(at);
  const plain = (nodes) => nodes.map((n) => n.textContent).join('').replace(/:[a-z0-9-]+:/g, '').trim();
  if (plain(tail).length <= MAX_TITLE || !plain(head) || !balanced(head) || !balanced(tail)) return;
  const p = document.createElement('p');
  p.append(...trimEnds(tail));
  trimEnds(head);
  el.after(p);
}

function promoteTitle(el, main, document) {
  const size = titleSize(el, document, true);
  if (!size) return;
  const next = el.nextElementSibling;
  if (next && titleSize(next, document, false) === size) el.append(document.createElement('br'), ...next.childNodes);
  if (next && !next.childNodes.length) next.remove();
  const before = [...main.querySelectorAll(HEADINGS)]
    .filter((h) => h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).pop();
  // the title of a column cell under an H2 / H3 is an H3, any other title an H2
  const block = el.closest('table, .columns, .panel');
  const inColumns = block?.matches('.columns') || /^columns/i.test(block?.querySelector('th')?.textContent || '');
  const cellTitle = !el.previousElementSibling && inColumns;
  if (!mixedHeading(el, document)) return;
  retag(el, cellTitle && /^H[23]$/.test(before?.tagName) ? 'h3' : 'h2', document);
}

/**
 * Headings with a font word get the banner mapping, title-like lines become headings, and the font
 * word goes from every other marker.
 * @param {Element} main the built page
 * @param {Document} document the page's document
 * @returns {string[]} markers that could not lose their font word
 */
export function serifFixes(main, document) {
  [...main.querySelectorAll('p, h1, h2, h3, h4, h5, h6')].forEach((el) => {
    if (!el.isConnected || !hasFont(el)) return;
    if (!el.matches(HEADINGS)) {
      promoteTitle(el, main, document);
      return;
    }
    splitCopy(el, document);
    if (hasFont(el) && el.textContent.replace(/:[a-z0-9-]+:/g, '').trim().length <= MAX_BANNER) fixHeading(el, document, true);
  });
  return dropFontWords(main, document);
}
