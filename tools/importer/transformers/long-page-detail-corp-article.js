/* global WebImporter */

/**
 * Article builder for the long-page-detail-corp importer (#469) — not a transformer on its
 * own: long-page-detail-corp-sections.js prepares the page and calls buildArticle.
 *
 * Its own copy of the news-detail article builder (news-detail-sections.js at 5e4ea88,
 * 2026-10-28, the version the long-page-detail pages were validated with), so changes to
 * the news template neither change the long-page-detail output nor conflict with it. Take
 * news-detail improvements over deliberately, and re-check the long-page-detail pages.
 * Added for long-page-detail-corp: the `keep`, `spacer` and `componentStyle` options of
 * buildArticle. The description below is the news-detail one; the news-only parts
 * (publish date, `full-width` theme) do nothing on long-page-detail pages.
 *
 * buildArticle rebuilds <body> as the article's authorable content, in source order:
 *   1. title section: the page H1 (`.h1-title`, only when the source has one — no H1 is
 *      created) and the H5 publish date (`.c-publish-date`)
 *   2. lead media: the single-slide `.c-autocarousel` (own section; the hero-image-slide
 *      parser turns it into `Hero (image-slide)`), or a standalone image (own section)
 *   3. article sections: rich text, standalone images and `.c-standalone-video` (left for
 *      the video parser). A run of centred content (centred rich text, `.c-curatedcta`
 *      buttons) becomes its own section with the `center` section style.
 *   3a. a video with a Large Headline beside it (col-sm-8 + col-sm-4 row, e.g. the
 *       StrykerTalks podcasts) → `Columns (columns-67-33, large-headline, gray-lead)`, full
 *       width: the video link, then the headline as a Heading 2 statement in the grey box;
 *       the page gets `theme: full-width` (title and small print full width, as on the source)
 * A page without a title whose article opens with a 2vw Large Headline gets that headline
 * as its H1, in a `headline-2vw` section below the date.
 * A `spacer` section follows the title section when it holds the H1 (or before such a
 * headline), unless the article
 * opens with a lead image directly below the date (outside a column layout).
 *   3b. section separators (`.c-section-separator` rule) → the `separator` style on the
 *       section that follows the rule
 *   3c. purple / blue buttons (a.btn-purple, a.btn-blue) → their section gets the
 *       btn-purple / btn-blue style (the authoring conventions' button colours)
 *   4. related-content cards (`.c-customizeable`): their heading plus the grid, left for
 *      the cards-corp-teaser parser, in a section of their own (full width)
 *   5. `.c-disclaimer` references (numbered paragraphs → an ordered list, so the
 *      citation superscripts link to them) and document code → a small-print `disclaimer` section
 * The "Last Updated" line is not content (scripts/corp.js renders it from `published`).
 *
 * Text normalisation (news-detail spec): source font spans are dropped (body text is
 * Humanist 14px); a rich text whose copy is all in one size span (fontsize-1-25em,
 * fontsize-1-5em, fontsize-1-75em) or font span (urw-egyptienne) gets the matching section
 * style (p-1-25, p-1-5, p-1-75, serif), and an h3 all in urw-egyptienne adds `h-serif`; a
 * paragraph that is plain bold (<b>) as a whole gets a section of its own with the
 * `bold-body` style (bold in the body font); inline `span.futura-bold` becomes
 * <strong><em> (Futura bold) and `<b>` <strong> (body-font bold), gold buttons (a.btn-gold)
 * become bold + italic links (the
 * authoring convention for the gold .button.accent), other buttons bold links, and
 * standalone links (span.standalone-link) bold + underline links (a.link-strong).
 * Gold text (colour #ffb500) is the `[[color-gold]…]` bracket tag around its formatting
 * (bold + italic alone renders black in news articles).
 * Asset links (/content/dam/...) point at www.stryker.com, where the files live; links
 * that open in a new tab on the source get the `#_blank` marker.
 */

import { videoLink } from '../parsers/video.js';
import {
  STD_DRAFT_IMPORT, STD_PAGES_IMPORT, stdProductPage, stdReviewPage,
} from './corp-text-markers.js';
import { SECTION_OPTIONS } from '../../block-options/options.js';

const SOURCE_ORIGIN = 'https://www.stryker.com';

const COMPONENTS = [
  '.c-autocarousel',
  '.c-standalone-image',
  '.c-rich-text-editor',
  '.c-standalone-video',
  '.c-curatedcta',
  // a Button Set (.buttonset > .button-group > a.btn) imports like a Curated CTA (as in
  // news-detail-sections.js on main, f4ab244)
  '.buttonset',
  '.c-largeheadline',
  '.c-section-title',
  '.c-customizeable',
  '.c-section-separator',
  '.sectionseparator',
].join(', ');

const BLOCK_TAGS = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'UL', 'OL', 'TABLE', 'BLOCKQUOTE']);
const KEEP_ATTRS = {
  // data-btn-style: the section style a link asks for (buildArticle adds it to its section);
  // data-blank-before: a blank line above its button on the source (the semantic transformer's
  // Columns `button-gap`)
  A: ['href', 'data-btn-style', 'data-blank-before'],
  IMG: ['src', 'alt'],
  TD: ['colspan', 'rowspan'],
  TH: ['colspan', 'rowspan'],
  // review build: data-section-style, the section style a paragraph asks for (a plain-bold
  // label: reviewPlainBoldLabels, buildArticle adds it to its section)
  ...(STD_DRAFT_IMPORT ? { P: ['data-section-style'], LI: ['data-section-style'] } : {}),
};

function text(el) {
  return (el.textContent || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

function rename(el, tagName) {
  const doc = el.ownerDocument;
  const next = doc.createElement(tagName);
  while (el.firstChild) next.append(el.firstChild);
  el.replaceWith(next);
  return next;
}

function unwrap(el) {
  el.replaceWith(...el.childNodes);
}

function absoluteAsset(href) {
  return href && href.startsWith('/content/dam/') ? `${SOURCE_ORIGIN}${href}` : href;
}

/**
 * A source link that opens in a new tab (target="_blank"), and every link to a PDF,
 * gets the author `#_blank` marker (scripts.js decorateLinkTargets sets target="_blank"
 * from it). The address itself is kept (PDFs stay on www.stryker.com, see
 * absoluteAsset). Links that already carry a #hash, mailto: and tel: are left as they are.
 */
function newTabHref(source, href) {
  if (!href || href.includes('#') || /^(mailto|tel):/i.test(href)) return href;
  const isPdf = /\.pdf(\?|$)/i.test(href);
  const newTab = (source.getAttribute('target') || '').toLowerCase() === '_blank';
  return isPdf || newTab ? `${href}#_blank` : href;
}

// source copy spans → the corp section style that sets the same copy size / font
const SIZE_STYLES = [
  // 0.8em (11.2px) copy is small print set in the article (e.g. a references paragraph)
  ['fontsize-8em', 'disclaimer'],
  ['fontsize-1-25em', 'p-1-25'],
  ['fontsize-1-5em', 'p-1-5'],
  ['fontsize-1-75em', 'p-1-75'],
  // long-page-detail-corp: 28px and 35px copy (p-2 / p-2-5, template CSS)
  ['fontsize-2em', 'p-2'],
  ['fontsize-2-5em', 'p-2-5'],
  // 49px: nested sizes only (1.75em in 2em, build-your-asc)
  ['fontsize-3-5em', 'p-3-5'],
];

// headings the source sizes with a span (the whole text in it): [tag, span class, style]
const HEADING_SIZES = [
  ['H2', 'fontsize-8em', 'h2-0-8'],
  ['H2', 'fontsize-1-5em', 'h2-1-5'],
  ['H1', 'fontsize-1-25em', 'h1-1-25'],
  // build-your-asc "ASC New Build Playbook" (an H3 in 1.25em, then 1.75em inside it)
  ['H3', 'fontsize-1-25em', 'h3-1-25'],
  // a Heading 4 enlarged 2.5x that is the page title (Mako thank-you page; marked by
  // long-page-detail-corp-sections.js → titleFromHeading)
  ['H1', 'fontsize-h4-2-5', 'h4-2-5'],
];

// review build: the heading sizes of the review pages (before main's Heading 3 entry: a
// Heading 3 in a size span is a Text style size there, headingSpanSizes)
const headingSizes = () => (STD_DRAFT_IMPORT
  ? HEADING_SIZES.filter(([tag]) => tag !== 'H3') : HEADING_SIZES);

// the size tags a Heading 2 / 3 can hold (relative to the heading, template CSS)
const HEADING_TAGS = ['text-1-25', 'text-1-5', 'text-1-75', 'text-2'];
// source size spans on part of a line → the bracket size tags (styles-corp.css: text-1-25;
// long-page-detail-corp template CSS: the larger sizes)
const SIZE_TAGS = [
  // 0.8em on part of a paragraph (TEACH talks: the 11.2px "• TSA • RSA" link groups)
  ['fontsize-8em', 'text-0-8'],
  ['fontsize-1-25em', 'text-1-25'],
  ['fontsize-1-5em', 'text-1-5'],
  ['fontsize-1-75em', 'text-1-75'],
  ['fontsize-2em', 'text-2'],
  ['fontsize-2-5em', 'text-2-5'],
];
const FONT_STYLES = [
  ['urw-egyptienne', 'serif'],
];
// the size of each source size span, relative to the text around it
const SIZE_FACTORS = {
  'fontsize-8em': 0.8,
  'fontsize-1-25em': 1.25,
  'fontsize-1-5em': 1.5,
  'fontsize-1-75em': 1.75,
  'fontsize-2em': 2,
  'fontsize-2-5em': 2.5,
  'fontsize-3-5em': 3.5,
};
// review build: source sizes the review pages' copy does not take as a copy size (3.5em: only
// nested sizes, which the review build sets as the nearest step)
const REVIEW_UNUSED_SIZES = ['fontsize-3-5em'];

/**
 * The copy section styles of a rich-text fragment: when the whole text of every
 * paragraph and list item sits in one source size span (e.g. span.fontsize-1-25em,
 * 17.5px) the matching size style (p-1-25), and when it all sits in one source font
 * span (span.urw-egyptienne) the matching font style (serif). Copy that is only partly
 * styled keeps the defaults (14px Humanist).
 * @returns {string|null} the styles, comma-separated ('' for default copy, null when the
 *   fragment has no paragraph or list item)
 */
function copyStyles(root) {
  const candidates = root.matches && root.matches('p, li') ? [root] : [...root.querySelectorAll('p, li')];
  const copy = candidates.filter((el) => text(el) && !el.querySelector('p, li'));
  if (!copy.length) return null;
  // product pages: a line's Text style tags (the `[[box-gold]…]` of a box line, Pivot Guardian
  // "2. Traction force gauge") are not its text
  const tags = stdProductPage(root.ownerDocument || root);
  const squash = (value) => (tags ? value.replace(/\[\[[^\][]+\]|\]/g, '') : value).replace(/[\s\u00a0]+/g, '');
  const covers = (cls) => copy.every((el) => {
    const spans = [...el.querySelectorAll(`.${cls}`)].filter((span) => !span.parentElement.closest(`.${cls}`));
    return squash(spans.map((span) => span.textContent).join('')) === squash(el.textContent);
  });
  let size;
  if (STD_DRAFT_IMPORT) {
    // review build: the copy sizes of the review pages (the steps of docs/standardisation)
    const steps = SIZE_STYLES.filter(([cls]) => !REVIEW_UNUSED_SIZES.includes(cls));
    size = steps.find(([cls]) => covers(cls));
    // product pages: size spans right inside each other multiply, as on stryker.com (Pangea
    // "anatomic plates": 1.5em in 2em = 3×) → the nearest copy size
    const nested = stdProductPage(root.ownerDocument || root)
      ? steps.filter(([cls, style]) => /^p-\d/.test(style) && covers(cls)) : [];
    if (nested.length > 1) {
      const em = ([, style]) => Number(style.slice(2).replace('-', '.'));
      const product = nested.reduce((p, s) => p * em(s), 1);
      const off = (s) => Math.abs(Math.log(em(s) / product));
      size = steps.filter(([, style]) => /^p-\d/.test(style))
        .reduce((a, b) => (off(b) < off(a) ? b : a));
    }
  } else {
    // nested size spans multiply, as on the source (TEACH talks "Course overview": a 1.5em
    // span in a 1.75em span is 2.625em): the nearest size style; none when they cancel out
    const covering = SIZE_STYLES.filter(([cls]) => covers(cls));
    [size] = covering;
    if (covering.length > 1) {
      const factor = covering.reduce((f, [cls]) => f * SIZE_FACTORS[cls], 1);
      const nearest = SIZE_STYLES.reduce((best, entry) => (Math.abs(SIZE_FACTORS[entry[0]] - factor)
        < Math.abs(SIZE_FACTORS[best[0]] - factor) ? entry : best));
      const cancelled = Math.abs(factor - 1) < Math.abs(SIZE_FACTORS[nearest[0]] - factor);
      size = cancelled ? undefined : nearest;
    }
  }
  // the running font: Futura bold words (span.futura-bold → <strong>, Futura in any
  // section) don't count, e.g. room-design "Design your OR with Stryker and" (serif) + "see
  // the difference." (Futura bold) is a serif paragraph
  const coversFont = (cls) => copy.every((el) => {
    const spans = [...el.querySelectorAll(`.${cls}`)].filter((span) => !span.parentElement.closest(`.${cls}`));
    const bold = [...el.querySelectorAll('.futura-bold')]
      .filter((span) => !span.closest(`.${cls}`) && !span.parentElement.closest('.futura-bold'));
    const covered = squash(spans.map((span) => span.textContent).join(''))
      + squash(bold.map((span) => span.textContent).join(''));
    return spans.length > 0 && covered.length === squash(el.textContent).length;
  });
  const font = FONT_STYLES.find(([cls]) => coversFont(cls));
  return [size && size[1], font && font[1]].filter(Boolean).join(', ');
}

/**
 * Cleans a copied rich-text fragment in place: bold/italic to <strong>/<em>, font spans
 * dropped, attributes stripped, empty paragraphs removed. Returns whether every
 * paragraph of the fragment is centred and its copy section styles (copyStyles).
 */
/** The text beside a node on its line (up to a line break), squashed (reviewPlainBoldLabels). */
function sameLineText(node, direction) {
  let value = '';
  let sibling = node[direction];
  while (sibling && sibling.nodeName !== 'BR') {
    value += sibling.textContent;
    sibling = sibling[direction];
  }
  return value.replace(/[\s\u00a0]+/g, '');
}

/**
 * Review build (as before the merge with main): a paragraph or list item holding a plain-bold
 * label alone on its line gets the `body-font-bold` section style.
 */
function reviewPlainBoldLabels(root, wholeParagraphs) {
  const doc = root.ownerDocument;
  [...root.querySelectorAll('b')].forEach((b) => {
    if (b.closest('.futura-bold') || b.querySelector('.futura-bold') || b.parentElement.closest('b')) return;
    if (!text(b) || sameLineText(b, 'previousSibling') || sameLineText(b, 'nextSibling')) return;
    const block = b.closest('p, li, h1, h2, h3, h4, h5, h6');
    if (!block || block.matches('h1, h2, h3, h4, h5, h6')) return;
    // standardised pages build: a paragraph that is plain bold as a whole (AXS Catalyst 5's
    // "Stable delivery", CLOUT's "Indications for use") is Humanist bold on stryker.com, where
    // Bold alone on its line is Futura on the site: the `[[body-font]…]` tag (Text style `body`)
    if (STD_PAGES_IMPORT && text(block) === text(b) && !b.closest('a') && !b.querySelector('a, .urw-egyptienne')) {
      b.before(doc.createTextNode('[[body-font]'));
      b.after(doc.createTextNode(']'));
      return;
    }
    if (!wholeParagraphs && text(block) === text(b)) return;
    block.setAttribute('data-section-style', 'body-font-bold');
  });
}

/**
 * Plain bold (<b>) is in the body font on the source (Humanist bold), while bold is Futura on
 * the site: a label on a line of its own ("For investor inquiries:"), beside Futura bold
 * (TEACH talks "Chapter 1: Positioning…") or beside normal text (jr45 "Residency:", TEACH
 * "• Section 1 - …", CLOUT "ClotTriever Registry…"). Both become <strong> on import, so
 * plain bold is wrapped in the `[[body-font]…]` bracket tag (scripts/span-tags.js →
 * span.body-font, styles-corp.css). Not plain bold in Egyptienne or a link (the link style).
 * A paragraph that is plain bold as a whole gets the `bold-body` section style instead,
 * unless wholeParagraphs is set (small print, which stays one section).
 */
function tagPlainBoldLabels(root, wholeParagraphs) {
  if (STD_DRAFT_IMPORT) {
    reviewPlainBoldLabels(root, wholeParagraphs);
    return;
  }
  const doc = root.ownerDocument;
  [...root.querySelectorAll('b')].forEach((b) => {
    if (b.closest('.futura-bold, .standalone-link') || b.querySelector('.futura-bold') || b.parentElement.closest('b')) return;
    // plain bold in Egyptienne text is Egyptienne bold on the source (foot & ankle toolkit "To
    // learn more and request a copy…"): `[[serif]…]` inside the bold (the site's bold is Futura)
    if (b.closest('.urw-egyptienne') && !b.closest('a') && text(b)) {
      b.prepend(doc.createTextNode('[[serif]'));
      b.append(doc.createTextNode(']'));
      return;
    }
    if (b.closest('.urw-egyptienne, a') || b.querySelector('.urw-egyptienne, a') || !text(b)) return;
    // (small print authored in divs, CLOUT "Indications for Use" / "Caution": a label all the same)
    const block = b.closest(wholeParagraphs ? 'p, li, div, h1, h2, h3, h4, h5, h6' : 'p, li, h1, h2, h3, h4, h5, h6');
    if (!block || block.matches('h1, h2, h3, h4, h5, h6')) return;
    if (!wholeParagraphs && text(block) === text(b)) return;
    b.before(doc.createTextNode('[[body-font]'));
    b.after(doc.createTextNode(']'));
  });
}

/**
 * Gold text (inline colour #ffb500 / rgb(255,181,0)) is the `[[color-gold]…]` bracket tag
 * (corp authoring conventions: in news articles bold + italic alone is black, gold Futura
 * text is bold + italic inside the tag). A text is gold when its nearest colour is gold
 * (a gold span around a black one, e.g. a quote name, is not). The tag goes around the
 * formatting it fills (`[[color-gold]<span class=futura-bold>…</span>]` →
 * `[[color-gold]***…***]`), not past a paragraph, heading, list item or link.
 */
const GOLD = /^(?:#ffb500|rgb\(\s*255\s*,\s*181\s*,\s*0\s*\))$/i;
// the corp blue (#1c5687, `[[color-blue]…]`)
const BLUE = /^(?:#1c5687|rgb\(\s*28\s*,\s*86\s*,\s*135\s*\))$/i;

function ownColour(el) {
  const m = (el.getAttribute('style') || '').match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
  return m ? m[1].trim() : '';
}

// the corp purple (#85458a, `[[color-purple]…]`: CLOUT labels and figures, giving-back names)
const PURPLE = /^(?:#85458a|rgb\(\s*133\s*,\s*69\s*,\s*138\s*\))$/i;
// the corp teal (#4c7d7a, `[[color-teal]…]`: environmental programs title lines)
const TEAL = /^(?:#4c7d7a|rgb\(\s*76\s*,\s*125\s*,\s*122\s*\))$/i;
// the corp dark grey (#545857, `[[color-grey]…]`: build-your-asc icon titles)
const DARK_GREY = /^(?:#545857|rgb\(\s*84\s*,\s*88\s*,\s*87\s*\))$/i;
const LIGHT_GRAY = /^(?:#b2b4ae|rgb\(\s*178\s*,\s*180\s*,\s*174\s*\))$/i;

/** Whether a node holds text in a colour other than the given one (default gold). */
function hasOtherColour(node, own = GOLD) {
  if (node.nodeType !== 1) return false;
  const coloured = [node, ...node.querySelectorAll('[style*="color"]')]
    .filter((el) => ownColour(el) && !own.test(ownColour(el)));
  return coloured.some((el) => [...el.childNodes].some((child) => (child.nodeType === 3
    ? child.textContent.trim() : !ownColour(child) && text(child))));
}

/**
 * Wraps a run of sibling nodes in the `[[<classes>]…]` bracket tag, moving the tag out of
 * the formatting the run fills (bold, italic, spans) but not past a paragraph, heading,
 * list item, link or div. Line breaks and spaces at either end stay outside.
 */
function bracketTag(nodes, classes, root) {
  const doc = root.ownerDocument;
  const run = [...nodes];
  const loose = (n) => n.nodeName === 'BR' || (n.nodeType === 3 && !n.textContent.trim());
  while (run.length && loose(run[0])) run.shift();
  while (run.length && loose(run[run.length - 1])) run.pop();
  if (!run.length || !run.some((n) => n.textContent.trim())) return;
  const open = doc.createTextNode(`[[${classes}]`);
  const close = doc.createTextNode(']');
  run[0].before(open);
  run[run.length - 1].after(close);
  const edge = (n, dir) => {
    let s = n[dir];
    while (s && s.nodeType === 3 && !s.textContent.trim()) s = s[dir];
    return s;
  };
  let parent = open.parentElement;
  while (parent && parent !== root && parent === close.parentElement
    && !parent.matches('p, li, h1, h2, h3, h4, h5, h6, a, div')
    && !edge(open, 'previousSibling') && !edge(close, 'nextSibling')) {
    parent.before(open);
    parent.after(close);
    parent = open.parentElement;
  }
}

/**
 * A 1.25em size span on part of a paragraph or list item (e.g. a bold release dateline
 * at the start of the text) is the `[[text-1-25]…]` bracket tag (styles-corp.css). A span
 * that holds the whole paragraph is left to the p-1-25 section style (copyStyles).
 */
function tagTextSize(root) {
  // (review build, product pages: nor do the colour tags written before, Mako "Learn more
  // about Mako Total Knee", a teal link all in a 1.25em span)
  const product = stdReviewPage(root.ownerDocument);
  const squash = (value) => (product ? value.replace(/\[\[[^\][]+\]|\]/g, '') : value)
    .replace(/[\s\u00a0]+/g, '');
  // (review build: the size tags of the review pages, before main's 0.8em tag)
  const tags = STD_DRAFT_IMPORT ? SIZE_TAGS.filter(([cls]) => cls !== 'fontsize-8em') : SIZE_TAGS;
  tags.forEach(([cls, tag]) => {
    [...root.querySelectorAll(`.${cls}`)].forEach((span) => {
      if (span.parentElement.closest(`.${cls}`) || !text(span)) return;
      // a Heading 4 all in a 1.25em / 1.5em span (Mako surgeon campaign "Cut less", "For more
      // procedural videos…"): the tag on the heading text (template CSS sizes it)
      const h4 = span.closest('h4');
      if (h4 && ['text-1-25', 'text-1-5'].includes(tag) && squash(h4.textContent) === squash(span.textContent)) {
        bracketTag([span], tag, root);
        return;
      }
      // a size span inside a Heading 2 / 3 (not the heading's own size style): its tag, sized
      // relative to the heading (template CSS; build-your-asc "ASC New Build Playbook" 1.75em)
      // (not in the review build: there a heading's size is its Text style size, headingSpanSizes)
      const heading = !STD_DRAFT_IMPORT && span.closest('h2, h3');
      if (heading) {
        const own = headingSizes().filter(([t]) => t === heading.tagName).map(([, c]) => c);
        if (!own.includes(cls) && HEADING_TAGS.includes(tag)) {
          bracketTag([...span.childNodes], tag, root);
        }
        return;
      }
      const block = span.closest('p, li');
      if (!block || span.closest('h1, h2, h3, h4, h5, h6')) return;
      if (squash(block.textContent) === squash(span.textContent)) return;
      // the span's content without the line breaks (alone or in formatting) at its ends, so they
      // stay outside the tag (TEACH talks: "View more information<br>[[text-0-8]• TSA…]")
      // (review build: the span itself, as before the merge)
      if (STD_DRAFT_IMPORT) {
        bracketTag([span], tag, root);
        return;
      }
      const nodes = [...span.childNodes];
      const blank = (n) => !n.textContent.trim() && !(n.nodeType === 1 && n.querySelector('img'));
      while (nodes.length && blank(nodes[0])) nodes.shift();
      while (nodes.length && blank(nodes[nodes.length - 1])) nodes.pop();
      bracketTag(nodes, tag, root);
    });
  });
}

/**
 * Wraps a run of sibling nodes in a `span.gold-text` marker (line breaks and spaces at
 * either end stay outside).
 */
function markGold(nodes, root) {
  const run = [...nodes];
  const loose = (n) => n.nodeName === 'BR' || (n.nodeType === 3 && !n.textContent.trim());
  while (run.length && loose(run[0])) run.shift();
  while (run.length && loose(run[run.length - 1])) run.pop();
  if (!run.length || !run.some((n) => n.textContent.trim())) return;
  const mark = root.ownerDocument.createElement('span');
  mark.className = 'gold-text';
  run[0].before(mark);
  mark.append(...run);
}

/**
 * The gold runs (span.gold-text, tagGoldText) as Bold + Italic: inside a bold run only the
 * italic is added, elsewhere both (bold inside the run then merges into it). Runs already
 * Bold + Italic throughout stay as they are. Call once the source bold is <strong>.
 */
function goldBoldItalic(root) {
  const doc = root.ownerDocument;
  const inside = (node, tag) => {
    for (let el = node.parentElement; el && el !== root; el = el.parentElement) {
      if (el.tagName === tag) return true;
    }
    return false;
  };
  root.querySelectorAll('span.gold-text').forEach((mark) => {
    const texts = [];
    const walker = doc.createTreeWalker(mark, 4);
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      if (t.textContent.trim()) texts.push(t);
    }
    if (!texts.length || texts.every((t) => inside(t, 'STRONG') && inside(t, 'EM'))) return;
    const em = doc.createElement('em');
    em.append(...mark.childNodes);
    if (inside(mark, 'STRONG')) {
      mark.append(em);
      return;
    }
    const strong = doc.createElement('strong');
    strong.append(em);
    mark.append(strong);
  });
}

/**
 * Whether all the text of a gold element is regular weight (no Futura bold, b or strong on it
 * or inside it).
 */
function regularText(el, root) {
  const walker = root.ownerDocument.createTreeWalker(el, 4);
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    const bold = t.nodeValue.trim() && t.parentElement.closest('.futura-bold, b, strong');
    if (bold && root.contains(bold)) return false;
  }
  return true;
}

/**
 * @param {Element} root The rich text
 * @param {{ regular: boolean }} options regular (review build, product pages): gold text in the
 *   regular weight is the gold Text style colour (tagStdColours), not Bold + Italic (Mako's gold
 *   "click here" link inside a sentence)
 */
function markGoldRuns(root, { regular = false } = {}) {
  const tagged = new Set();
  const wrap = (nodes) => markGold(nodes, root);
  // `tagged`: the nodes already inside a gold tag (a gold element in them needs no tag of its own)
  const wrapRun = (nodes) => {
    nodes.filter((n) => n.nodeType === 1).forEach((n) => tagged.add(n));
    wrap(nodes);
  };
  root.querySelectorAll('[style*="color"]').forEach((el) => {
    if (!GOLD.test(ownColour(el)) || [...tagged].some((t) => t.contains(el))) return;
    if (regular && !hasOtherColour(el) && regularText(el, root)) {
      el.setAttribute('data-gold-regular', '');
      return;
    }
    if (!hasOtherColour(el)) {
      wrapRun([el]);
      return;
    }
    // mixed: each run of children without another colour; a gold element inside a child in
    // another colour gets its own tag (jr45 season 3 February: gold "knee procedures" in a
    // black span in a gold span)
    let run = [];
    [...el.childNodes].forEach((child) => {
      if (hasOtherColour(child)) {
        wrapRun(run);
        run = [];
      } else run.push(child);
    });
    wrapRun(run);
  });
}

/** Other builds: the text in one colour (`own`) → its bracket tag (the semantic transformer
 * turns it into the formatting). */
function tagColourText(root, own, tag) {
  const tagged = new Set();
  const wrap = (nodes) => bracketTag(nodes, tag, root);
  // `tagged`: the nodes already inside a gold tag (a gold element in them needs no tag of its own)
  const wrapRun = (nodes) => {
    nodes.filter((n) => n.nodeType === 1).forEach((n) => tagged.add(n));
    wrap(nodes);
  };
  root.querySelectorAll('[style*="color"]').forEach((el) => {
    if (!own.test(ownColour(el)) || [...tagged].some((t) => t.contains(el))) return;
    if (!hasOtherColour(el, own)) {
      wrapRun([el]);
      return;
    }
    // mixed: each run of children without another colour; a gold element inside a child in
    // another colour gets its own tag (jr45 season 3 February: gold "knee procedures" in a
    // black span in a gold span)
    let run = [];
    [...el.childNodes].forEach((child) => {
      if (hasOtherColour(child, own)) {
        wrapRun(run);
        run = [];
      } else run.push(child);
    });
    wrapRun(run);
  });
}

// in review (product pages): inline text colours that are standard Text style colours (exact
// stryker.com values; corp-text-markers.js turns the tag into the colour word). Gold is Bold +
// Italic (tagGoldText); black and charcoal (#323232, typed by authors) are the default text
const STD_COLOURS = {
  '1c5687': 'blue',
  '85458a': 'purple',
  '4c7d7a': 'teal',
  545857: 'grey',
  ffffff: 'white',
  edeeec: 'light-gray',
  af6d04: 'dark-gold',
  b2b4ae: 'mid-grey',
  dfe1de: 'pale-grey',
  // the rarer text colours authors set on stryker.com, kept at their exact values (Stryker's
  // content export: charcoal on 59 pages, the others on one to 14 pages each)
  323232: 'charcoal',
  212121: 'jet',
  '000000@54': 'black54',
  545454: 'dimgrey',
  '8b8b8b': 'steelgrey',
  f0f0f0: 'smoke',
  ebebeb: 'mist',
  '954f72': 'plum',
  '005274': 'petrol',
  '005293': 'ocean',
};

function hexOf(value) {
  const v = (value || '').trim().toLowerCase();
  let m = v.match(/^#([0-9a-f]{3})$/);
  if (m) return m[1].split('').map((c) => c + c).join('');
  m = v.match(/^#([0-9a-f]{6})$/);
  if (m) return m[1];
  m = v.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?/);
  if (!m) return '';
  const hex = m.slice(1, 4).map((n) => Number(n).toString(16).padStart(2, '0')).join('');
  // a see-through colour keeps its opacity (rgba(0, 0, 0, 0.54) is not black)
  const alpha = m[4] === undefined ? 1 : Number(m[4]);
  return alpha < 1 ? `${hex}@${Math.round(alpha * 100)}` : hex;
}

/**
 * Each run in a standard (non-gold) colour gets its colour tag (review build, product pages).
 * A text takes its nearest colour: an element is tagged only when some of its own text is in
 * its colour (a white span whose text is all in a black span inside it, "How can we help
 * you?" on SafeAir, is black text); black is tagged only inside another tagged colour.
 */
export function tagStdColours(root, { gold = false } = {}) {
  const coloured = (el) => ownColour(el) !== '';
  const nearest = (node) => {
    for (let el = node.parentElement; el && el !== root; el = el.parentElement) {
      if (el.matches('[style*="color"]') && coloured(el)) return el;
    }
    return null;
  };
  const owners = new Set();
  const walker = root.ownerDocument.createTreeWalker(root, 4);
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    const owner = t.nodeValue.trim() && nearest(t);
    if (owner) owners.add(owner);
  }
  const tagged = [];
  const depth = (el) => {
    let n = 0;
    for (let e = el; e && e !== root; e = e.parentElement) n += 1;
    return n;
  };
  // outer colours first, so a black run inside a tagged colour knows it is inside one
  [...owners].sort((x, y) => depth(x) - depth(y)).forEach((el) => {
    const hex = hexOf(ownColour(el));
    // gold too where the caller has no Bold + Italic step (banner headlines)
    const goldRun = GOLD.test(ownColour(el)) && (gold || el.hasAttribute('data-gold-regular'));
    el.removeAttribute('data-gold-regular');
    const name = (goldRun ? 'gold' : STD_COLOURS[hex])
      || (hex === '000000' && tagged.some((t) => t.contains(el)) ? 'black' : '');
    if (!name || (!goldRun && GOLD.test(ownColour(el)))) return;
    bracketTag([el], `color-${name}`, root);
    tagged.push(el);
  });
}

/**
 * Gold text → `[[color-gold]…]`, purple → `[[color-purple]…]`, dark grey → `[[color-grey]…]`.
 * Review build: the gold runs as before (markGoldRuns: Bold + Italic, goldBoldItalic; the other
 * colours are tagStdColours').
 */
function tagGoldText(root, options) {
  if (STD_DRAFT_IMPORT) {
    markGoldRuns(root, options);
    return;
  }
  tagColourText(root, GOLD, 'color-gold');
  tagColourText(root, PURPLE, 'color-purple');
  tagColourText(root, DARK_GREY, 'color-grey');
}

function reviewCleanRichText(root, { wholeParagraphs = false } = {}) {
  const blocks = [...root.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li')].filter((el) => text(el));
  const centred = blocks.length > 0
    && blocks.every((el) => /text-align:\s*center/i.test(el.getAttribute('style') || ''));
  const size = copyStyles(root);
  const doc = root.ownerDocument;
  // links without an address (<a> wrappers, e.g. a Large Headline title) are plain text
  root.querySelectorAll('a:not([href]), a[href=""]').forEach(unwrap);

  // a line break typed inside the formatting ("<span class=futura-bold>About Stryker<br></span>",
  // possibly followed by empty size spans, or nested: <b><span>…<br></span></b>) belongs
  // after it: inside <strong> it would be lost on import, merging the label into the next
  // line. Innermost formatting first, so the break moves out of every level; done before
  // the plain-bold labels are found (a "<b>About Stryker<br></b>" label is on its own line).
  // A space typed at the end of the formatting ("2023&nbsp;</span>–") stays between the words.
  const emptyElement = (node) => node.nodeType === 1 && node.nodeName !== 'BR'
    && !node.textContent.trim() && !node.querySelector('img, br');
  const trailingSpace = /[\s\u00a0]+$/;
  // A coloured span counts too: it becomes a bracket tag around the bold (the neurosurgical
  // events card titles, "<span style=color:#ffb500>…Series<br></span>").
  [...root.querySelectorAll('span.futura-bold, span[style*="color"], b, i, em, strong')].reverse().forEach((el) => {
    let last = el.lastChild;
    while (last && (last.nodeName === 'BR' || emptyElement(last)
      || (last.nodeType === 3 && !last.textContent.trim()))) {
      if (emptyElement(last)) {
        // an empty element that only held a space (e.g. <sup>&nbsp;</sup>) keeps the space
        if (/[\s\u00a0]/.test(last.textContent) && !(el.nextSibling && /^[\s\u00a0]/.test(el.nextSibling.textContent))) {
          el.after(doc.createTextNode(' '));
        }
        last.remove();
      } else el.after(last);
      last = el.lastChild;
    }
    if (last && last.nodeType === 3 && trailingSpace.test(last.textContent)) {
      last.textContent = last.textContent.replace(trailingSpace, '');
      el.after(doc.createTextNode(' '));
    }
  });
  tagPlainBoldLabels(root, wholeParagraphs);
  tagGoldText(root, { regular: stdReviewPage(doc) });
  if (stdProductPage(doc)) tagStdColours(root);
  tagTextSize(root);
  // in review (product pages): a list item that is only a link, bold inside it (Pangea's
  // "Hospital resources": <li><a><b>Pangea Product Brochure</b></a></li>, a bold teal text link
  // on stryker.com), is a plain link: a bold link alone is a button by the authoring
  // conventions, and there is no bold text link convention
  if (stdProductPage(doc)) {
    root.querySelectorAll('li').forEach((li) => {
      const links = li.querySelectorAll('a[href]');
      if (links.length !== 1 || text(li) !== text(links[0])) return;
      links[0].querySelectorAll('b, strong').forEach((bold) => bold.replaceWith(...bold.childNodes));
    });
  }

  // standalone links (span.standalone-link: Futura bold, uppercase, teal, with a
  // triangle — e.g. "Read the full report") → bold + underline link, the authoring
  // convention for that CTA (a.link-strong): <strong><a><u>text</u></a></strong>
  const standalone = new Set();
  root.querySelectorAll('.standalone-link').forEach((span) => {
    const a = span.closest('a') || span.querySelector('a');
    if (a) standalone.add(a);
  });
  standalone.forEach((a) => {
    const u = doc.createElement('u');
    while (a.firstChild) u.append(a.firstChild);
    a.append(u);
    const strong = doc.createElement('strong');
    a.replaceWith(strong);
    strong.append(a);
  });

  // a Futura bold link alone on its line (Mako refreshers "REGISTER": teal Futura bold
  // text, not a button, no arrow) → bold + underline link, as the standalone links above (a
  // bold link alone would become a button), in a section with the `no-arrow` style; Text style tags
  // around it don't count (the link bars' "[[color-light-gray]ABOUT]": Invision, teal Futura bold
  // jump links on stryker.com)
  const squashed = (el) => el.textContent.replace(/\[\[[^\]]*\]|\]/g, '').replace(/[\s\u00a0]+/g, '');
  root.querySelectorAll('.futura-bold a[href], a[href] .futura-bold').forEach((el) => {
    const a = el.closest('a[href]');
    const block = a.closest('p, li');
    if (standalone.has(a) || a.querySelector('u, img') || !block || !squashed(a)
      || squashed(block) !== squashed(a)) return;
    standalone.add(a);
    a.setAttribute('data-btn-style', 'no-arrow');
    const u = doc.createElement('u');
    while (a.firstChild) u.append(a.firstChild);
    a.append(u);
    // standardised pages build: a colour around the link (the link bars' light grey span) is not
    // the link's on stryker.com, which draws it in its own teal: its tag goes, with its closing ]
    if (STD_PAGES_IMPORT) {
      const walker = doc.createTreeWalker(block, 4);
      const texts = [];
      for (let t = walker.nextNode(); t; t = walker.nextNode()) texts.push(t);
      const at = texts.findIndex((t) => a.contains(t));
      let open = 0;
      texts.forEach((t, n) => {
        if (a.contains(t)) return;
        if (n < at) {
          t.textContent = t.textContent.replace(/\[\[color-[a-z0-9-]+\]/g, () => {
            open += 1;
            return '';
          });
          return;
        }
        while (open > 0 && t.textContent.includes(']')) {
          t.textContent = t.textContent.replace(']', '');
          open -= 1;
        }
      });
    }
  });

  // staging build (draft pages): a Heading 2 that is Futura bold throughout, in no size of its own,
  // is a plain Heading 2 (already Futura bold on corp pages); Bold on all of it would make it the
  // 35px display heading of Columns (h2.columns-bold, the 2.5x Futura bold lines), e.g. the
  // 24.5px "Our educational programs prepare you for what's next" of the Neuroelite program
  if (STD_DRAFT_IMPORT) {
    const squash = (t) => (t || '').replace(/[\s\u00a0]+/g, '');
    root.querySelectorAll('h2').forEach((h) => {
      const bolds = [...h.querySelectorAll('span.futura-bold')]
        .filter((el) => !el.parentElement.closest('.futura-bold'));
      const sized = h.querySelector('[class*="fontsize-"]') || h.closest('[class*="fontsize-"]')
        || /\[\[[^\]]*\b(text|headline|size)-/.test(h.textContent)
        // a coloured heading (gold → Bold + Italic) keeps its Bold
        || h.querySelector('[style*="color"]') || h.closest('[style*="color"]');
      if (!sized && bolds.length && squash(bolds.map((el) => el.textContent).join('')) === squash(h.textContent)) {
        bolds.forEach(unwrap);
      }
    });
  }
  // span.futura-bold → <strong>: on corp pages <strong> is Futura bold in the text colour
  // (styles-corp.css); gold text → Bold + Italic (gold, the authoring convention).
  // <b> → <strong>.
  // review build, product pages: a Futura bold run stays Futura bold inside an Egyptienne line
  // (stryker.com large headlines: "<span class=futura-bold>SafeAir</span> smoke evacuation"):
  // its own tag, which corp-text-markers.js turns into the `sans` word only inside a serif or
  // body run (elsewhere Bold is Futura already)
  if (stdProductPage(root.ownerDocument)) {
    root.querySelectorAll('span.futura-bold').forEach((el) => {
      if (el.parentElement.closest('.futura-bold') || !el.textContent.trim()) return;
      el.prepend(root.ownerDocument.createTextNode('[[std-sans]'));
      el.append(root.ownerDocument.createTextNode(']'));
    });
  }
  root.querySelectorAll('span.futura-bold').forEach((el) => rename(el, 'strong'));
  root.querySelectorAll('b').forEach((el) => rename(el, 'strong'));
  root.querySelectorAll('i').forEach((el) => rename(el, 'em'));
  goldBoldItalic(root);
  root.querySelectorAll('span, font').forEach(unwrap);
  // bold inside bold (e.g. <b><span class="futura-bold">) is one bold run
  root.querySelectorAll('strong strong, em em').forEach(unwrap);
  // a heading that is bold throughout keeps the bold (Futura); empty formatting goes
  root.querySelectorAll('strong, em').forEach((el) => { if (!el.textContent.trim() && !el.querySelector('img, br')) el.remove(); });

  root.querySelectorAll('a[href]').forEach((a) => {
    a.setAttribute('href', newTabHref(a, absoluteAsset(a.getAttribute('href'))));
  });
  root.querySelectorAll('*').forEach((el) => {
    const keep = KEEP_ATTRS[el.tagName] || [];
    [...el.attributes].forEach((attr) => {
      if (!keep.includes(attr.name)) el.removeAttribute(attr.name);
    });
  });

  // trailing <br> and empty paragraphs (&nbsp; spacers)
  root.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li').forEach((el) => {
    while (el.lastChild && (el.lastChild.nodeName === 'BR' || (el.lastChild.nodeType === 3 && !el.lastChild.textContent.trim()))) {
      el.lastChild.remove();
    }
    if (!text(el) && !el.querySelector('img')) el.remove();
  });
  return { centred, size };
}

function cleanRichText(root, { wholeParagraphs = false } = {}) {
  if (STD_DRAFT_IMPORT) return reviewCleanRichText(root, { wholeParagraphs });
  const blocks = [...root.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li')].filter((el) => text(el));
  const centred = blocks.length > 0
    && blocks.every((el) => /text-align:\s*center/i.test(el.getAttribute('style') || ''));
  // all right-aligned (environmental programs "*As of 12/31/24…"): the section style `right`
  const right = blocks.length > 0
    && blocks.every((el) => /text-align:\s*right/i.test(el.getAttribute('style') || ''));
  const size = copyStyles(root);
  const doc = root.ownerDocument;
  // links without an address (<a> wrappers, e.g. a Large Headline title) are plain text
  root.querySelectorAll('a:not([href]), a[href=""]').forEach(unwrap);

  // a line break typed inside the formatting ("<span class=futura-bold>About Stryker<br></span>",
  // possibly followed by empty size spans, or nested: <b><span>…<br></span></b>) belongs
  // after it: inside <strong> it would be lost on import, merging the label into the next
  // line. Innermost formatting first, so the break moves out of every level; done before
  // the plain-bold labels are found (a "<b>About Stryker<br></b>" label is on its own line).
  // A space typed at the end of the formatting ("2023&nbsp;</span>–") stays between the words.
  const emptyElement = (node) => node.nodeType === 1 && node.nodeName !== 'BR'
    && !node.textContent.trim() && !node.querySelector('img, br');
  const trailingSpace = /[\s\u00a0]+$/;
  // A coloured span counts too: it becomes a bracket tag around the bold (the neurosurgical
  // events card titles, "<span style=color:#ffb500>…Series<br></span>").
  [...root.querySelectorAll('span.futura-bold, span[style*="color"], b, i, em, strong')].reverse().forEach((el) => {
    let last = el.lastChild;
    while (last && (last.nodeName === 'BR' || emptyElement(last)
      || (last.nodeType === 3 && !last.textContent.trim()))) {
      if (emptyElement(last)) {
        // an empty element that only held a space (e.g. <sup>&nbsp;</sup>) keeps the space
        if (/[\s\u00a0]/.test(last.textContent) && !(el.nextSibling && /^[\s\u00a0]/.test(el.nextSibling.textContent))) {
          el.after(doc.createTextNode(' '));
        }
        last.remove();
      } else el.after(last);
      last = el.lastChild;
    }
    if (last && last.nodeType === 3 && trailingSpace.test(last.textContent)) {
      last.textContent = last.textContent.replace(trailingSpace, '');
      el.after(doc.createTextNode(' '));
    }
  });
  tagPlainBoldLabels(root, wholeParagraphs);
  tagGoldText(root, { regular: stdReviewPage(doc) });
  if (stdProductPage(doc)) tagStdColours(root);
  tagTextSize(root);
  // in review (product pages): a list item that is only a link, bold inside it (Pangea's
  // "Hospital resources": <li><a><b>Pangea Product Brochure</b></a></li>, a bold teal text link
  // on stryker.com), is a plain link: a bold link alone is a button by the authoring
  // conventions, and there is no bold text link convention
  if (stdProductPage(doc)) {
    root.querySelectorAll('li').forEach((li) => {
      const links = li.querySelectorAll('a[href]');
      if (links.length !== 1 || text(li) !== text(links[0])) return;
      links[0].querySelectorAll('b, strong').forEach((bold) => bold.replaceWith(...bold.childNodes));
    });
  }

  // standalone links (span.standalone-link: Futura bold, uppercase, teal, with a
  // triangle — e.g. "Read the full report") → bold + underline link, the authoring
  // convention for that CTA (a.link-strong): <strong><a><u>text</u></a></strong>
  const standalone = new Set();
  root.querySelectorAll('.standalone-link').forEach((span) => {
    // every link of the span (TEACH talks: "• TSA • RSA • ReUnion S" in one span)
    const links = span.closest('a') ? [span.closest('a')] : [...span.querySelectorAll('a')];
    links.forEach((a) => standalone.add(a));
  });
  // the bullets of a link group (TEACH talks "• TSA • RSA • ReUnion S"): plain bold on the
  // source (<b>: Humanist bold, not Futura) in the span's colour (#1c5687: `color-blue`)
  root.querySelectorAll('.standalone-link').forEach((span) => {
    if (span.closest('a')) return;
    const walker = doc.createTreeWalker(span, 4);
    const bullets = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.parentElement.closest('a') && n.textContent.includes('•')) bullets.push(n);
    }
    let coloured = span;
    while (coloured && coloured !== root && !ownColour(coloured)) coloured = coloured.parentElement;
    const blue = coloured && coloured !== root && BLUE.test(ownColour(coloured));
    bullets.forEach((n) => {
      const bullet = n.splitText(n.textContent.indexOf('•'));
      bullet.splitText(1);
      bracketTag([bullet], blue ? 'color-blue,body-font' : 'body-font', root);
    });
  });
  standalone.forEach((a) => {
    const u = doc.createElement('u');
    while (a.firstChild) u.append(a.firstChild);
    a.append(u);
    const strong = doc.createElement('strong');
    a.replaceWith(strong);
    strong.append(a);
  });

  // a Futura bold link alone on its line (Mako refreshers "REGISTER": teal Futura bold
  // text, not a button, no arrow) → bold + underline link, as the standalone links above (a
  // bold link alone would become a button), in a section with the `no-arrow` style
  const squashed = (el) => el.textContent.replace(/[\s\u00a0]+/g, '');
  root.querySelectorAll('.futura-bold a[href], a[href] .futura-bold').forEach((el) => {
    const a = el.closest('a[href]');
    const block = a.closest('p, li');
    if (standalone.has(a) || a.querySelector('u, img') || !block || !squashed(a)
      || squashed(block) !== squashed(a)) return;
    standalone.add(a);
    a.setAttribute('data-btn-style', 'no-arrow');
    const u = doc.createElement('u');
    while (a.firstChild) u.append(a.firstChild);
    a.append(u);
  });

  // staging build (draft pages): a Heading 2 that is Futura bold throughout, in no size of its own,
  // is a plain Heading 2 (already Futura bold on corp pages); Bold on all of it would make it the
  // 35px display heading of Columns (h2.columns-bold, the 2.5x Futura bold lines), e.g. the
  // 24.5px "Our educational programs prepare you for what's next" of the Neuroelite program
  if (STD_DRAFT_IMPORT) {
    const squash = (t) => (t || '').replace(/[\s\u00a0]+/g, '');
    root.querySelectorAll('h2').forEach((h) => {
      const bolds = [...h.querySelectorAll('span.futura-bold')]
        .filter((el) => !el.parentElement.closest('.futura-bold'));
      const sized = h.querySelector('[class*="fontsize-"]') || h.closest('[class*="fontsize-"]')
        || /\[\[[^\]]*\b(text|headline|size)-/.test(h.textContent)
        // a coloured heading (gold → Bold + Italic) keeps its Bold
        || h.querySelector('[style*="color"]') || h.closest('[style*="color"]');
      if (!sized && bolds.length && squash(bolds.map((el) => el.textContent).join('')) === squash(h.textContent)) {
        bolds.forEach(unwrap);
      }
    });
  }
  // span.futura-bold → <strong>: on corp pages <strong> is Futura bold in the text colour
  // (styles-corp.css). (news-detail-sections.js makes it <strong><em> for its own template
  // CSS; without it bold + italic renders gold, the authoring convention.) <b> → <strong>.
  // review build, product pages: a Futura bold run stays Futura bold inside an Egyptienne line
  // (stryker.com large headlines: "<span class=futura-bold>SafeAir</span> smoke evacuation"):
  // its own tag, which corp-text-markers.js turns into the `sans` word only inside a serif or
  // body run (elsewhere Bold is Futura already)
  if (stdProductPage(root.ownerDocument)) {
    root.querySelectorAll('span.futura-bold').forEach((el) => {
      if (el.parentElement.closest('.futura-bold') || !el.textContent.trim()) return;
      el.prepend(root.ownerDocument.createTextNode('[[std-sans]'));
      el.append(root.ownerDocument.createTextNode(']'));
    });
  }
  root.querySelectorAll('span.futura-bold').forEach((el) => rename(el, 'strong'));
  root.querySelectorAll('b').forEach((el) => rename(el, 'strong'));
  root.querySelectorAll('i').forEach((el) => rename(el, 'em'));
  // review build: the gold runs (markGoldRuns) → Bold + Italic
  if (STD_DRAFT_IMPORT) goldBoldItalic(root);
  root.querySelectorAll('span, font').forEach(unwrap);
  // bold inside bold (e.g. <b><span class="futura-bold">) is one bold run
  root.querySelectorAll('strong strong, em em').forEach(unwrap);
  // a heading that is bold throughout keeps the bold (Futura); empty formatting goes
  root.querySelectorAll('strong, em').forEach((el) => { if (!el.textContent.trim() && !el.querySelector('img, br')) el.remove(); });

  root.querySelectorAll('a[href]').forEach((a) => {
    a.setAttribute('href', newTabHref(a, absoluteAsset(a.getAttribute('href'))));
  });
  root.querySelectorAll('*').forEach((el) => {
    const keep = KEEP_ATTRS[el.tagName] || [];
    [...el.attributes].forEach((attr) => {
      if (!keep.includes(attr.name)) el.removeAttribute(attr.name);
    });
  });

  // trailing <br> and empty paragraphs (&nbsp; spacers)
  root.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li').forEach((el) => {
    while (el.lastChild && (el.lastChild.nodeName === 'BR' || (el.lastChild.nodeType === 3 && !el.lastChild.textContent.trim()))) {
      el.lastChild.remove();
    }
    if (!text(el) && !el.querySelector('img')) el.remove();
  });
  return { centred, right, size };
}

/** The rich-text content of a component as top-level block elements. */
/**
 * Paragraphs that are plain bold (<b>, not span.futura-bold) as a whole: on the source
 * they stay in the body font (Humanist bold). Both kinds of bold become <strong> on
 * import, so these get the `bold-body` section style instead.
 */
function plainBoldParagraphs(root) {
  const squash = (value) => value.replace(/[\s\u00a0]+/g, '');
  return new Set([...root.querySelectorAll('p')].filter((p) => {
    const all = squash(p.textContent);
    if (!all || p.querySelector('.futura-bold')) return false;
    const bold = [...p.querySelectorAll('b')].filter((b) => !b.parentElement.closest('b'));
    return squash(bold.map((b) => b.textContent).join('')) === all;
  }));
}

/**
 * h3 headings set in Egyptienne on the source (the whole text in span.urw-egyptienne, no
 * bold): the template's h3 is Futura bold, so their section gets the `h-serif` style.
 * An h2 without bold is Egyptienne light on the long-page-detail pages (their own h2 font,
 * e.g. the Mako thank-you page): `h-serif` as well (the corp h2 is Futura bold).
 */
function serifHeadings(root) {
  const squash = (value) => value.replace(/[\s\u00a0]+/g, '');
  return new Set([...root.querySelectorAll('h2, h3')].filter((h) => {
    if (!text(h)) return false;
    if (h.tagName === 'H2') {
      // an underlined h2 is a section title (Futura bold, long-page-detail-corp-sections.js)
      if (h.querySelector('u')) return false;
      // serif unless all of it is bold (a bold phrase inside stays Futura bold)
      const bold = [...h.querySelectorAll('.futura-bold, b, strong')]
        .filter((b) => !b.parentElement.closest('.futura-bold, b, strong'));
      return squash(bold.map((b) => b.textContent).join('')) !== squash(h.textContent);
    }
    if (h.querySelector('.futura-bold, b, strong')) return false;
    const spans = [...h.querySelectorAll('.urw-egyptienne')].filter((span) => !span.parentElement.closest('.urw-egyptienne'));
    return squash(spans.map((span) => span.textContent).join('')) === squash(h.textContent);
  }));
}

// press-release boilerplate labels; a few pages set them as h3 headings, the rest as a
// Futura bold label paragraph
const LABEL_HEADING = /^(about stryker|media contacts?|contacts?|investor contacts?)\s*:?$/i;

/**
 * "About Stryker" / "Media contact" headings → a paragraph with the same content, so they
 * import like on the other news pages (span.futura-bold → <p><em><strong>, Futura bold).
 */
function labelHeadingsToParagraphs(root) {
  root.querySelectorAll('h2, h3, h4, h5, h6').forEach((h) => {
    if (!LABEL_HEADING.test(text(h))) return;
    // product pages: an underlined heading is a section title ("Contact", SafeAir), not a
    // press-release label
    if (stdProductPage(root.ownerDocument) && h.querySelector('u')) return;
    const p = root.ownerDocument.createElement('p');
    while (h.firstChild) p.append(h.firstChild);
    // the heading's own size span (e.g. fontsize-8em) is not copy size: the label is 14px
    p.querySelectorAll('span[class*="fontsize-"]').forEach(unwrap);
    if (!p.querySelector('.futura-bold')) {
      p.querySelectorAll('b, strong').forEach(unwrap);
      const bold = root.ownerDocument.createElement('span');
      bold.className = 'futura-bold';
      while (p.firstChild) bold.append(p.firstChild);
      p.append(bold);
    }
    h.replaceWith(p);
  });
}

/**
 * In review (staging build only): an element's words without its footnote numbers, so a size
 * span around a heading's words counts as the whole heading when a <sup> follows it (LUCAS 3
 * "Shown to improve CPR quality, on the move and over long durations⁵⁻⁸"); other builds: its text.
 */
function footnoteFree(el) {
  if (!STD_DRAFT_IMPORT) return el.textContent;
  const copy = el.cloneNode(true);
  copy.querySelectorAll('sup').forEach((sup) => sup.remove());
  return copy.textContent;
}

/**
 * In review (staging build only): the size of a heading whose whole text is in one source size
 * span (e.g. LIFEPAK 35's h3 "The big, tough touchscreen" in span.fontsize-1-25em, 26.25px), as
 * its Text style size tag (`text-1-25`), for headings in a column row's cells (rowCopyStyle).
 * @param {Element} root The rich text
 * @returns {Map<Element, string>} The headings and their size tags
 */
function headingSpanSizes(root) {
  const squash = (value) => value.replace(/[\s\u00a0]+/g, '');
  const sizes = new Map();
  root.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((h) => {
    const spans = [...h.querySelectorAll('[class*="fontsize-"]')]
      .filter((span) => /\bfontsize-\d+(?:-\d+)?em\b/.test(span.className)
        && !span.parentElement.closest('[class*="fontsize-"]'));
    const classes = new Set(spans.map((span) => span.className.match(/\bfontsize-(\d+(?:-\d+)?)em\b/)[1]));
    if (classes.size !== 1 || squash(spans.map(footnoteFree).join('')) !== squash(footnoteFree(h))) return;
    let [n] = [...classes];
    // review build, product pages: size spans nested around the whole text multiply, as on
    // stryker.com (Mako "More applications in a single system": 1.5em in 1em, 31.5px)
    if (spans.length === 1 && stdReviewPage(root.ownerDocument)) {
      let factor = 1;
      let span = spans[0];
      while (span) {
        const m = span.className.match(/\bfontsize-(\d+)(?:-(\d+))?em\b/);
        if (m) factor *= m[1] === '8' && !m[2] ? 0.8 : Number(`${m[1]}.${m[2] || 0}`);
        const outer = span;
        span = [...outer.querySelectorAll('[class*="fontsize-"]')]
          .find((inner) => /\bfontsize-\d+(?:-\d+)?em\b/.test(inner.className)
            && squash(footnoteFree(inner)) === squash(footnoteFree(h))
            && inner.parentElement.closest('[class*="fontsize-"]') === outer);
      }
      const STEPS = ['0-8', '1', '1-25', '1-5', '1-75', '2', '2-5'];
      const off = (step) => Math.abs(Math.log(Number(step.replace('-', '.')) / factor));
      n = STEPS.reduce((x, y) => (off(y) < off(x) ? y : x)).replace('0-8', '8');
      if (n === '1') return;
    }
    sizes.set(h, `text-${n === '8' ? '0-8' : n}`);
  });
  return sizes;
}

/**
 * h2 headings the source sets at 0.8em (the whole text in span.fontsize-8em, e.g. a news
 * subtitle): their own section with the `h2-0-8` style (styles-corp.css).
 */
function smallHeadings(root) {
  const squash = (value) => value.replace(/[\s\u00a0]+/g, '');
  const styles = new Map();
  root.querySelectorAll('h1, h2, h3').forEach((h) => {
    if (!text(h)) return;
    const match = headingSizes().find(([tag, cls]) => {
      if (h.tagName !== tag) return false;
      const spans = [...h.querySelectorAll(`.${cls}`)].filter((span) => !span.parentElement.closest(`.${cls}`));
      return squash(spans.map(footnoteFree).join('')) === squash(footnoteFree(h));
    });
    if (match) styles.set(h, match[2]);
  });
  return styles;
}

/**
 * A paragraph that opens with a styled lead (the whole run in one source size / font
 * span, e.g. an Egyptienne 21px subtitle) followed by a blank line (<br><br>) and the
 * article text is split there, so the lead gets its own copy style.
 */
function splitStyledLeads(root) {
  const doc = root.ownerDocument;
  const styled = [...SIZE_STYLES, ...FONT_STYLES].map(([cls]) => `.${cls}`).join(', ');
  [...root.children].filter((el) => el.tagName === 'P').forEach((p) => {
    const nodes = [...p.childNodes];
    const at = nodes.findIndex((node, i) => node.nodeName === 'BR'
      && nodes.slice(i + 1).find((next) => next.nodeType !== 3 || next.textContent.trim())?.nodeName === 'BR');
    if (at < 1) return;
    const lead = doc.createElement('p');
    nodes.slice(0, at).forEach((node) => lead.append(node));
    const leadText = text(lead).replace(/[\s\u00a0]+/g, '');
    const covered = [...lead.querySelectorAll(styled)]
      .filter((span) => !span.parentElement.closest(styled))
      .map((span) => span.textContent).join('').replace(/[\s\u00a0]+/g, '');
    if (!leadText || covered !== leadText || !text(p)) {
      p.prepend(...lead.childNodes);
      return;
    }
    // drop the blank-line breaks between the lead and the text
    while (p.firstChild && (p.firstChild.nodeName === 'BR' || (p.firstChild.nodeType === 3 && !p.firstChild.textContent.trim()))) p.firstChild.remove();
    p.before(lead);
  });
}

/**
 * A link-group label that shares its paragraph with the group's first link (CR hub
 * "Product quality<br><br>" in its bold span, then the "Global quality" link): the label is
 * a paragraph of its own, as the other group labels ("Human Rights", "Supply Chain").
 */
function splitGroupLabels(root) {
  const doc = root.ownerDocument;
  [...root.children].filter((el) => el.tagName === 'P').forEach((p) => {
    const first = p.firstElementChild;
    if (!first || first !== p.firstChild || !first.matches('.futura-bold') || first.querySelector('a')) return;
    const breaks = [...first.querySelectorAll('br')];
    if (breaks.length < 2 || !text(first)) return;
    const rest = [...p.childNodes].slice(1);
    if (!rest.some((n) => n.nodeType === 1 && (n.matches('a') || n.querySelector('a')))) return;
    const label = doc.createElement('p');
    label.append(first);
    p.before(label);
  });
}

/**
 * The title line a rich text opens with when the page has no title: the run before the
 * first line break of its first paragraph, all in a 1.5em size span and bold (Futura
 * bold 21px on the source). Taken out of the component (with the breaks after it) and
 * returned as an <h1>; null when the text does not open that way.
 */
function richTextTitle(component, doc) {
  const p = component.querySelector('p');
  if (!p) return null;
  const nodes = [...p.childNodes];
  const at = nodes.findIndex((node) => node.nodeName === 'BR');
  const lead = at < 0 ? nodes : nodes.slice(0, at);
  const squash = (value) => value.replace(/[\s\u00a0]+/g, ' ').trim();
  const leadText = squash(lead.map((node) => node.textContent).join(''));
  if (!leadText) return null;
  const box = doc.createElement('div');
  lead.forEach((node) => box.append(node.cloneNode(true)));
  const large = squash([...box.querySelectorAll('.fontsize-1-5em')]
    .filter((span) => !span.parentElement.closest('.fontsize-1-5em'))
    .map((span) => span.textContent).join(''));
  if (large !== leadText || !box.querySelector('.futura-bold, b')) return null;
  lead.forEach((node) => node.remove());
  while (p.firstChild && (p.firstChild.nodeName === 'BR' || (p.firstChild.nodeType === 3 && !p.firstChild.textContent.trim()))) p.firstChild.remove();
  if (!text(p)) p.remove();
  const h1 = doc.createElement('h1');
  h1.textContent = leadText;
  return h1;
}

/**
 * The top-level blocks of a cleaned fragment, in source order, without losing copy:
 * block elements as they are, <div>s unwrapped (at any depth), images and runs of
 * loose text / inline elements (e.g. a small-print `<div>A surgeon must…</div>`) as
 * paragraphs of their own.
 */
function blockNodes(container, doc) {
  const nodes = [];
  let run = [];
  const flush = () => {
    if (run.some((n) => (n.nodeType === 3 ? n.textContent.trim() : text(n) || n.querySelector?.('img')))) {
      const p = doc.createElement('p');
      p.append(...run);
      // no line breaks at either end
      while (p.firstChild && (p.firstChild.nodeName === 'BR' || (p.firstChild.nodeType === 3 && !p.firstChild.textContent.trim()))) p.firstChild.remove();
      while (p.lastChild && (p.lastChild.nodeName === 'BR' || (p.lastChild.nodeType === 3 && !p.lastChild.textContent.trim()))) p.lastChild.remove();
      nodes.push(p);
    }
    run = [];
  };
  [...container.childNodes].forEach((node) => {
    if (node.nodeType === 1 && BLOCK_TAGS.has(node.tagName)) {
      flush();
      if (text(node) || node.querySelector('img')) nodes.push(node);
    } else if (node.nodeType === 1 && node.tagName === 'IMG') {
      flush();
      const p = doc.createElement('p');
      p.append(node);
      nodes.push(p);
    } else if (node.nodeType === 1 && ['DIV', 'SECTION', 'ARTICLE'].includes(node.tagName)) {
      flush();
      nodes.push(...blockNodes(node, doc));
    } else if (node.nodeType === 1 || node.nodeType === 3) {
      run.push(node);
    }
  });
  flush();
  return nodes;
}

function reviewRichTextNodes(component, doc) {
  const box = doc.createElement('div');
  const source = component.querySelector(':scope > div') || component;
  box.innerHTML = source.innerHTML;
  labelHeadingsToParagraphs(box);
  splitStyledLeads(box);
  const plainBold = plainBoldParagraphs(box);
  const serifHeads = serifHeadings(box);
  const smallHeads = smallHeadings(box);
  const spanSizes = STD_DRAFT_IMPORT ? headingSpanSizes(box) : new Map();
  // copy styles per top-level element, so one serif lead paragraph in an otherwise
  // plain rich text keeps its font (its own section)
  const elementStyles = new Map([...box.children].map((el) => [el, copyStyles(el)]));
  const { centred, size } = cleanRichText(box);
  const nodes = blockNodes(box, doc);
  nodes.forEach((node) => {
    if (plainBold.has(node)) node.boldBody = true;
    if (serifHeads.has(node)) node.serifHeading = true;
    if (smallHeads.has(node)) node.headingStyle = smallHeads.get(node);
    if (spanSizes.has(node)) node.stdHeadingSize = spanSizes.get(node);
    // in review: a heading the section styles don't size keeps its size as a size tag
    // (Text style marker), wherever it goes (Isolibrium "Stryker's Financial Guarantees")
    // (h1-h3: an h4-h6 label gets its size from the label styles already)
    if (node.stdHeadingSize && !node.headingStyle && /^H[1-3]$/.test(node.tagName)) {
      node.prepend(doc.createTextNode(`[[${node.stdHeadingSize}]`));
      node.append(doc.createTextNode(']'));
    }
  });
  // elements without copy of their own (headings, images) follow the copy around them
  let last = null;
  nodes.forEach((node) => {
    const style = elementStyles.get(node);
    node.copyStyle = style === undefined || style === null ? last : style;
    if (node.copyStyle !== null) last = node.copyStyle;
  });
  const first = nodes.find((node) => node.copyStyle !== null);
  nodes.forEach((node) => {
    if (node.copyStyle === null) node.copyStyle = first ? first.copyStyle : (size || '');
  });
  // standardised pages build, product pages: each paragraph carries its own copy size and
  // serif as Text style markers (as the column rows' do, reviewRowCopyStyle), not as a section
  // style: a section style is lost wherever the text doesn't make a section of its own (a rich
  // text beside a table, AXS Vecta's 21px "Specifications"); headings keep their own handling
  if (STD_PAGES_IMPORT && stdProductPage(doc)) {
    const wrap = (el, tag) => {
      if (!el.firstChild || el.textContent.trimStart().startsWith(`[[${tag}]`)) return;
      el.prepend(doc.createTextNode(`[[${tag}]`));
      el.append(doc.createTextNode(']'));
    };
    nodes.filter((node) => node.nodeType === 1 && !/^H\d$/.test(node.tagName)
      && typeof node.copyStyle === 'string' && node.copyStyle).forEach((node) => {
      const own = node.copyStyle.split(',').map((v) => v.trim()).filter(Boolean);
      const copySize = own.find((v) => /^p-\d/.test(v));
      const tag = [copySize ? `text-${copySize.slice(2)}` : '', own.includes('serif') ? 'serif' : ''].filter(Boolean).join(',');
      if (!tag || !text(node)) return;
      if (node.matches('ul, ol')) {
        node.querySelectorAll('li').forEach((li) => {
          const ps = li.querySelectorAll(':scope > p');
          if (ps.length) ps.forEach((p) => wrap(p, tag));
          else if (!li.querySelector('ul, ol')) wrap(li, tag);
        });
      } else if (node.matches('p, li, div')) wrap(node, tag);
      else return;
      node.copyStyle = own.filter((v) => v !== copySize && v !== 'serif').join(', ');
    });
  }
  return { nodes, centred, size };
}

function richTextNodes(component, doc) {
  if (STD_DRAFT_IMPORT) return reviewRichTextNodes(component, doc);
  const box = doc.createElement('div');
  const source = component.querySelector(':scope > div') || component;
  box.innerHTML = source.innerHTML;
  // a bold title line authored as a div of inline text (environmental programs "Climate",
  // "Stryker locations*"): a paragraph, so its size and colour tags apply as in the others
  const BLOCK = 'p, div, ul, ol, table, h1, h2, h3, h4, h5, h6, blockquote';
  [...box.children].filter((el) => el.tagName === 'DIV' && !el.querySelector(BLOCK) && text(el)
    && el.firstElementChild && el.firstElementChild === el.firstChild && el.firstElementChild.matches('.futura-bold'))
    .forEach((div) => {
      const p = doc.createElement('p');
      p.append(...div.childNodes);
      div.replaceWith(p);
      // the teal title text in it ("Stryker locations*", "Doing more with less…")
      tagColourText(p, TEAL, 'color-teal');
      // the gold rule paragraph under it ("________"): on the title's next line, 2px under it
      // as on stryker.com (the title is a div there, without a paragraph's space below)
      const next = p.nextElementSibling;
      if (next && next.tagName === 'P' && /^_{5,}$/.test(text(next))) {
        // (without the title's own closing break: `<span class="urw-egyptienne"><br></span>`)
        const breaks = [...p.querySelectorAll('br')];
        const last = breaks[breaks.length - 1];
        if (last && !text(p).endsWith('\n') && ![...p.childNodes].slice(-1)[0].textContent.trim()) last.remove();
        p.append(doc.createElement('br'), ...next.childNodes);
        next.remove();
      }
    });
  labelHeadingsToParagraphs(box);
  splitStyledLeads(box);
  splitGroupLabels(box);
  const plainBold = plainBoldParagraphs(box);
  const serifHeads = serifHeadings(box);
  const smallHeads = smallHeadings(box);
  const spanSizes = STD_DRAFT_IMPORT ? headingSpanSizes(box) : new Map();
  // copy styles per top-level element, so one serif lead paragraph in an otherwise
  // plain rich text keeps its font (its own section)
  const elementStyles = new Map([...box.children].map((el) => [el, copyStyles(el)]));
  const { centred, right, size } = cleanRichText(box);
  const nodes = blockNodes(box, doc);
  nodes.forEach((node) => {
    if (plainBold.has(node)) node.boldBody = true;
    if (serifHeads.has(node)) node.serifHeading = true;
    if (smallHeads.has(node)) node.headingStyle = smallHeads.get(node);
    if (spanSizes.has(node)) node.stdHeadingSize = spanSizes.get(node);
    // in review: a heading the section styles don't size keeps its size as a size tag
    // (Text style marker), wherever it goes (Isolibrium "Stryker's Financial Guarantees")
    // (h1-h3: an h4-h6 label gets its size from the label styles already)
    if (node.stdHeadingSize && !node.headingStyle && /^H[1-3]$/.test(node.tagName)) {
      node.prepend(doc.createTextNode(`[[${node.stdHeadingSize}]`));
      node.append(doc.createTextNode(']'));
    }
  });
  // elements without copy of their own (headings, images) follow the copy around them
  let last = null;
  nodes.forEach((node) => {
    const style = elementStyles.get(node);
    node.copyStyle = style === undefined || style === null ? last : style;
    if (node.copyStyle !== null) last = node.copyStyle;
  });
  const first = nodes.find((node) => node.copyStyle !== null);
  nodes.forEach((node) => {
    if (node.copyStyle === null) node.copyStyle = first ? first.copyStyle : (size || '');
  });
  return {
    nodes, centred, right, size,
  };
}

/**
 * The section style of an image the source sets in a one-third / one-half grid column
 * with the other columns of the row empty: col-sm-4 → `image-1-3`, col-sm-6 →
 * `image-1-2` (styles-corp.css caps the image box at that column's width); '' otherwise.
 */
function imageColumnStyle(component) {
  const col = component.closest('[class*="col-sm-"]');
  const match = col && col.className.match(/\bcol-sm-(4|6)\b/);
  if (!match) return '';
  const others = [...col.parentElement.children].filter((el) => el !== col);
  if (others.some((el) => text(el) || el.querySelector('img, video, iframe'))) return '';
  // a quarter column on desktop (col-sm-6 col-md-3, e.g. the jr45 e-learning video):
  // `image-1-4` (long-page-detail-corp template CSS)
  if (/\bcol-md-3\b/.test(col.className)) return 'image-1-4';
  return match[1] === '4' ? 'image-1-3' : 'image-1-2';
}

function reviewImageNodes(component, doc) {
  const nodes = [...component.querySelectorAll('img')].map((source) => {
    const img = doc.createElement('img');
    img.setAttribute('src', source.getAttribute('src'));
    img.setAttribute('alt', source.getAttribute('alt') || '');
    const p = doc.createElement('p');
    p.append(img);
    return p;
  });
  // the image's caption heading (.title-content h4.title, Futura bold under the image)
  // follows it as a Heading 4 (news-detail.css sets the source h4)
  if (nodes.length) {
    component.querySelectorAll('.title-content :is(h2, h3, h4, h5)').forEach((title) => {
      if (!text(title)) return;
      const h4 = doc.createElement('h4');
      h4.textContent = text(title);
      nodes.push(h4);
    });
    // …and its caption line (p.u-white-space-pre: "Professor Ton Tran and patient" under the
    // photo, A humbling exchange), its paragraph, as in the other builds
    component.querySelectorAll('.c-standalone-image-content > p.u-white-space-pre').forEach((caption) => {
      if (!text(caption)) return;
      const p = doc.createElement('p');
      p.textContent = text(caption);
      nodes.push(p);
    });
  }
  return nodes;
}

function imageNodes(component, doc) {
  if (STD_DRAFT_IMPORT) return reviewImageNodes(component, doc);
  const nodes = [...component.querySelectorAll('img')].map((source) => {
    const img = doc.createElement('img');
    img.setAttribute('src', source.getAttribute('src'));
    img.setAttribute('alt', source.getAttribute('alt') || '');
    const p = doc.createElement('p');
    p.append(img);
    return p;
  });
  // the image's caption heading (.title-content h4.title, Futura bold under the image)
  // follows it as a Heading 4 (news-detail.css sets the source h4)
  if (nodes.length) {
    component.querySelectorAll('.title-content :is(h2, h3, h4, h5)').forEach((title) => {
      if (!text(title)) return;
      const h4 = doc.createElement('h4');
      h4.textContent = text(title);
      nodes.push(h4);
    });
    // a caption line under the image (p.u-white-space-pre, body text on the source: SKILL
    // Assist MAX "Watch SKILL Assist MAX in action with Pr. Laurent Spelle"): its paragraph
    component.querySelectorAll('.c-standalone-image-content > p.u-white-space-pre').forEach((caption) => {
      if (!text(caption)) return;
      const p = doc.createElement('p');
      p.textContent = text(caption);
      nodes.push(p);
    });
  }
  return nodes;
}

function buttonNodes(component, doc) {
  // standardised pages build: a curated CTA's own texts (a video's caption under it, SonicAnchor
  // "SonicAnchor animation" + its description: p.cta-subtitle Futura bold 21px, p.cta-description
  // body text): a 1.5x Bold line and a paragraph, before its links
  const texts = [];
  if (STD_PAGES_IMPORT) {
    // (its image above them, .cta-img: Prime Series "Improved local monitoring")
    component.querySelectorAll('.cta-img img[src]').forEach((src) => {
      const p = doc.createElement('p');
      const img = doc.createElement('img');
      img.setAttribute('src', src.getAttribute('src'));
      img.setAttribute('alt', src.getAttribute('alt') || '');
      p.append(img);
      texts.push(p);
    });
    component.querySelectorAll('.cta-title, .cta-subtitle, .cta-description').forEach((el) => {
      if (!text(el) || el.closest('a')) return;
      const p = doc.createElement('p');
      if (el.matches('.cta-description')) p.textContent = text(el);
      else {
        const strong = doc.createElement('strong');
        strong.textContent = text(el);
        p.append(doc.createTextNode('[[text-1-5]'), strong, doc.createTextNode(']'));
      }
      texts.push(p);
    });
  }
  return [...texts, ...buttonLinks(component, doc)];
}

function buttonLinks(component, doc) {
  return [...component.querySelectorAll('a[href]')].filter((a) => text(a)).map((source) => {
    const a = doc.createElement('a');
    a.setAttribute('href', newTabHref(source, absoluteAsset(source.getAttribute('href'))));
    // a curated CTA's link list (a.action-link: teal bold uppercase text, e.g. rep-portal
    // "Sign in"): a bold underlined link (authoring conventions), not a button
    if (source.matches('.action-link, li a')) {
      const u = doc.createElement('u');
      u.textContent = text(source);
      a.append(u);
      const strong = doc.createElement('strong');
      strong.append(a);
      const p = doc.createElement('p');
      p.append(strong);
      return p;
    }
    a.textContent = text(source);
    // purple / blue source buttons (a.btn-purple, a.btn-blue): a bold link in a section with
    // the btn-purple / btn-blue style (authoring conventions); marked here, set on the section
    // (review build: grey too, a.btn-gray, the product pages' "Contact us")
    const colours = STD_DRAFT_IMPORT ? ['btn-purple', 'btn-blue', 'btn-gray'] : ['btn-purple', 'btn-blue'];
    const colour = colours.find((cls) => source.classList.contains(cls));
    if (colour) a.setAttribute('data-btn-style', colour);
    // a blank line above the Button Set on the source (markBlankBeforeButtons): carried to the
    // Columns `button-gap` variant by the semantic transformer
    if (component.hasAttribute('data-blank-before')) a.setAttribute('data-blank-before', '');
    const strong = doc.createElement('strong');
    if (source.classList.contains('btn-gold')) {
      const em = doc.createElement('em');
      em.append(a);
      strong.append(em);
    } else {
      strong.append(a);
    }
    const p = doc.createElement('p');
    p.append(strong);
    return p;
  });
}

/** A large-headline line the source centres (an inline text-align: center on it). */
function centredLine(el) {
  return /text-align:\s*center/.test(el.getAttribute('style') || '')
    || !!el.querySelector('[style*="text-align: center"], [style*="text-align:center"]');
}

/**
 * The bracket tag of a large-headline line, as the source sets it: `headline-N` for its
 * size (span.fontsize-4vw → headline-4, span.fontsize-3-5-vw → headline-3-5; N% of the
 * content width, template CSS) and `serif` unless it is all Futura bold (the large
 * headline's own font is Egyptienne light). '' when neither applies.
 */
function headlineTag(el) {
  const squash = (value) => value.replace(/[\s\u00a0]+/g, '');
  // the size of the span holding most of the text (an empty sized span, e.g. around a line
  // break, does not count); of nested size spans holding the same text the inner one sets
  // the size (Mako refreshers: fontsize-1-5-vw > fontsize-2vw is 2vw)
  const depth = (span) => {
    let n = 0;
    if (span === el) return n;
    for (let p = span.parentElement; p && p !== el; p = p.parentElement) {
      if (/\bfontsize-/.test(p.className || '')) n += 1;
    }
    return n;
  };
  const size = [el, ...el.querySelectorAll('[class*="fontsize-"]')]
    .map((span) => [(/\bfontsize-(\d+(?:-\d+)?)-?vw\b/.exec(span.className || '') || [])[1], squash(span.textContent).length, depth(span)])
    .filter(([n, length]) => n && length)
    .sort((a, b) => b[1] - a[1] || b[2] - a[2])
    .map(([n]) => n)[0];
  const bold = [...el.querySelectorAll('.futura-bold, b, strong')]
    .filter((b) => !b.parentElement.closest('.futura-bold, b, strong'))
    .map((b) => b.textContent).join('');
  // review build, product pages: a Heading 4-6 line is Futura bold on stryker.com unless set in
  // Egyptienne (Mako "Integrated with the Q Guidance System", an h4 at 2.5vw)
  const minor = el.matches('h4, h5, h6') ? el : el.querySelector(':scope > h4, :scope > h5, :scope > h6');
  const futuraHeading = !!minor && STD_DRAFT_IMPORT && stdReviewPage(el.ownerDocument)
    && !minor.querySelector('.urw-egyptienne');
  const serif = squash(bold) !== squash(el.textContent) && !futuraHeading;
  // …its text Futura bold: Bold (the authoring conventions)
  if (futuraHeading && squash(bold) !== squash(minor.textContent)) {
    const wrap = el.ownerDocument.createElement('span');
    wrap.className = 'futura-bold';
    wrap.append(...minor.childNodes);
    minor.append(wrap);
  }
  // in review (product pages): a heading line without a size of its own keeps the large
  // headline's size for its level (stryker.com: h1 28px, h2 24.5px, h3 21px, h4 17.5px; TPX HD
  // "Introducing TPX HD…" is an h3 at 21px)
  const LEVEL_SIZES = {
    H1: 'text-2', H2: 'text-1-75', H3: 'text-1-5', H4: 'text-1-25',
  };
  const levelSize = !size && STD_DRAFT_IMPORT && stdProductPage(el.ownerDocument)
    ? LEVEL_SIZES[el.tagName] : '';
  return [size ? `headline-${size}` : levelSize || '', serif ? 'serif' : ''].filter(Boolean).join(',');
}

/**
 * A blank line at the end of a headline paragraph (before the closing `]` of its bracket
 * tag): two line breaks, or one when the line already ends with a break.
 */
function blankLineAfter(p, doc) {
  const end = p.lastChild && p.lastChild.nodeType === 3 && p.lastChild.textContent === ']'
    ? p.lastChild : null;
  let last = end ? end.previousSibling : p.lastChild;
  while (last && last.nodeType === 3 && !last.textContent.trim()) last = last.previousSibling;
  const count = last && last.nodeName === 'BR' ? 1 : 2;
  for (let n = 0; n < count; n += 1) p.insertBefore(doc.createElement('br'), end);
}

/**
 * A large headline outside the slide: each non-empty line as a paragraph, in a bracket
 * tag with the line's size and font (headlineTag). A heading or paragraph in a line is a
 * line of its own (e.g. rep-portal "Blueprint Digital Platform" H1 + "Rep portal" H2, both
 * in the first line), giving its text. The lines become divs first: cleanRichText unwraps
 * spans, which would empty them.
 */
function reviewHeadlineNodes(component, doc) {
  const box = doc.createElement('div');
  box.innerHTML = component.innerHTML;
  const BLOCKS = 'h1, h2, h3, h4, h5, h6, p';
  const lines = [...box.querySelectorAll('.line')];
  const segments = (lines.length ? lines : [box]).flatMap((line) => {
    const blocks = [...line.querySelectorAll(BLOCKS)]
      .filter((block) => text(block) && !block.parentElement.closest(BLOCKS));
    return blocks.length > 1 ? blocks : [line];
  });
  const tags = segments.map(headlineTag);
  const centredSegments = segments.map((segment) => segment !== box && centredLine(segment));
  // a heading other than h1 in the line (rep-portal "Rep portal" h2): marked, so a page
  // title keeps it as a heading of its own
  const levels = segments.map((segment) => (/^H[2-6]$/.test(segment.tagName) ? segment.tagName.toLowerCase() : ''));
  // a line that is copy (a paragraph in the headline, e.g. courses "Your opportunity to learn
  // is here." under "Events"): not part of a page title
  const copy = segments.map((segment) => segment.tagName === 'P' || !!segment.querySelector('p'));
  const parts = segments.map((segment) => (segment === box ? box : rename(segment, 'div')));
  // blocks inside a line (a div or paragraph, e.g. "Together with our customers…") become
  // its text, a line break between them: the bracket tag must wrap the whole line
  // (no break when the block before already ends with one, e.g. courses "Your opportunity
  // to learn is here.<br>")
  const endsWithBreak = (node) => {
    let last = node;
    while (last && last.nodeType === 1 && last.nodeName !== 'BR') {
      let child = last.lastChild;
      while (child && child.nodeType === 3 && !child.textContent.trim()) {
        child = child.previousSibling;
      }
      last = child;
    }
    return !!last && last.nodeName === 'BR';
  };
  parts.forEach((part) => part.querySelectorAll(`${BLOCKS}, div`).forEach((block) => {
    let prev = block.previousSibling;
    while (prev && prev.nodeType === 3 && !prev.textContent.trim()) prev = prev.previousSibling;
    const needsBreak = prev && !endsWithBreak(prev) && text(block);
    if (needsBreak) block.before(doc.createElement('br'));
    unwrap(block);
  }));
  // a line that opens with a blank line (a line break or an empty paragraph before its text:
  // courses "Every day…", biologics "We are excited…"), and the size the source sets the
  // blank line in (the fontsize-Nvw span around the break; '' for none): cleaning drops it
  const sizeOf = (tag) => (/\bheadline-(\d+(?:-\d+)?)\b/.exec(tag || '') || [])[1] || '';
  const leadingBlank = parts.map((part) => {
    if (part === box) return null;
    const walker = doc.createTreeWalker(part, 5); // NodeFilter.SHOW_ELEMENT | SHOW_TEXT
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.nodeName === 'BR') {
        const sized = n.parentElement.closest('[class*="fontsize-"]');
        return sized && part.contains(sized)
          ? (/\bfontsize-(\d+(?:-\d+)?)-?vw\b/.exec(sized.className) || [])[1] || '' : '';
      }
      if (n.nodeType === 3 ? text(n) : n.matches('img, picture')) return null;
    }
    return null;
  });
  cleanRichText(box);
  let previous = null;
  let previousIndex = -1;
  return parts.map((part, i) => {
    if (!text(part)) return null;
    const p = doc.createElement('p');
    while (part.firstChild) p.append(part.firstChild);
    while (p.firstChild && (p.firstChild.nodeName === 'BR' || (p.firstChild.nodeType === 3 && !text(p.firstChild)))) {
      p.firstChild.remove();
    }
    // the blank line at the size it is set in: the end of the line before when that line has
    // the size and the same alignment (courses: a 2vw break below the 2vw line), else the
    // start of this line (biologics: an empty 1.5vw paragraph above the 1.5vw intro)
    const blank = leadingBlank[i] !== null && previous;
    const onPrevious = blank && leadingBlank[i] === sizeOf(tags[previousIndex])
      && centredSegments[previousIndex] === centredSegments[i];
    if (blank && !onPrevious) p.prepend(doc.createElement('br'));
    if (tags[i]) {
      p.prepend(doc.createTextNode(`[[${tags[i]}]`));
      p.append(doc.createTextNode(']'));
    }
    if (levels[i]) p.headingLevel = levels[i];
    if (copy[i]) p.copyLine = true;
    if (centredSegments[i]) p.centredLine = true;
    if (onPrevious) blankLineAfter(previous, doc);
    previous = p;
    previousIndex = i;
    return p;
  }).filter(Boolean);
}

function headlineNodes(component, doc) {
  if (STD_DRAFT_IMPORT) return reviewHeadlineNodes(component, doc);
  const box = doc.createElement('div');
  box.innerHTML = component.innerHTML;
  const BLOCKS = 'h1, h2, h3, h4, h5, h6, p';
  const lines = [...box.querySelectorAll('.line')];
  const segments = (lines.length ? lines : [box]).flatMap((line) => {
    const blocks = [...line.querySelectorAll(BLOCKS)]
      .filter((block) => text(block) && !block.parentElement.closest(BLOCKS));
    return blocks.length > 1 ? blocks : [line];
  });
  const tags = segments.map(headlineTag);
  // another vw size inside a line (CLOUT figures: a 5vw "99.4%" over 1.5vw labels in one line):
  // its own `headline-N` tag inside the line's tag (not a span inside another sized span)
  const VW = /\bfontsize-(\d+(?:-\d+)?)-?vw\b/;
  segments.forEach((segment, i) => {
    const own = (/\bheadline-(\d+(?:-\d+)?)\b/.exec(tags[i] || '') || [])[1];
    if (!own) return;
    [...segment.querySelectorAll('[class*="fontsize-"]')].forEach((span) => {
      const n = (VW.exec(span.className) || [])[1];
      if (!n || n === own || !text(span)) return;
      const outer = span.parentElement.closest('[class*="fontsize-"]');
      if (outer && segment.contains(outer) && VW.test(outer.className)) return;
      // a span around the line's own size (Mako refreshers: 1.5vw > 2vw is 2vw) keeps no tag
      if ([...span.querySelectorAll('[class*="fontsize-"]')].some((inner) => (VW.exec(inner.className) || [])[1] === own)) return;
      span.classList.remove(...[...span.classList].filter((cls) => cls.startsWith('fontsize-')));
      bracketTag([...span.childNodes], `headline-${n}`, segment);
    });
  });
  const centredSegments = segments.map((segment) => segment !== box && centredLine(segment));
  // a heading other than h1 in the line (rep-portal "Rep portal" h2): marked, so a page
  // title keeps it as a heading of its own
  const levels = segments.map((segment) => (/^H[2-6]$/.test(segment.tagName) ? segment.tagName.toLowerCase() : ''));
  // a line that is copy (a paragraph in the headline, e.g. courses "Your opportunity to learn
  // is here." under "Events"): not part of a page title
  const copy = segments.map((segment) => segment.tagName === 'P' || !!segment.querySelector('p'));
  const parts = segments.map((segment) => (segment === box ? box : rename(segment, 'div')));
  // blocks inside a line (a div or paragraph, e.g. "Together with our customers…") become
  // its text, a line break between them: the bracket tag must wrap the whole line
  // (no break when the block before already ends with one, e.g. courses "Your opportunity
  // to learn is here.<br>")
  const endsWithBreak = (node) => {
    let last = node;
    while (last && last.nodeType === 1 && last.nodeName !== 'BR') {
      let child = last.lastChild;
      while (child && child.nodeType === 3 && !child.textContent.trim()) {
        child = child.previousSibling;
      }
      last = child;
    }
    return !!last && last.nodeName === 'BR';
  };
  parts.forEach((part) => part.querySelectorAll(`${BLOCKS}, div`).forEach((block) => {
    let prev = block.previousSibling;
    while (prev && prev.nodeType === 3 && !prev.textContent.trim()) prev = prev.previousSibling;
    const needsBreak = prev && !endsWithBreak(prev) && text(block);
    if (needsBreak) block.before(doc.createElement('br'));
    unwrap(block);
  }));
  // a line that opens with a blank line (a line break or an empty paragraph before its text:
  // courses "Every day…", biologics "We are excited…"), and the size the source sets the
  // blank line in (the fontsize-Nvw span around the break; '' for none): cleaning drops it
  const sizeOf = (tag) => (/\bheadline-(\d+(?:-\d+)?)\b/.exec(tag || '') || [])[1] || '';
  const leadingBlank = parts.map((part) => {
    if (part === box) return null;
    const walker = doc.createTreeWalker(part, 5); // NodeFilter.SHOW_ELEMENT | SHOW_TEXT
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (n.nodeName === 'BR') {
        const sized = n.parentElement.closest('[class*="fontsize-"]');
        return sized && part.contains(sized)
          ? (/\bfontsize-(\d+(?:-\d+)?)-?vw\b/.exec(sized.className) || [])[1] || '' : '';
      }
      if (n.nodeType === 3 ? text(n) : n.matches('img, picture')) return null;
    }
    return null;
  });
  cleanRichText(box);
  let previous = null;
  let previousIndex = -1;
  return parts.map((part, i) => {
    if (!text(part)) return null;
    const p = doc.createElement('p');
    while (part.firstChild) p.append(part.firstChild);
    while (p.firstChild && (p.firstChild.nodeName === 'BR' || (p.firstChild.nodeType === 3 && !text(p.firstChild)))) {
      p.firstChild.remove();
    }
    // the blank line at the size it is set in: the end of the line before when that line has
    // the size and the same alignment (courses: a 2vw break below the 2vw line), else the
    // start of this line (biologics: an empty 1.5vw paragraph above the 1.5vw intro)
    const blank = leadingBlank[i] !== null && previous;
    const onPrevious = blank && leadingBlank[i] === sizeOf(tags[previousIndex])
      && centredSegments[previousIndex] === centredSegments[i];
    if (blank && !onPrevious) p.prepend(doc.createElement('br'));
    if (tags[i]) {
      p.prepend(doc.createTextNode(`[[${tags[i]}]`));
      p.append(doc.createTextNode(']'));
    }
    if (levels[i]) p.headingLevel = levels[i];
    if (copy[i]) p.copyLine = true;
    if (centredSegments[i]) p.centredLine = true;
    if (onPrevious) blankLineAfter(previous, doc);
    previous = p;
    previousIndex = i;
    return p;
  }).filter(Boolean);
}

/** A Large Headline in a white box (`.largeheadline.has-background.bg-white`). */
function whiteBox(headline) {
  return !!headline.querySelector('.has-background.bg-white');
}

/**
 * The section styles of a Large Headline in a box: `headline-box`, with the box colour as
 * the site's section colour style when it isn't white (bg-gold → `gold`, bg-blue → `blue`,
 * dark gradients → `dark`; e.g. the nse "Attachments" gold boxes); '' when not in a box.
 */
function boxStyles(headline) {
  if (whiteBox(headline)) return 'headline-box';
  const box = headline.querySelector('.has-background');
  const bg = ((box && box.className.match(/\bbg-([a-z-]+)\b/)) || [])[1] || '';
  // in review: the box's exact stryker.com colour (SECTION_OPTIONS aliases bg-…)
  if (STD_DRAFT_IMPORT && bg && SECTION_OPTIONS.aliases[`bg-${bg}`]) return `headline-box, bg-${bg}`;
  if (/^(gold|golden-gradient)$/.test(bg)) return 'headline-box, gold';
  if (bg === 'gray-gradient') return 'headline-box, gray-gradient';
  if (bg === 'purple') return 'headline-box, purple';
  if (bg === 'dark-purple-gradient') return 'headline-box, purple-gradient';
  if (/^(light-gray|gray)$/.test(bg)) return 'headline-box, light-gray';
  if (/^blue$/.test(bg)) return 'headline-box, blue';
  if (/^dark$/.test(bg) || /^dark-.*-gradient$/.test(bg)) return 'headline-box, dark';
  return '';
}

/**
 * A Large Headline whose every line the source centres (an inline text-align: center on
 * the line, e.g. the endoscopy "Together with our customers…").
 */
function centredHeadline(headline) {
  const lines = [...headline.querySelectorAll('.line')].filter((line) => text(line));
  return lines.length > 0 && lines.every(centredLine);
}

/** The section styles of a Large Headline: `headline-box` (white box), `center` (centred). */
function headlineStyles(headline) {
  return [boxStyles(headline), centredHeadline(headline) ? 'center' : '']
    .filter(Boolean).join(', ');
}

/**
 * The page title from the lines of a Large Headline (headlineNodes): one H1, a line break
 * between the lines. A line break at the end of bold / italic text would be lost on import:
 * it goes after the formatting.
 */
function titleHeading(lines, doc) {
  const h1 = doc.createElement('h1');
  lines.forEach((line, i) => {
    if (i) h1.append(doc.createElement('br'));
    h1.append(...line.childNodes);
  });
  [...h1.querySelectorAll('strong, em')].reverse().forEach((el) => {
    let last = el.lastChild;
    while (last && (last.nodeName === 'BR' || (last.nodeType === 3 && !last.textContent.trim()))) {
      if (last.nodeName === 'BR') el.after(last);
      else last.remove();
      last = el.lastChild;
    }
  });
  return h1;
}

/**
 * A Large Headline in the one-third column next to a video (the col-sm-8 / col-sm-4
 * row of the StrykerTalks podcast pages), or null.
 */
function videoAside(video) {
  const col = video.closest('[class*="col-sm-8"], [class*="col-sm-6"]');
  const row = col && col.parentElement;
  // 2/3 video + 1/3 headline (podcasts), or a 50/50 row (e.g. Carolyn, headline first)
  const width = col && /\bcol-sm-6\b/.test(col.className) ? 6 : 4;
  const aside = row && [...row.children].find((el) => el !== col && new RegExp(`\\bcol-sm-${width}\\b`).test(el.className));
  const headline = aside && aside.querySelector('.c-largeheadline');
  return headline && text(headline) ? headline : null;
}

/** The video of a 50/50 row whose Large Headline column comes first (e.g. Carolyn), or null. */
function headlineVideo(headline) {
  const col = headline.closest('[class*="col-sm-6"]');
  const row = col && col.parentElement;
  const videoCol = row && [...row.children].find((el) => el !== col && /\bcol-sm-6\b/.test(el.className));
  const video = videoCol && videoCol.querySelector('.c-standalone-video');
  return video && video.querySelector('[data-asset-path], iframe[src]') ? video : null;
}

/**
 * Article text in the other half of a col-sm-6 + col-sm-6 row next to a video (e.g. the
 * InsideOut podcast page), or null.
 */
function videoTextAside(video) {
  const col = video.closest('[class*="col-sm-6"]');
  const row = col && col.parentElement;
  const aside = row && [...row.children].find((el) => el !== col && /\bcol-sm-6\b/.test(el.className));
  const rte = aside && aside.querySelector('.c-rich-text-editor');
  if (!rte || !text(rte) || aside.querySelector('img, video, iframe, .c-standalone-video')) return null;
  return rte;
}

/** The video + text row as `Columns (columns-50-50)` (the library's Video + text). */
function videoTextColumns(video, rte, doc) {
  const link = videoLink(video, doc);
  const { nodes } = richTextNodes(rte, doc);
  if (!link || !nodes.length) return null;
  const media = doc.createElement('p');
  media.append(link);
  return WebImporter.Blocks.createBlock(doc, {
    name: 'Columns (columns-50-50)',
    cells: [[media, nodes]],
  });
}

/**
 * A quote Large Headline under the grey box (survivor stories: the quote, a rule, the
 * name, the role) as the library's Video + quote cell: gold quote marks →
 * `[[color-gold]` Bold + Italic `]`, Futura words → Bold, one paragraph per line (the
 * name a fully Bold paragraph).
 */
function quoteNodes(headline, doc) {
  const box = doc.createElement('div');
  box.innerHTML = headline.innerHTML;
  // a gold quote mark at the start or end of a longer bold run
  // (<span class=futura-bold><span style="color: rgb(255,181,0)">”</span>The first…</span>)
  // is a bold run of its own, so it can take the gold tag
  box.querySelectorAll('.futura-bold [style*="color"]').forEach((span) => {
    const bold = span.closest('.futura-bold');
    if (!GOLD.test(ownColour(span)) || !/^[“”"‘’']+$/.test(text(span)) || text(bold) === text(span)) return;
    const atStart = text(bold).startsWith(text(span));
    const mark = doc.createElement('span');
    mark.className = 'futura-bold';
    mark.append(span);
    if (atStart) bold.before(mark);
    else bold.after(mark);
  });
  tagGoldText(box);
  box.querySelectorAll('.futura-bold').forEach((span) => {
    const strong = doc.createElement('strong');
    while (span.firstChild) strong.append(span.firstChild);
    // (review build: a gold one, markGoldRuns)
    if (/^[“”"‘’']+$/.test(text(strong)) && (!STD_DRAFT_IMPORT || strong.querySelector('.gold-text'))) {
      const em = doc.createElement('em');
      em.append(strong);
      span.replaceWith(em);
    } else span.replaceWith(strong);
  });
  // review build: the gold runs → Bold + Italic
  if (STD_DRAFT_IMPORT) goldBoldItalic(box);
  box.querySelectorAll('span, font').forEach(unwrap);
  box.querySelectorAll('strong strong').forEach(unwrap);
  // bold runs that touch are one run (two would merge on import and take the paragraph
  // breaks after them along)
  [...box.querySelectorAll('strong')].forEach((strong) => {
    if (!strong.parentNode) return;
    let next = strong.nextSibling;
    // the next bold run, maybe after a space
    const following = (node) => (node && node.nodeType === 3 && !node.textContent.trim()
      ? node.nextSibling : node);
    while (following(next) && following(next).nodeName === 'STRONG') {
      if (next.nodeType === 3) strong.append(next);
      const run = strong.nextSibling;
      while (run.firstChild) strong.append(run.firstChild);
      run.remove();
      next = strong.nextSibling;
    }
  });
  // a gold mark right against a Bold run goes inside it (<strong><em>“</em>I would…</strong>):
  // two touching emphasis runs would merge on import
  box.querySelectorAll('em').forEach((em) => {
    const mark = em.firstElementChild;
    if (!mark || mark.tagName !== 'STRONG' || em.childNodes.length !== 1) return;
    const next = em.nextSibling;
    const prev = em.previousSibling;
    const inner = doc.createElement('em');
    while (mark.firstChild) inner.append(mark.firstChild);
    if (next && next.nodeName === 'STRONG') {
      next.prepend(inner);
      em.remove();
    } else if (prev && prev.nodeName === 'STRONG') {
      prev.append(inner);
      em.remove();
    } else {
      mark.append(...inner.childNodes);
    }
  });
  // line breaks typed inside the bold belong after it
  [...box.querySelectorAll('em, strong')].reverse().forEach((el) => {
    while (el.lastChild && (el.lastChild.nodeName === 'BR' || (el.lastChild.nodeType === 3 && !el.lastChild.textContent.trim()))) {
      el.after(el.lastChild);
    }
  });
  const out = [];
  const blocks = box.querySelectorAll('p').length ? [...box.querySelectorAll('p')] : [box];
  blocks.forEach((block) => {
    let line = doc.createElement('p');
    const flush = () => {
      if (text(line)) out.push(line);
      line = doc.createElement('p');
    };
    [...block.childNodes].forEach((node) => {
      if (node.nodeName === 'BR') flush();
      else line.append(node);
    });
    flush();
  });
  out.forEach((p) => p.querySelectorAll('*').forEach((el) => {
    [...el.attributes].forEach((attr) => el.removeAttribute(attr.name));
  }));
  return out;
}

/** The video + headline row as `Columns (columns-67-33, large-headline, gray-lead)`. */
function videoHeadlineColumns(
  video,
  headline,
  doc,
  asideQuotes = [],
  ctas = [],
  asideCtas = [],
  mirrored = false,
) {
  const link = videoLink(video, doc);
  // no grey box in the headline column (only a quote, e.g. the last story of "When Stryker
  // employees…"): every headline there is a quote and the block has no gray-lead
  const boxed = !!headline.querySelector('.has-background, [class*="bg-light-gray"]');
  const quotes = boxed ? asideQuotes : [headline, ...asideQuotes];
  const lines = boxed ? headlineNodes(headline, doc) : [];
  if (!link || (boxed && !lines.length)) return null;
  const media = doc.createElement('p');
  media.append(link);
  // a button under the video: a Bold link on its own line in the wide cell
  const buttons = ctas.flatMap((cta) => buttonNodes(cta, doc));
  // a 2vw headline (28px at 1440px, e.g. Stiles) is the Heading 2 statement; a 1.5vw one
  // (21px, e.g. Heath) stays a paragraph, the large-headline text size
  const firstLine = headline.querySelector('.line') || headline;
  const big = firstLine.querySelector('[class*="fontsize-2vw"]')
    || !headline.querySelector('[class*="fontsize-1-5-vw"], [class*="fontsize-1-5vw"]');
  const statement = big && lines.length ? [rename(lines[0], 'h2'), ...lines.slice(1)] : lines;
  const half = /\bcol-sm-6\b/.test((video.closest('[class*="col-sm-"]') || video).className);
  return WebImporter.Blocks.createBlock(doc, {
    name: `Columns (${half ? 'columns-50-50' : 'columns-67-33'}, large-headline${boxed ? ', gray-lead' : ''})`,
    cells: [((mediaCell, textCell) => (mirrored ? [textCell, mediaCell] : [mediaCell, textCell]))(
      [media, ...buttons],
      [
        ...statement,
        ...quotes.flatMap((q) => quoteNodes(q, doc)),
        // a button in the narrow column (under the quote, e.g. Esley) stays there
        ...asideCtas.flatMap((cta) => buttonNodes(cta, doc)),
      ],
    )],
  });
}

/**
 * References authored as numbered paragraphs ("1: Author…", "2: …") become an ordered
 * list, so the article's citation superscripts link to them: scripts.js
 * decorateFootnotes links <sup>N</sup> to the Nth item of the last <ol> on the page.
 * Only a run numbered 1, 2, 3… in order is converted; the source's "N:" / "N." prefix is kept (the
 * list numbers the items). Other paragraphs (e.g. the document code) are left as they are.
 */
function footnoteList(nodes, doc) {
  const NUMBERED = /^\s*(\d+)\s*[:.)]\s*/;
  const out = [];
  let ol = null;
  nodes.forEach((node) => {
    const match = node.tagName === 'P' && node.textContent.match(NUMBERED);
    const next = ol ? ol.children.length + 1 : 1;
    if (match && Number(match[1]) === next) {
      if (!ol) {
        ol = doc.createElement('ol');
        out.push(ol);
      }
      // the source's own "1:" / "1." prefix stays in the text (references-spaced hides
      // the list marker), so each entry reads as on the source
      const li = doc.createElement('li');
      while (node.firstChild) li.append(node.firstChild);
      ol.append(li);
      return;
    }
    ol = null;
    out.push(node);
  });
  out.converted = out.some((node) => node.tagName === 'OL' && !nodes.includes(node));
  return out;
}

/**
 * The text of a hero (a slide overlay or a banner text box) as block cell content: Large
 * Headline lines with their `headline-N` / `serif` / colour tags and rich text with its
 * copy sizes and font as tags (`[[text-1-5,serif]…]`; a hero cell has no section style).
 */
// white and the near-white light grey (#edeeec, white for now) text over a hero image
const HERO_WHITE = /^(?:#fff|#ffffff|white|#edeeec|rgb\(\s*255\s*,\s*255\s*,\s*255\s*\)|rgb\(\s*237\s*,\s*238\s*,\s*236\s*\))$/i;

// a rich-text heading's size (stryker.com corp H1 / H2, 28px) and the copy size tags (px)
const HERO_HEADING_SIZE = 28;
const HERO_TEXT_SIZES = {
  'text-1-5': 21, 'text-1-75': 24.5, 'text-2': 28, 'text-2-5': 35, 'text-3-5': 49,
};
// the source box colours a hero's `Text box` can take (stryker.com .bg-<colour>)
const HERO_BOXES = ['gold', 'white', 'purple', 'teal', 'blue', 'dark-purple-gradient'];

const HERO_BLACK = /^(?:#000|#000000|black|rgb\(\s*0\s*,\s*0\s*,\s*0\s*\))$/i;

function heroText(container, doc) {
  if (!container) return [];
  // white text: the `[[color-white]…]` tag (the outermost white element of a run)
  container.querySelectorAll('[style*="color"]').forEach((el) => {
    if (!HERO_WHITE.test(ownColour(el)) || !text(el)) return;
    // text a nested colour overrides is not white
    const own = el.cloneNode(true);
    own.querySelectorAll('[style*="color"]').forEach((c) => { if (HERO_BLACK.test(ownColour(c))) c.remove(); });
    if (!text(own)) return;
    const outer = el.parentElement.closest('[style*="color"]');
    if (outer && container.contains(outer) && HERO_WHITE.test(ownColour(outer))) return;
    // links keep their own colour (teal on the source): the tag around the runs between them
    if (!el.querySelector('a[href]')) {
      el.prepend(doc.createTextNode('[[color-white]'));
      el.append(doc.createTextNode(']'));
      return;
    }
    let run = [];
    const flush = () => {
      if (run.some((n) => n.textContent.trim())) bracketTag(run, 'color-white', container);
      run = [];
    };
    [...el.childNodes].forEach((child) => {
      if (child.nodeType === 1 && (child.matches('a[href]') || child.querySelector('a[href]'))) flush();
      else run.push(child);
    });
    flush();
  });
  const tagCopy = (n) => {
    if (typeof n.copyStyle !== 'string' || !n.copyStyle || !n.firstChild) return;
    const own = n.copyStyle.split(',').map((v) => v.trim());
    const size = own.find((v) => /^p-\d/.test(v));
    const tags = [size ? `text-${size.slice(2)}` : '', own.includes('serif') ? 'serif' : ''].filter(Boolean);
    if (!tags.length || n.matches('ul, ol')) return;
    n.prepend(doc.createTextNode(`[[${tags.join(',')}]`));
    n.append(doc.createTextNode(']'));
  };
  const TEXT = '.c-largeheadline, .c-rich-text-editor, .buttonset, .c-curatedcta';
  // the colour of a source box the component's text is in (`Text box`, on its nodes)
  const boxColour = (c) => {
    const box = c.matches('.has-background, [class*="bg-"]') ? c : c.querySelector('.has-background');
    const name = box && (/\bbg-([a-z-]+)/.exec(box.className) || [])[1];
    return HERO_BOXES.includes(name) ? name : '';
  };
  return [...container.querySelectorAll(TEXT)]
    .filter((c) => !c.parentElement.closest(TEXT) && text(c))
    .flatMap((c) => {
      // light grey hero text (#b2b4ae: the BACS banner lists, the 1788 urology slide)
      tagColourText(c, LIGHT_GRAY, 'color-light-gray');
      const colour = boxColour(c);
      const mark = (nodes) => {
        nodes.forEach((n) => { if (colour) n.heroBox = colour; });
        return nodes;
      };
      if (c.matches('.c-largeheadline')) return mark(headlineNodes(c, doc));
      // buttons (build-your-asc "TALK WITH US"): each link on its own line
      if (c.matches('.buttonset, .c-curatedcta')) return buttonNodes(c, doc);
      // rich text in vw sizes (CLOUT "CLOUT Registry", 5vw): the `headline-N` tag, as a Large
      // Headline line (the outermost sized span; rich text otherwise only knows em sizes)
      c.querySelectorAll('[class*="fontsize-"]').forEach((span) => {
        const vw = (/\bfontsize-(\d+(?:-\d+)?)-?vw\b/.exec(span.className) || [])[1];
        if (!vw || !text(span) || span.parentElement.closest('[class*="-vw"], [class*="vw "]')) return;
        span.classList.remove(...[...span.classList].filter((cls) => cls.startsWith('fontsize-')));
        bracketTag([...span.childNodes], `headline-${vw}`, c);
      });
      // a size span in a heading (SKILL "SKILL Centers of Excellence": 1.25em of the 28px H1,
      // 35px at every width): the copy size tag of that size, as the heading drops the span
      c.querySelectorAll('h1, h2, h3').forEach((h) => {
        h.querySelectorAll('[class*="fontsize-"]').forEach((span) => {
          const factor = SIZE_FACTORS[(/\bfontsize-[\d-]+em\b/.exec(span.className) || [])[0]];
          if (!factor || !text(span) || span.parentElement.closest('[class*="fontsize-"]')) return;
          const px = factor * HERO_HEADING_SIZE;
          const tag = Object.entries(HERO_TEXT_SIZES)
            .sort((a, b) => Math.abs(a[1] - px) - Math.abs(b[1] - px))[0][0];
          span.classList.remove(...[...span.classList].filter((cls) => cls.startsWith('fontsize-')));
          bracketTag([...span.childNodes], tag, c);
        });
      });
      const { nodes } = richTextNodes(c, doc);
      nodes.forEach(tagCopy);
      return mark(nodes);
    });
}

/**
 * The text rows of a hero and its `Text box`: when the text opens with a source box, the
 * boxed text is the first row and the rest a second row; otherwise one row.
 */
function heroTextRows(nodes) {
  const colour = nodes.length ? nodes[0].heroBox : '';
  if (!colour) return { rows: nodes.length ? [[nodes]] : [], box: '' };
  const end = nodes.findIndex((n) => n.heroBox !== colour);
  const boxed = end < 0 ? nodes : nodes.slice(0, end);
  const rest = end < 0 ? [] : nodes.slice(end);
  return { rows: [[boxed], ...(rest.length ? [[rest]] : [])], box: colour };
}

/** A source image as a new <img> (alt text copied as is). */
function heroImage(img, doc, src) {
  const out = doc.createElement('img');
  out.setAttribute('src', src || img.getAttribute('src'));
  out.setAttribute('alt', img.getAttribute('alt') || '');
  return out;
}

/**
 * A single-slide `.c-autocarousel` → `Hero Corp` (the slide): rows desktop image, phone
 * image (when the slide has one) or the slide's video, then the text. The overlay's inline
 * box (top / margin-left / width) → the section's `Text position` (top, left, right in %),
 * `.mobile_Bottom` → `Text on phones: below`.
 * @returns {{block: Element, props: object}|null}
 */
function heroSlide(component, doc) {
  const slide = component.querySelector('.carouselslide:not(.slick-cloned)') || component;
  const desktop = slide.querySelector('.experienceFragment-ef img');
  const mobile = slide.querySelector('.experienceFragment-ef-mobile img');
  const first = desktop || mobile || slide.querySelector('img');
  const videoComponent = slide.querySelector('.c-standalone-video');
  const video = !desktop && videoComponent ? videoLink(videoComponent, doc) : null;
  const rows = [];
  if (video) rows.push([video]);
  if (first) rows.push([heroImage(first, doc)]);
  if (first && desktop && mobile) rows.push([heroImage(mobile, doc)]);
  if (!rows.length) return null;
  const overlay = slide.querySelector('.overlayparsys');
  const heroRows = heroTextRows(heroText(overlay, doc));
  rows.push(...heroRows.rows);
  const props = {};
  const style = overlay ? overlay.getAttribute('style') || '' : '';
  const pct = (re) => {
    const found = style.match(re);
    return found ? String(parseFloat(found[1])) : null;
  };
  const top = pct(/top:\s*(-?\d+(?:\.\d+)?)%/i);
  const left = pct(/margin-left:\s*(-?\d+(?:\.\d+)?)%/i);
  const right = pct(/width:\s*calc\(\s*100%\s*-\s*[\d.]+%\s*-\s*(-?\d+(?:\.\d+)?)%\s*\)/i);
  if (top !== null || left !== null || right !== null) {
    props['Text position'] = [top || 0, left || 0, right || 0].join(', ');
  }
  if (overlay && overlay.classList.contains('mobile_Bottom')) props['Text on phones'] = 'below';
  // no phone image: stryker.com shows the text alone on phones
  if (!mobile) props['Text on phones'] = 'alone';
  if (heroRows.box) props['Text box'] = heroRows.box;
  // one text colour on phones (build-your-asc: dark grey; 1788 thoracic, ThermaClear: black)
  const phoneColour = overlay && (/\bmobile-text-(dark_gray|black)\b/.exec(overlay.className) || [])[1];
  if (phoneColour) props['Text colour on phones'] = phoneColour.replace('_', '-');
  return { block: WebImporter.Blocks.createBlock(doc, { name: 'Hero Corp', cells: rows }), props };
}

/**
 * Rebuilds <body> as the article content (steps 1.-5. above).
 * @param {Element} element the import body
 * @param {Object} [options]
 * @param {string} [options.keep] selector of elements prepared by the calling transformer
 *   (block tables, source components left for a block parser) that are kept as they are,
 *   in source order: with `data-keep="section"` in a section of their own, with
 *   `data-keep="join"` in the section of the element kept before it, otherwise in the
 *   current article section
 * @param {boolean} [options.spacer] the `spacer` section below the title (news-detail)
 * @param {Function} [options.componentStyle] (component) → a section style for the
 *   sections built from that component ('' for none); a component with another style than
 *   the current section's starts a new section (e.g. `column-10-12`, long-page-detail-corp)
 */
/**
 * Review build of the shared fragments (docs/standardisation/fragment.md): the copy size of a
 * section (`p-1-25` …) becomes a Text style size on each of its paragraphs and list items, as
 * a fragment can't count on a section style of the page it is placed in; consecutive linked
 * icons (a social icon row, each its own `image-link` section) become one row that stays side
 * by side (`flex, flex-row-mobile, image-link`, the Section layout style).
 * @param {Object[]} sections The article sections
 */
function stdFragmentText(sections) {
  const sizes = new Map(SIZE_STYLES.filter(([, style]) => /^p-\d/.test(style))
    .map(([cls, style]) => [style, (SIZE_TAGS.find(([c]) => c === cls) || [])[1]]));
  sections.forEach((section) => {
    const styles = (section.style || '').split(', ').filter(Boolean);
    const size = styles.find((st) => sizes.get(st));
    if (!size) return;
    section.nodes.filter((n) => n.nodeType === 1).forEach((node) => {
      const lines = node.matches('p, li') ? [node] : [...node.querySelectorAll('p, li')];
      lines.filter((line) => text(line) && !line.querySelector('p, li'))
        .forEach((line) => bracketTag([...line.childNodes], sizes.get(size), line));
    });
    section.style = styles.filter((st) => st !== size).join(', ') || undefined;
  });
  // an icon: the image's alt, repeated as the text of its link line, names an icon or logo
  const isIcon = (section) => /^image-link(, center)?$/.test(section.style || '')
    && section.nodes.length === 2
    && (/\b(icon|logo)\b/i.test(text(section.nodes[1]))
      // (review build: a social network's logo named after its file, e.g. "LinkedIn_100x100",
      // "f_logo_RGB-Blue_1024": the Sage contact aside)
      || (STD_DRAFT_IMPORT && /(^|[\s_-])(icon|logo|linkedin|facebook|twitter|instagram|youtube)([\s_-]|$)/i.test(text(section.nodes[1]))));
  for (let i = 0; i < sections.length - 1; i += 1) {
    if (isIcon(sections[i]) && isIcon(sections[i + 1])) {
      let n = i + 1;
      while (sections[n] && isIcon(sections[n])) {
        sections[i].nodes.push(...sections[n].nodes);
        n += 1;
      }
      sections.splice(i + 1, n - i - 1);
      sections[i].style = 'flex, flex-row-mobile, image-link';
    }
  }
}

/*
 * Review build (docs/standardisation/how-we-standardised.md section 9): a section keeps only
 * the standard section styles (Block options → Section: side by side, roles, backgrounds, text
 * alignment, width, line, buttons, show on) and the template / shared-part looks. Older names
 * are written as their standard ones (SECTION_OPTIONS aliases); whole-section fonts and sizes
 * become Text style on the lines they styled (bracket tags, then markers, corp-text-markers.js);
 * spacing styles go (the standard gap). Anything else is left out.
 */
const STD_TEMPLATE_LOOKS = ['disclaimer', 'references-spaced', 'references-body-lines',
  'contact-aside', 'connect-band', 'bu-resources', 'talent-banner', 'curated-cta', 'back-link',
  'link-list', 'cta-inset', 'standalone-url'];
const STD_SECTION_STYLES = new Set([
  ...SECTION_OPTIONS.groups.flatMap((g) => (g.options || g.flags)
    .flatMap(([value]) => value.split(/[\s,]+/))).filter(Boolean),
  ...STD_TEMPLATE_LOOKS,
]);
// whole-section text looks → [the lines they style (as the section-style CSS targets them),
// the bracket class those lines get]; a line that has its own tag for the property keeps it
// (spacing styles — spacer, padding-*, margin-*, no-gap … — are not standard: they go)
const SIZE_CLASS = (n) => (n === '1' ? '' : `text-${n === '8' ? '0-8' : n}`);
const STD_TEXT_LOOKS = [
  [/^p-(\d+(?:-\d+)?)$/, () => 'p, li', (m) => SIZE_CLASS(m[1]), 'size'],
  [/^h([1-6])-(\d+(?:-\d+)?)$/, (m) => `h${m[1]}`, (m) => SIZE_CLASS(m[2]), 'size'],
  [/^h-(\d+(?:-\d+)?)$/, () => 'h2, h3', (m) => SIZE_CLASS(m[1]), 'size'],
  [/^label-(\d+(?:-\d+)?)$/, () => 'p:has(> strong:only-child)', (m) => SIZE_CLASS(m[1]),
    'size'],
  [/^h-serif$/, () => 'h2, h3', () => 'serif', 'font'],
  [/^serif$/, () => 'p, li', () => 'serif', 'font'],
  [/^bold-body$/, () => 'p, li', () => 'body-font', 'bold'],
];
const TAGGED = {
  size: /\[\[[^\]]*\b(text|size|headline)-\d/,
  font: /\[\[[^\]]*\b(serif|body-font|futura-bold)\b/,
  bold: /\[\[[^\]]*\bbody-font\b/,
};

/** the bold runs (strong / b) of a line in the body font (Text style), as `bold-body` did */
function bodyFontBold(line) {
  [...line.querySelectorAll('strong, b')].filter((b) => !b.parentElement.closest('strong, b'))
    .forEach((b) => bracketTag([b], 'body-font', line));
}

/**
 * The standard section styles of a section (review build); its text looks become Text style.
 * @param {Object} section The section ({ style, nodes })
 * @param {Element[]} labels Plain-bold label lines marked body-font-bold
 * @returns {string} The styles to write ('' for none)
 */
function stdSectionStyle(section, labels) {
  const styles = (section.style || '').split(',').map((st) => st.trim()).filter(Boolean);
  const elements = section.nodes.filter((n) => n.nodeType === 1 && n.tagName !== 'TABLE');
  const lines = (selector) => elements
    .flatMap((n) => [...(n.matches(selector) ? [n] : []), ...n.querySelectorAll(selector)])
    .filter((line) => !line.closest('table') && text(line) && !line.querySelector('p, li'));
  const out = [];
  const boxed = styles.includes('headline-box');
  styles.forEach((st) => {
    if (st === 'headline-box') {
      // a Large Headline in a box: the box at the content width (a white box when no colour).
      // Product pages: a white box on the white page is no box, its text at the content edge
      // (stryker.com bg-white headlines draw nothing; Pangea "Related products", "Contact us")
      const coloured = styles.some((o) => o !== st && SECTION_OPTIONS.aliases[o]);
      const doc = elements[0] && elements[0].ownerDocument;
      if (!coloured && !stdProductPage(doc)) out.push('box-white');
      return;
    }
    if (st === 'body-font-bold') {
      labels.forEach(bodyFontBold);
      return;
    }
    // a rule across the window: the line above (divider) at full width
    if (st === 'separator-full') {
      out.push('divider', 'full-bleed');
      return;
    }
    const look = STD_TEXT_LOOKS.find(([re]) => re.test(st));
    if (look) {
      const [re, selector, cls, prop] = look;
      const m = st.match(re);
      const tag = cls(m);
      if (tag) {
        const own = (line) => TAGGED[prop].test(line.textContent);
        lines(selector(m)).filter((line) => !own(line)).forEach((line) => {
          if (prop === 'bold') bodyFontBold(line);
          else bracketTag([...line.childNodes], tag, line);
        });
      }
      return;
    }
    const alias = SECTION_OPTIONS.aliases[st];
    // product pages: every text section at the one content width, no narrow column (stryker.com's
    // centred 8/12 or 10/12 columns of a news article are the page's content width); an image
    // alone keeps it (the Mako hero family image)
    const productDoc = section.nodes[0] && section.nodes[0].ownerDocument;
    const words = section.nodes.some((n) => text(n).replace(/https?:\/\/\S+/g, '').trim()
      && !(n.nodeType === 1 && n.matches('p') && n.querySelector('a[href*="/is/image/"], a[href*="/is/content/"], img')
        && text(n) === text(n.querySelector('a') || n)));
    if (alias && alias.includes('narrow') && stdProductPage(productDoc) && words) return;
    // a coloured headline box stays at the content width (no full-bleed)
    if (alias) out.push(...(boxed ? alias.filter((a) => a !== 'full-bleed') : alias));
    // (`cta-inset` is a long-page-detail-corp template look: product pages have no style for it)
    else if (STD_SECTION_STYLES.has(st)
      && !(st === 'cta-inset' && stdProductPage(elements[0] && elements[0].ownerDocument))) out.push(st);
  });
  return [...new Set(out)].join(', ');
}

/**
 * Review build: the empty `spacer` sections go (the standard gap); a jump-bar anchor they
 * held moves to the section that follows them.
 * @param {Object[]} sections The article sections
 */
function stdDropSpacers(sections) {
  for (let i = sections.length - 1; i >= 0; i -= 1) {
    const sec = sections[i];
    if (sec.kind === 'spacer' && !sec.nodes.length && !sec.keepSpacer) {
      const next = sections.slice(i + 1).find((s) => s.nodes.length);
      if (sec.anchor && next) next.anchor = [...new Set([sec.anchor, next.anchor].filter(Boolean).join(', ').split(', '))].join(', ');
      // a rule the spacer carried goes to the next section too
      if (/\b(separator|divider)\b/.test(sec.style || '') && next) {
        // (a rule across the window stays across the window)
        const full = /\bseparator-full\b/.test(sec.style) ? 'separator, separator-full' : 'separator';
        next.style = [full, next.style].filter(Boolean).join(', ');
      }
      if (!sec.anchor || next) sections.splice(i, 1);
    }
  }
}

// the spacer section steps (styles/styles.css: 30px each)
const SPACER_STEPS = [[0, ''], [30, 'spacer'], [60, 'spacer, large'], [90, 'spacer, xlarge'], [120, 'spacer, xxlarge']];

/** The spacer section style nearest to a space in px ('' for none). */
function spacerStep(px) {
  const off = ([step]) => Math.abs(step - px);
  return SPACER_STEPS.reduce((best, step) => (off(step) < off(best) ? step : best))[1];
}

/**
 * Review build: the spacer after a band (markBandGaps) takes the nearest spacer step of the
 * space stryker.com shows there, measured to the next text, image, box or band (Mako "More
 * innovation" 31px to the next band → `spacer`); a spacer that comes to nothing goes.
 * @param {Object[]} sections The article sections
 */
function sizeBandSpacers(sections) {
  for (let i = sections.length - 1; i >= 0; i -= 1) {
    const sec = sections[i];
    if (sec.keepSpacer) {
      const style = spacerStep(sec.spacePx);
      if (style) sec.style = style;
      else sections.splice(i, 1);
    }
  }
}

export default function buildArticle(element, {
  keep = '', spacer = true, componentStyle = null, stdText = false,
} = {}) {
  const doc = element.ownerDocument;
  const main = doc.querySelector('[role="main"]') || element;
  const selector = keep ? `${COMPONENTS}, ${keep}` : COMPONENTS;

  const sections = [];
  let current = null;
  let separatorNext = false;
  // the componentStyle of the component being built
  let extraStyle = '';
  // the section of the last `data-keep="section"` element (`data-keep="join"` joins it)
  let lastKept = null;
  const startSection = (kind, sectionStyle) => {
    const style = [separatorNext || '', sectionStyle, extraStyle]
      .filter(Boolean).join(', ') || undefined;
    separatorNext = false;
    current = {
      kind, style, nodes: [], extra: extraStyle,
    };
    sections.push(current);
    return current;
  };

  // 1. title section
  const title = startSection('title');
  const h1 = main.querySelector('.h1-title h1');
  const hasTitle = !!(h1 && text(h1));
  if (hasTitle) {
    const heading = doc.createElement('h1');
    heading.innerHTML = h1.innerHTML;
    cleanRichText(heading);
    title.nodes.push(heading);
  }
  // the publish date below the title ("03-Apr-2020") is the `first-published` page
  // metadata (YYYY-MM-DD; import-news-detail.js), shown by templates/news-detail/news-detail.js
  const date = main.querySelector('.c-publish-date h5');
  if (date && text(date)) {
    const value = text(date);
    const m = value.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
    const month = m && 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[2].toLowerCase()) / 3 + 1;
    element.setAttribute('data-first-published', month >= 1 && Number.isInteger(month)
      ? `${m[3]}-${String(month).padStart(2, '0')}-${m[1].padStart(2, '0')}`
      : value);
  }
  // the event location below the date ("Kalamazoo, MI, USA"), an H5 line of its own too
  const location = main.querySelector('.c-event-location-properties h5');
  if (location && text(location)) {
    const h5 = doc.createElement('h5');
    h5.textContent = location.textContent.replace(/[\s\u00a0]+/g, ' ').replace(/\s+,/g, ',').trim();
    title.nodes.push(h5);
  }

  // 2.-3. lead media and article components, in source order (outermost only; a
  // slide's own image and headline belong to the carousel)
  const components = [...main.querySelectorAll(selector)].filter((el) => {
    const parent = el.parentElement && el.parentElement.closest(selector);
    return !parent && !el.closest('header, footer, .modal');
  });

  const consumed = new Set();
  // a video with a Large Headline column beside it (2/3 + 1/3 or 50/50):
  // Columns (…, large-headline, gray-lead) in a section of its own; true when built
  const videoRowColumns = (video) => {
    const aside = videoAside(video);
    if (!aside) return false;
    // further Large Headlines in the headline column (a quote) and buttons in either column
    const asideCol = aside.closest('[class*="col-sm-"]');
    const quotes = [...asideCol.querySelectorAll('.c-largeheadline')].filter((h) => h !== aside && text(h));
    const videoCol = video.closest('[class*="col-sm-"]');
    const ctas = [...videoCol.querySelectorAll('.c-curatedcta')].filter((c) => text(c));
    const asideCtas = [...asideCol.querySelectorAll('.c-curatedcta')].filter((c) => text(c));
    // the headline column first in the source row (e.g. Carolyn): the text cell comes first
    const cols = [...asideCol.parentElement.children];
    const mirrored = cols.indexOf(asideCol) < cols.indexOf(videoCol);
    const columns = videoHeadlineColumns(video, aside, doc, quotes, ctas, asideCtas, mirrored);
    if (!columns) return false;
    [aside, ...quotes, ...ctas, ...asideCtas].forEach((c) => consumed.add(c));
    // the source runs the title and small print full width on these pages too: the
    // import script sets `theme: full-width` (templates/news-detail/news-detail-themes.css)
    element.setAttribute('data-news-theme', 'full-width');
    startSection('columns').nodes.push(columns);
    current = null;
    return true;
  };
  // a lead image placed directly below the date (not in a column layout) starts 15px
  // below it on the source: no spacer then
  let leadBelowDate = false;
  // the end of a source column row after the last component (data-row-end, set by
  // long-page-detail-corp-sections.js): a `spacer` section per row level, before the next
  const rowSpacers = (count) => {
    for (let n = 0; n < count; n += 1) sections.push({ kind: 'spacer', style: 'spacer', nodes: [] });
    if (count) current = null;
  };
  let rowEnds = 0;
  components.forEach((component) => {
    if (consumed.has(component)) return;
    rowSpacers(rowEnds);
    rowEnds = Number(component.getAttribute('data-row-end') || 0);
    const isFirst = current === title;
    if (componentStyle) {
      extraStyle = componentStyle(component) || '';
      if (current && current !== title && current.extra !== extraStyle) current = null;
    }
    if (keep && component.matches(keep)) {
      if (component.getAttribute('data-keep') === 'section') {
        // review build: a block in the narrow column (col-8-centre, componentStyle) is in it too
        const keptStyle = [component.getAttribute('data-section-style'),
          STD_DRAFT_IMPORT && extraStyle === 'col-8-centre' ? extraStyle : ''].filter(Boolean).join(', ');
        const kept = startSection('kept', keptStyle || undefined);
        kept.nodes.push(component);
        if (component.hasAttribute('data-section-props')) {
          kept.props = JSON.parse(component.getAttribute('data-section-props'));
        }
        component.removeAttribute('data-section-style');
        component.removeAttribute('data-section-props');
        lastKept = sections[sections.length - 1];
        current = null;
        return;
      }
      // its content (paragraphs) in a section of its own, e.g. a full-width image; with no
      // content, a section of its style alone (OR staff `gold-bar`), as a spacer
      if (component.getAttribute('data-keep') === 'nodes') {
        const style = component.getAttribute('data-section-style') || undefined;
        // review build: the spacer the space below a band asks for (markBandGaps) stays
        if (component.hasAttribute('data-std-spacer') && style) {
          sections.push({
            kind: 'spacer',
            style,
            nodes: [],
            keepSpacer: true,
            spacePx: Number(component.getAttribute('data-std-spacer')) || 0,
          });
          current = null;
          return;
        }
        startSection(component.children.length || !style ? 'kept' : 'spacer', style)
          .nodes.push(...component.children);
        current = null;
        return;
      }
      if (component.getAttribute('data-keep') === 'join' && lastKept) {
        lastKept.nodes.push(component);
        return;
      }
      if (!current || !current.kind.startsWith('body')) startSection('body');
      current.nodes.push(component);
      return;
    }
    // an empty Large Headline outside a column row is 30px of space on the source (its
    // bottom margin; Mako surgeon campaign: three before "CLINICAL STUDIES"): a `spacer`
    // section (consecutive ones merge into `spacer, large / xlarge` below). Right after a
    // rule, the rule with the space below it: a `separator, spacer` section (Mako surgeon
    // campaign "INSIGHTFUL DATA ANALYTICS", Mako thank-you page)
    // (the page's first one too when it follows the local nav: data-spacer, sections.js)
    if (component.matches('.c-largeheadline') && (!isFirst || component.hasAttribute('data-spacer')) && !text(component)
      && !component.querySelector('img, picture, video, iframe, [data-asset-path]')
      && (!component.closest('[class*="col-sm-"], [class*="col-md-"]')
        // a percentage margin's spacer may be in a row of one column (page text: promoting
        // global health; not in the review build)
        || (!STD_DRAFT_IMPORT && component.hasAttribute('data-spacer-wide')
          && component.closest('.row').parentElement.closest('.row')?.querySelectorAll(':scope > [class*="col-"]').length === 1))) {
      // (a percentage margin on the source, blankLineSpacers in sections.js: `spacer, wide`;
      // the review build: a spacer)
      const wide = !STD_DRAFT_IMPORT && component.hasAttribute('data-spacer-wide') ? ', wide' : '';
      // review build: a hidden section title (a jump bar target) keeps its anchor on the spacer
      const anchor = STD_DRAFT_IMPORT ? component.getAttribute('data-anchor') : null;
      sections.push({
        kind: 'spacer',
        style: separatorNext ? `${separatorNext}, spacer${wide}` : `spacer${wide}`,
        nodes: [],
        ...(anchor ? { anchor } : {}),
      });
      separatorNext = false;
      current = null;
      return;
    }
    if (component.matches('.c-autocarousel')) {
      if (STD_DRAFT_IMPORT) {
        // review build: the carousel itself, for the hero-image-slide parser (product pages: or
        // an ambient Dynamic Media video, Connected OR "Stryker's Connected OR Integration
        // Platform")
        const ambient = stdReviewPage(doc) && [...component.querySelectorAll('[data-asset-path]')]
          .some((el) => !el.getAttribute('data-asset-path').startsWith('/content/dam/'));
        // a slide that is an XF whose content an earlier step took for the slide matching
        // (Copilot's "Introducing Copilot", NPseal's "Portable healing"): an empty carousel; its
        // place is kept for the slide's Fragment block (slideFragments, import-corp-pages.js)
        if (!component.querySelector('img') && !ambient && stdProductPage(doc)
          && !component.closest('.slick-cloned')) {
          const slot = doc.createElement('p');
          slot.setAttribute('data-std-slide-slot', '');
          slot.textContent = 'slide';
          startSection('kept').nodes.push(slot);
          current = null;
          return;
        }
        if (!component.querySelector('img') && !ambient) return;
        // a single slide whose button is grey, blue or purple (a.btn-gray "Contact us", a.btn-blue
        // "Join our talent network"): that Buttons colour; the slides of a carousel get it per
        // slide (hero-image-slide.js)
        const slides = component.querySelectorAll('.carouselslide:not(.slick-cloned)');
        const colour = slides.length <= 1 ? ['btn-gray', 'btn-blue', 'btn-purple']
          .find((c) => component.querySelector(`.curatedcta a.${c}`)) : '';
        startSection('hero', colour || undefined).nodes.push(component);
        return;
      }
      const hero = heroSlide(component, doc);
      if (!hero) return;
      startSection('hero').props = hero.props;
      current.nodes.push(hero.block);
      current = null;
      return;
    }
    if (component.matches('.c-standalone-image')) {
      const nodes = imageNodes(component, doc);
      if (!nodes.length) return;
      // a linked image (TEACH thank-you: the FINISH button image, centred): its link alone
      // on the next line, in a section of its own with the `image-link` style (scripts/corp.js
      // makes the image clickable from it), `center` when the source centres it; the link
      // text is the image's alt, else the address
      const img = component.querySelector('img');
      const link = img && img.closest('a[href]');
      if (link && component.contains(link)) {
        const a = doc.createElement('a');
        a.setAttribute('href', newTabHref(link, absoluteAsset(link.getAttribute('href'))));
        a.textContent = (img.getAttribute('alt') || '').trim() || a.getAttribute('href');
        const p = doc.createElement('p');
        p.append(a);
        nodes.splice(1, 0, p);
        const style = ['image-link', link.closest('.text-center') ? 'center' : ''].filter(Boolean).join(', ');
        startSection('image', style).nodes.push(...nodes);
        current = null;
        return;
      }
      // the lead image, or an image in a narrow source column, is a section of its own
      const columnStyle = imageColumnStyle(component);
      if (isFirst && !component.closest('.colctrl')) leadBelowDate = true;
      if (isFirst || columnStyle) {
        startSection(isFirst ? 'lead' : 'image', columnStyle || undefined).nodes.push(...nodes);
        current = null;
        return;
      }
      // an image joins the article section it follows, whatever its copy size
      if (!current || !current.kind.startsWith('body')) startSection('body');
      current.nodes.push(...nodes);
      return;
    }
    // the importer drops <hr> elements before the transform, so the rule is also found by
    // its AEM wrapper (.sectionseparator)
    if (component.matches('.c-section-separator, .sectionseparator')) {
      // a horizontal rule between parts of the article (e.g. before "About AVS"): the
      // next section starts with it — `separator` section style (1px grey rule on top).
      // (A section holding only the rule would be dropped by the importer.)
      // A rule the source sets in an otherwise empty column row has the row's spacing below
      // it as well: `separator-row` (40 separators, e.g. endoscopy courses)
      const row = component.closest('.colctrl');
      const inRow = row && !text(row) && !row.querySelector('img, [data-asset-path], iframe, form, table');
      separatorNext = inRow ? 'separator, separator-row' : 'separator';
      // review build: a rule outside the page's content container (stryker.com: right in the
      // page column, not in a column row's .container) spans the window — the divider, full width
      if (STD_DRAFT_IMPORT && !component.closest('.container')) separatorNext += ', separator-full';
      current = null;
      return;
    }
    if (component.matches('.c-customizeable')) {
      // related-content cards: own full-width section — its heading as default
      // content, the grid left for the cards-corp-teaser parser
      if (!component.querySelector('.item img')) return;
      const section = startSection('cards');
      const heading = component.querySelector('h2');
      if (heading && text(heading)) {
        const h2 = doc.createElement('h2');
        h2.textContent = text(heading);
        // product pages (review build): a title with a line under it on stryker.com
        // (h2.border-bottom-gold, drawn grey; TPX HD "Related products") is an underlined
        // heading, as the section titles are
        if (stdProductPage(doc) && heading.classList.contains('border-bottom-gold')) {
          const u = doc.createElement('u');
          u.append(...h2.childNodes);
          h2.append(u);
        }
        section.nodes.push(h2);
        heading.remove();
      }
      // standardised pages build: the grid's description under its title (h3
      // .c-customizable-description, Vocera "Explore Vocera products and solutions."): a paragraph
      if (STD_PAGES_IMPORT) {
        component.querySelectorAll('.c-customizable-description').forEach((desc) => {
          if (text(desc)) {
            // (a Heading 3 as on stryker.com: Egyptienne Light, the h3 size)
            const p = doc.createElement(desc.matches('h3') ? 'h3' : 'p');
            p.textContent = text(desc);
            section.nodes.push(p);
          }
          desc.remove();
        });
      }
      section.nodes.push(component);
      current = null;
      return;
    }
    // a 50/50 row whose Large Headline column comes before the video: build the row now
    if (component.matches('.c-largeheadline') && headlineVideo(component) && !consumed.has(headlineVideo(component))) {
      const video = headlineVideo(component);
      if (videoRowColumns(video)) {
        consumed.add(video);
        return;
      }
    }
    if (component.matches('.c-standalone-video')) {
      if (!component.querySelector('[data-asset-path], iframe[src]')) return;
      if (videoRowColumns(component)) return;
      // a video with article text in the other half of the row: Columns (columns-50-50)
      const textAside = videoTextAside(component);
      const textColumns = textAside && videoTextColumns(component, textAside, doc);
      if (textColumns) {
        consumed.add(textAside.closest(COMPONENTS) || textAside);
        // the source row spans the whole container (e.g. InsideOut): full-width theme
        element.setAttribute('data-news-theme', 'full-width');
        startSection('columns').nodes.push(textColumns);
        current = null;
        return;
      }
      // a video in a narrow source column (the other column empty) is a section of its
      // own with the image column style, which caps the video block as well
      const columnStyle = imageColumnStyle(component);
      if (columnStyle) {
        startSection('video', columnStyle).nodes.push(component);
        current = null;
        return;
      }
      if (!current || current.kind !== 'body') startSection('body');
      current.nodes.push(component);
      return;
    }
    // the page title the long-page-detail transformer marked (`data-page-title`: the first
    // Large Headline of a page without a title): the page H1, in the title section when it
    // opens the page, otherwise in a section of its own
    if (component.matches('.c-largeheadline[data-page-title]')) {
      const lines = headlineNodes(component, doc);
      // the title: the lines up to the first copy line; a heading of another level in the
      // headline follows the H1 as that heading, the copy lines as paragraphs
      const firstCopy = lines.findIndex((line) => line.copyLine);
      const head = firstCopy < 0 ? lines : lines.slice(0, firstCopy);
      const titleLines = head.filter((line) => !line.headingLevel);
      if (titleLines.length) {
        const others = [
          ...head.filter((line) => line.headingLevel)
            .map((line) => rename(line, line.headingLevel)),
          ...(firstCopy < 0 ? [] : lines.slice(firstCopy)),
        ];
        const styles = headlineStyles(component);
        const section = isFirst ? title : startSection('headline', styles || undefined);
        if (isFirst && styles) title.style = [title.style, styles].filter(Boolean).join(', ');
        section.nodes.push(titleHeading(titleLines, doc), ...others);
        current = null;
        return;
      }
    }
    // no page title (.h1-title) and the article opens with a 2vw Large Headline below the
    // date (e.g. OptaBlate, ProStep): that headline is the page H1, in its own section with
    // the `headline-2vw` style (the source size)
    if (isFirst && !hasTitle && component.matches('.c-largeheadline')
      && component.querySelector('[class*="fontsize-2vw"]') && text(component)) {
      const lines = headlineNodes(component, doc);
      if (lines.length) {
        const heading = rename(lines[0], 'h1');
        // (standardised pages build: the title keeps its Bold / Bold + Italic, the Futura bold
        // and gold stryker.com draws it in: Cranial Guidance Software's gold title)
        if (!STD_PAGES_IMPORT) heading.querySelectorAll('strong, em').forEach(unwrap);
        startSection('headline', 'headline-2vw').nodes.push(heading, ...lines.slice(1));
        current = null;
        return;
      }
    }
    // no page title and the first rich text opens with a 1.5em Futura bold line (21px,
    // e.g. the Emergency Relief Bed release): that line is the page H1, in its own
    // section with the `h1-21` style (the source size); the rest of the text follows
    if (isFirst && !hasTitle && component.matches('.c-rich-text-editor')) {
      const heading = richTextTitle(component, doc);
      if (heading) {
        startSection('headline', 'h1-21').nodes.push(heading);
        current = null;
      }
    }
    // a large headline in a white box (stryker.com .largeheadline.has-background.bg-white,
    // its text 20px in) and / or centred: a section of its own with the `headline-box` /
    // `center` styles
    // a headline whose lines are centred only in part (the VLC landing pages' "Coming soon!"
    // above a left-aligned intro): a section per run of lines, `center` on the centred runs
    // (template CSS joins consecutive boxes)
    const partlyCentred = component.matches('.c-largeheadline')
      && [...component.querySelectorAll('.line')].some((line) => text(line) && centredLine(line));
    if (component.matches('.c-largeheadline') && (headlineStyles(component) || partlyCentred)) {
      const nodes = headlineNodes(component, doc);
      if (!nodes.length) return;
      const box = boxStyles(component);
      const runs = [];
      nodes.forEach((node) => {
        const centred = !!node.centredLine;
        if (!runs.length || runs[runs.length - 1].centred !== centred) {
          runs.push({ centred, nodes: [] });
        }
        runs[runs.length - 1].nodes.push(node);
      });
      runs.forEach((run) => {
        const style = [box, run.centred ? 'center' : ''].filter(Boolean).join(', ');
        startSection('headline', style || undefined).nodes.push(...run.nodes);
      });
      current = null;
      return;
    }
    // a curated CTA (buttons and a link list, 40px in on the source): `cta-inset`; a CTA the
    // source centres (an offset grid column) stays centred below
    const ctaOffset = component.closest('[class*="aem-GridColumn--offset--default--"]');
    const ctaCentred = ctaOffset && !/aem-GridColumn--offset--default--0\b/.test(ctaOffset.className);
    if (component.matches('.c-curatedcta') && !ctaCentred) {
      const nodes = buttonNodes(component, doc);
      if (!nodes.length) return;
      if (!current || current.kind !== 'cta') startSection('cta', 'cta-inset');
      current.nodes.push(...nodes);
      return;
    }
    if (component.matches('.c-curatedcta, .buttonset')) {
      const nodes = buttonNodes(component, doc);
      if (!nodes.length) return;
      // a button is centred when the source centres it (an offset grid column, e.g. the
      // ICU "Nominate a hero" CTA) or it follows centred text; otherwise it stays
      // left-aligned under the article text (e.g. "Listen to the podcast episode")
      const offset = component.closest('[class*="aem-GridColumn--offset--default--"]');
      const centred = (offset && !/aem-GridColumn--offset--default--0\b/.test(offset.className))
        || (current && current.kind.startsWith('center'));
      if (centred) {
        if (!current || !current.kind.startsWith('center')) startSection('center', 'center');
      } else if (!current || !current.kind.startsWith('body')) {
        startSection('body');
      }
      current.nodes.push(...nodes);
      return;
    }
    const {
      nodes, centred, right, size,
    } = component.matches('.c-rich-text-editor')
      ? richTextNodes(component, doc)
      : { nodes: headlineNodes(component, doc), centred: false };
    const align = (centred && 'center') || (right && 'right') || '';
    if (!nodes.length) return;
    // a run of rich text with the same alignment and copy styles is one section; the
    // copy styles sit next to `center` (e.g. `center, p-1-25, serif`). A plain-bold
    // paragraph (boldBody) gets a section of its own with `bold-body`.
    nodes.forEach((node) => {
      const copyStyle = node.copyStyle !== undefined ? node.copyStyle : size;
      const extra = node.headingStyle ? [node.headingStyle]
        : [copyStyle || '', node.boldBody ? 'bold-body' : ''].filter(Boolean);
      const styles = [align, ...extra].filter(Boolean);
      const kind = [align || 'body', ...extra].join(' ');
      // an Egyptienne h3 (or h2) adds `h-serif` to its section (it stays with the copy around
      // it); a Futura h3 in the same run starts a new section
      let h3Font = null;
      if (node.tagName === 'H3' || (node.tagName === 'H2' && node.serifHeading)) {
        h3Font = node.serifHeading ? 'serif' : 'futura';
      }
      const otherH3Font = h3Font && current && current.h3Font && current.h3Font !== h3Font;
      if (!current || current.kind !== kind || otherH3Font) {
        startSection(kind, styles.join(', ') || undefined);
      }
      if (h3Font) {
        if (h3Font === 'serif' && current.h3Font !== 'serif') {
          current.style = [current.style, 'h-serif'].filter(Boolean).join(', ');
        }
        current.h3Font = h3Font;
      }
      current.nodes.push(node);
    });
  });
  extraStyle = '';

  // 4. disclaimer: references (when the article has them) and the document code, in
  // source order. The page's own "Last Updated" wrapper (#publishedDate) is not content.
  const disclaimers = [...doc.querySelectorAll('.c-disclaimer')]
    .filter((el) => !el.querySelector('#publishedDate') && !el.parentElement.closest('.c-disclaimer') && text(el));
  const disclaimerNodes = footnoteList(disclaimers.flatMap((disclaimer) => {
    const box = doc.createElement('div');
    box.innerHTML = disclaimer.innerHTML;
    cleanRichText(box, { wholeParagraphs: true });
    return blockNodes(box, doc);
  }), doc);
  // small print: the corp `disclaimer` section style (11.2px copy; references as
  // "N: " entries 15px apart, then the document code)
  // references authored as "1: …" paragraphs keep that look: `references-spaced`
  const disclaimerStyle = disclaimerNodes.converted ? 'disclaimer, references-spaced' : 'disclaimer';
  rowSpacers(rowEnds);
  if (disclaimerNodes.length) startSection('disclaimer', disclaimerStyle).nodes.push(...disclaimerNodes);
  // a rule at the end of the page, nothing after it (Mako thank-you page, above the footer):
  // a `spacer` section with the rule (its spacing: template CSS)
  if (separatorNext) {
    sections.push({ kind: 'spacer', style: `${separatorNext}, spacer`, nodes: [] });
  }

  // the title section (when it holds the H1) is followed by a `spacer` section: the
  // article starts 46px below the date on the source (30px spacer + the 15px title gap) —
  // except a lead image placed directly below the date, 15px below it
  const opensWithHeadline = sections.some((section) => section.kind === 'headline');
  if (spacer && (title.nodes.some((node) => node.tagName === 'H1') || opensWithHeadline) && !leadBelowDate) {
    sections.splice(sections.indexOf(title) + 1, 0, { kind: 'spacer', style: 'spacer', nodes: [] });
  }

  // two, three or four `spacer` sections in a row are one `spacer, large / xlarge / xxlarge`
  // (one section for authors, the same height: template CSS)
  const SIZES = ['', 'large', 'xlarge', 'xxlarge'];
  for (let i = 0; i < sections.length; i += 1) {
    let n = 1;
    while (sections[i].kind === 'spacer' && sections[i].style === 'spacer' && !sections[i].keepSpacer
      && sections[i + n] && sections[i + n].kind === 'spacer' && sections[i + n].style === 'spacer'
      && !sections[i + n].keepSpacer && n < 4) n += 1;
    if (n > 1) {
      // the anchors of merged spacers (review build) stay on the one section
      const anchors = sections.slice(i, i + n).map((sec) => sec.anchor).filter(Boolean);
      if (anchors.length) sections[i].anchor = [...new Set(anchors.join(', ').split(', '))].join(', ');
      sections.splice(i + 1, n - 1);
      sections[i].style = `spacer, ${SIZES[n - 1]}`;
    }
  }

  if (stdText) stdFragmentText(sections);
  if (STD_DRAFT_IMPORT) stdDropSpacers(sections);
  if (STD_DRAFT_IMPORT) sizeBandSpacers(sections);

  // rebuild the body: sections separated by <hr>, each with its Section Metadata (a
  // `spacer` section is the metadata alone)
  const out = [];
  sections.filter((section) => section.nodes.length || section.kind === 'spacer').forEach((section, i) => {
    if (i > 0) out.push(doc.createElement('hr'));
    out.push(...section.nodes);
    // a section holding purple / blue buttons gets the btn-purple / btn-blue style (review
    // build: one holding a plain-bold label, tagPlainBoldLabels, the body-font-bold style)
    const MARKS = STD_DRAFT_IMPORT ? ['data-btn-style', 'data-section-style'] : ['data-btn-style'];
    const markSelector = MARKS.map((m) => `[${m}]`).join(', ');
    const marked = section.nodes.flatMap((node) => (node.nodeType === 1
      ? [...(node.matches(markSelector) ? [node] : []), ...node.querySelectorAll(markSelector)]
      : []));
    const markStyles = marked.flatMap((el) => MARKS.map((m) => el.getAttribute(m)).filter(Boolean));
    [...new Set(markStyles)].forEach((style) => {
      if (STD_DRAFT_IMPORT && (section.style || '').split(', ').includes(style)) return;
      section.style = [section.style, style].filter(Boolean).join(', ');
    });
    // (a spacer section keeps its spacer style: spacers are not a section choice)
    if (STD_DRAFT_IMPORT && !section.keepSpacer) {
      const labels = marked.filter((el) => el.getAttribute('data-section-style') === 'body-font-bold');
      section.style = stdSectionStyle(section, labels) || undefined;
    }
    marked.forEach((el) => MARKS.forEach((m) => el.removeAttribute(m)));
    section.nodes.forEach((node) => { if (node.nodeType === 1) node.removeAttribute('data-keep'); });
    // the section's style, then its properties (the hero's `Text position` …; review build: a
    // jump bar anchor)
    const props = section.props || {};
    if (section.style || section.anchor || Object.keys(props).length) {
      out.push(WebImporter.Blocks.createBlock(doc, {
        name: 'Section Metadata',
        cells: {
          ...(section.style ? { style: section.style } : {}),
          ...props,
          ...(section.anchor ? { anchor: section.anchor } : {}),
        },
      }));
    }
  });
  element.replaceChildren(...out);
}

// helpers for the long-page-detail-corp column rows (long-page-detail-corp-sections.js)
export {
  SIZE_STYLES, SIZE_TAGS, text, cleanRichText, richTextNodes, imageNodes, buttonNodes,
  headlineNodes, titleHeading, blockNodes, absoluteAsset, newTabHref, heroText, heroTextRows,
  heroImage,
};
