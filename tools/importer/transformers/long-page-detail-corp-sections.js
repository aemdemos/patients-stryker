/* global WebImporter */

/**
 * Transformer: www.stryker.com long-page-detail pages (template long-page-detail-corp) and
 * their shared Experience Fragments — page structure (#469).
 *
 * The pages use the same stryker.com components as the news articles, so beforeTransform
 * prepares the long-page-detail parts and then rebuilds <body> with the template's own copy
 * of the news-detail article builder (long-page-detail-corp-article.js → buildArticle):
 *   1. Experience Fragment slots (.experiencefragment): an empty slot is dropped. The slot
 *      shows the page's XF (long-page-detail-corp-xf.js, from the customer's export). Every
 *      live XF of the export is a fragment document (step 2, #488; decided 2026-11-02: the
 *      customer mapping is the source of truth): a `Fragment` block in a section of its own,
 *      at the XF → fragment path (xf-fragment-path.js). An XF that stryker.com no longer
 *      publishes (UNPUBLISHED_XFS) is imported inline, as before. The same XF shown twice is
 *      imported once.
 *   2. section titles (.c-section-title, e.g. the Virtual Learning Center video title): the
 *      title as an underlined Heading 2 (the grey rule below it, authoring conventions),
 *      then its description (Heading 3) as on the source.
 *   3. a video caption (.c-standalone-video .desc-content) follows the video as a paragraph.
 *   4. Resources & downloads (.c-resourcesanddownload) stay in the article section for the
 *      cards-corp-resources parser; their title ("Brochures") is an underlined Heading 2
 *      before them.
 *   5. the source back link (.c-back-button) is not content and is not migrated (no back
 *      link on the corp pages).
 *   6. components the source sets in the centred AEM grid column (offset 1, 10 or 11 of 12
 *      columns: the Virtual Learning Center video item) get the `column-10-12` section
 *      style (the template CSS sets the 10/12 column and the 11/12 downloads row).
 *   7. a video whose asset is a plain DAM file (data-asset-path /content/dam/…), not a
 *      Dynamic Media video, renders nothing on stryker.com: it is dropped instead of becoming
 *      a broken player (e.g. Introducing Blueprint® Mixed Reality).
 *   8. an address written right after a colon ("found at:https://…") gets a space after the
 *      colon: EDS reads `:https:` as an icon and the text would disappear.
 * The H1 title, rich text, separators and the small print (`disclaimer`) are built as in
 * the news articles. No `spacer` section follows the title.
 */

import buildArticle, {
  richTextNodes, imageNodes, buttonNodes, headlineNodes, titleHeading, absoluteAsset, newTabHref,
  heroText, heroTextRows, heroImage,
} from './long-page-detail-corp-article.js';
import { videoLink } from '../parsers/video.js';
import { convertBeforeRows, convertAfterRows, panelOptions } from './long-page-detail-corp-components.js';
import PAGE_XF_SLOTS from '../long-page-detail-corp-xf-slots.js';
import { xfToFragmentPath } from '../xf-fragment-path.js';
import PAGE_XFS from '../long-page-detail-corp-xf.js';
import PRODUCT_XFS from '../product-detail-xf.js';
import REVIEW_XFS from '../review-pages-xf.js';
import SLIDE_XFS from '../product-detail-slide-xf.js';
import {
  STD_DRAFT_IMPORT, STD_REVIEW_IMPORT, STD_PAGES_IMPORT, stdProductPage, stdReviewPage,
} from './corp-text-markers.js';
import XF_TEXT from '../std-xf-text.js';

const TEMPLATES = ['long-page-detail-corp', 'long-page-detail-corp-fragments'];

// a source data table as a Table block (staging build only, dataTables)
const STD_TABLE = 'table[data-std-table]';

// links whose stryker.com page redirects (301): the final page instead (AGENTS.md, link
// rewriting), found by checking every site link of the pages
const SOURCE_REDIRECTS = {
  '/us/en/surgical-technologies/products/surgicount-safety-sponge-system/surgicount-index/badge-request---contact-us.html':
    '/us/en/surgical-technologies/products/surgicount-safety-sponge-system.html',
};

// the export's XFs that stryker.com no longer publishes (404, checked 2026-12-02): F06 (connected
// OR surgical workflow) and F34 (the Jay Keener clinical corner series, a page not migrated)
const UNPUBLISHED_XFS = new Set([
  '/content/experience-fragments/stryker/endoscopy/en/systems/connected_or/surgical-workflow/master',
  '/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-corner-series---dr--jay-keener/master',
]);
const MAPPED_XFS = new Set(Object.values(PAGE_XFS).flat());

/**
 * The fragment document path of a page's XF, or null when the XF is imported inline (not in
 * the export, or no longer published).
 * @param {string} xf XF path (as in the export, no .html)
 * @returns {string|null}
 */
export function fragmentPath(xf) {
  return MAPPED_XFS.has(xf) && !UNPUBLISHED_XFS.has(xf) ? xfToFragmentPath(xf) : null;
}

/**
 * Run as the import's `preprocess`, before the importer drops empty paragraphs: an empty
 * paragraph in a Large Headline line with text after it (biologics: an &nbsp; paragraph
 * between "Coming soon!" and the intro) is a blank line on the source, so it becomes line
 * breaks (headlineNodes keeps them).
 * @param {Document} document
 */
/**
 * Run as the import's `preprocess` (before the importer's cleanup drops empty paragraphs): a
 * Button Set right after a rich text that ends on a blank paragraph (stryker.com ASC operating
 * room, pre- / post-operative "Learn more": `<p>&nbsp;</p>`, then the button, 49px under the
 * text) is marked `data-blank-before`; its buttons carry it to the Columns `button-gap` variant
 * (semantic transformer). SKILL Connect's buttons, with no blank line, are not marked.
 */
export function markBlankBeforeButtons(document) {
  const blank = (p) => p && p.tagName === 'P' && !p.textContent.replace(/\u00a0/g, ' ').trim()
    && !p.querySelector('img, picture, iframe');
  document.querySelectorAll('.buttonset').forEach((set) => {
    const prev = set.previousElementSibling;
    const box = prev && prev.matches('.text, .parbase') && prev.querySelector('.c-rich-text-editor > div');
    if (box && blank(box.lastElementChild)) set.setAttribute('data-blank-before', '');
  });
}

export function keepHeadlineBlankLines(document) {
  const blank = (node) => !(node.textContent || '').replace(/\u00a0/g, ' ').trim()
    && !(node.nodeType === 1 && node.querySelector('img, picture, iframe'));
  const textBeside = (node, dir) => {
    for (let n = node[dir]; n; n = n[dir]) {
      if (!blank(n)) return true;
    }
    return false;
  };
  document.querySelectorAll('.c-largeheadline .line p').forEach((p) => {
    if (!blank(p) || !textBeside(p, 'nextSibling')) return;
    // between two text paragraphs: the line break that ends the first one as well
    const breaks = textBeside(p, 'previousSibling') ? 2 : 1;
    p.replaceWith(...Array.from({ length: breaks }, () => document.createElement('br')));
  });
}

// pages whose blank rich-text paragraphs are kept as space (blankLineSpacers), page by page
const BLANK_LINE_PAGES = new Set([
  '/us/en/training-and-education/orthopaedics/joint-replacement/Mako_surgeon_campaign.html',
  // the blank lines around the climate goals and under "Stryker locations*"
  '/us/en/about/corporate-responsibility/environmental-programs.html',
]);

/**
 * Run as the import's `preprocess` as well: on the BLANK_LINE_PAGES, a blank paragraph
 * (&nbsp;) between two parts of a rich text is about 34px of space on the source (Mako
 * surgeon campaign: before "Cut less", around "Turn data into insights", two after the
 * "**Patient satisfaction" note). The rich text is split there, with an empty Large Headline
 * per blank line between the parts and after the last one, which the article builder makes
 * a `spacer` section. Not in tabs or accordion panels.
 * @param {Document} document
 * @param {string} url the source page URL
 */
function reviewBlankLineSpacers(document, url) {
  if (!BLANK_LINE_PAGES.has(new URL(url).pathname)) return;
  const blank = (node) => node.nodeType !== 1 || (node.tagName === 'P'
    && !node.textContent.replace(/\u00a0/g, ' ').trim() && !node.querySelector('img, picture, iframe'));
  document.querySelectorAll('.text.parbase > .c-rich-text-editor > div').forEach((box) => {
    const component = box.parentElement.parentElement;
    // text in tabs and accordion panels keeps its own spacing
    if (component.closest('.c-tabs, .panel, .c-accordion')) return;
    // the text parts and blank lines in order (blank lines before the first text dropped)
    const items = [];
    [...box.childNodes].forEach((node) => {
      const prev = items[items.length - 1];
      if (node.nodeType === 1 && blank(node)) {
        if (items.length) items.push(null);
      } else if (prev) prev.push(node);
      else if (!blank(node) || items.length) items.push([node]);
    });
    if (!items.includes(null)) return;
    const parts = items.filter(Boolean);
    box.replaceChildren(...parts[0]);
    let last = component;
    items.slice(items.indexOf(parts[0]) + 1).forEach((item) => {
      if (!item) {
        const spacer = document.createElement('div');
        spacer.className = 'largeheadline';
        const headline = document.createElement('div');
        headline.className = 'c-largeheadline page-section container';
        spacer.append(headline);
        last.after(spacer);
        last = spacer;
        return;
      }
      if (!item.some((node) => !blank(node))) return;
      const copy = component.cloneNode(true);
      copy.querySelector('.c-rich-text-editor > div').replaceChildren(...item);
      last.after(copy);
      last = copy;
    });
  });
}

export function blankLineSpacers(document, url) {
  if (STD_DRAFT_IMPORT) {
    reviewBlankLineSpacers(document, url);
    return;
  }
  // on every page (decided 2026-11-17): a blank line between two parts of the page's own text;
  // on the listed pages also the blank lines after a text and the percentage margins below
  const listed = BLANK_LINE_PAGES.has(new URL(url).pathname);
  const blank = (node) => node.nodeType !== 1 || (node.tagName === 'P'
    && !node.textContent.replace(/\u00a0/g, ' ').trim() && !node.querySelector('img, picture, iframe'));
  // text inside a block keeps its own spacing: a row of several columns (a Columns block)
  const inBlock = (component) => {
    const row = component.closest('.colctrl .row');
    return !!row && row.querySelectorAll(':scope > [class*="col-"]').length > 1;
  };
  document.querySelectorAll('.text.parbase > .c-rich-text-editor > div').forEach((box) => {
    const component = box.parentElement.parentElement;
    // text in tabs and accordion panels keeps its own spacing
    if (component.closest('.c-tabs, .panel, .c-accordion')) return;
    if (!listed && inBlock(component)) return;
    // the text parts and blank lines in order (blank lines before the first text dropped)
    const items = [];
    [...box.childNodes].forEach((node) => {
      const prev = items[items.length - 1];
      if (node.nodeType === 1 && blank(node)) {
        if (items.length) items.push(null);
      } else if (prev) prev.push(node);
      else if (!blank(node) || items.length) items.push([node]);
    });
    if (!listed) {
      // only the blank lines between two text parts (a blank line closing a text may already
      // be the gap to what follows: build-your-ASC "Wherever you are…", 45px with none, 47px)
      while (items.length && items[items.length - 1] === null) items.pop();
    }
    // a last paragraph closing on a line break and a no-break space (environmental programs
    // "To achieve these carbon goals…<br>&nbsp;"): a blank line after the text as well
    const lastP = [...box.children].filter((el) => el.tagName === 'P').pop();
    if (listed && lastP && lastP === box.lastElementChild
      && items.length && items[items.length - 1]) {
      const tail = [...lastP.childNodes];
      const nbsp = tail.length > 1 && tail[tail.length - 1].nodeType === 3
        && tail[tail.length - 1].textContent.includes('\u00a0') && !tail[tail.length - 1].textContent.replace(/\u00a0/g, ' ').trim();
      if (nbsp && tail[tail.length - 2].nodeName === 'BR') {
        tail[tail.length - 1].remove();
        tail[tail.length - 2].remove();
        items.push(null);
      }
    }
    // a percentage bottom margin / top padding on the text box (2% or more: "Energy
    // efficiency" 3%, "Design for sustainability" padding 2%): space that scales with the width,
    // about 30px on desktop and little on phones: a `spacer, wide` after / before it (on every
    // page since 2026-11-17, for the page's own text: promoting global health "Addressing
    // affordability" 3%, "Medical education" padding 2%)
    const boxStyle = box.getAttribute('style') || '';
    const pct = (prop) => Number((new RegExp(`(?:^|;)\\s*${prop}:\\s*(\\d+(?:\\.\\d+)?)%`).exec(boxStyle) || [])[1] || 0);
    const wideSpacer = () => {
      const spacer = document.createElement('div');
      spacer.className = 'largeheadline';
      const headline = document.createElement('div');
      headline.className = 'c-largeheadline page-section container';
      headline.setAttribute('data-spacer-wide', '');
      spacer.append(headline);
      return spacer;
    };
    // (on other pages than the listed ones: a plain text box, not a coloured one, whose padding
    // is inside it, and not a hero's text)
    const plain = listed || (!box.matches('.has-background, .dimensional-box')
      && !component.closest('.c-autocarousel, .overlayparsys, .pDiv, .fullWidthImageHero, .c-full-bleed-panel'));
    if (plain && pct('padding-top') >= 2) component.before(wideSpacer());
    if (plain && pct('margin-bottom') >= 2) {
      // after the text (and its blank lines, below)
      component.setAttribute('data-wide-after', '');
    }
    if (!items.includes(null)) {
      if (component.hasAttribute('data-wide-after')) component.after(wideSpacer());
      return;
    }
    const parts = items.filter(Boolean);
    box.replaceChildren(...parts[0]);
    let last = component;
    items.slice(items.indexOf(parts[0]) + 1).forEach((item) => {
      if (!item) {
        const spacer = document.createElement('div');
        spacer.className = 'largeheadline';
        const headline = document.createElement('div');
        headline.className = 'c-largeheadline page-section container';
        spacer.append(headline);
        last.after(spacer);
        last = spacer;
        return;
      }
      if (!item.some((node) => !blank(node))) return;
      const copy = component.cloneNode(true);
      copy.querySelector('.c-rich-text-editor > div').replaceChildren(...item);
      last.after(copy);
      last = copy;
    });
    if (component.hasAttribute('data-wide-after')) {
      const spacer = document.createElement('div');
      spacer.className = 'largeheadline';
      const headline = document.createElement('div');
      headline.className = 'c-largeheadline page-section container';
      headline.setAttribute('data-spacer-wide', '');
      spacer.append(headline);
      last.after(spacer);
    }
  });
}

/**
 * Run after the shared cleanup's link rewrite (which drops `.html`): a link to a site page
 * (root-relative, not an asset) points to the page's EDS document path, cleaned as the
 * imported pages' paths are (WebImporter.FileUtils.sanitizePath, e.g.
 * `/…/medical-and-surgical-equipment--/…` → `/…/medical-and-surgical-equipment/…`,
 * `Medical_Education_Landing_Page` → `medical-education-landing-page`). Query, #hash and
 * the trailing slash of an index page are kept. For this template only.
 * @param {Element} main
 */
export function edsLinkPaths(main) {
  // every link to a www.stryker.com page is root-relative, migrated or not (one not migrated
  // yet 404s until it is): with or without .html (/productexperience/Legal/Agreement, the
  // country index /index.html, a folder). Only other sites stay absolute, and so do assets
  // (/content/dam/…, files), which are not pages of this site
  main.querySelectorAll('a[href]').forEach((a) => {
    const m = a.getAttribute('href').trim().match(/^https?:\/\/(?:www\.)?stryker\.com(?=[/?#]|$)\/*(.*)$/i);
    if (!m) return;
    const [, path, suffix = ''] = `/${m[1]}`.match(/^([^?#]*)([?#].*)?$/);
    if (path.startsWith('/content/dam/') || /\.(?!html?$)[a-z0-9]{2,5}$/i.test(path)) return;
    const page = path.replace(/^\/content\/stryker(?=\/)/, '').replace(/(^|\/)index\.html?$/i, '$1').replace(/\.html?$/i, '');
    a.setAttribute('href', `${page || '/'}${suffix}`);
  });
  main.querySelectorAll('a[href^="/"]').forEach((a) => {
    const href = a.getAttribute('href');
    if (href.startsWith('//') || href.startsWith('/content/')) return;
    const [, path, suffix = ''] = href.match(/^([^?#]*)([?#].*)?$/);
    const slash = path.length > 1 && path.endsWith('/') ? '/' : '';
    const bare = path.replace(/\/$/, '');
    if (!bare) return;
    const clean = WebImporter.FileUtils.sanitizePath(bare);
    if (clean && clean !== bare) a.setAttribute('href', `${clean}${slash}${suffix}`);
  });
}

// the centred AEM grid column of the Virtual Learning Center video item
const CENTRED_COLUMN = ':is(.aem-GridColumn--default--10, .aem-GridColumn--default--11).aem-GridColumn--offset--default--1';

// review build: the centred 8 of 12 grid column (stryker.com building block, the ProCuity
// article body: col-8 offset 2) is the narrow column
const NARROW_COLUMN = '.aem-GridColumn--default--8.aem-GridColumn--offset--default--2';

function columnStyle(component) {
  if (component.closest(CENTRED_COLUMN)) return 'column-10-12';
  if (STD_DRAFT_IMPORT && component.closest(NARROW_COLUMN)) return 'col-8-centre';
  // a coloured Large Headline box in the 2/3 column of a row whose other column is empty
  // (ispies event titles, source cols2_2-3_1-3): `column-8-12`, the box 2/3 wide
  const col = component.matches('.c-largeheadline') && component.querySelector('.has-background:not(.bg-white)')
    && component.closest('[class*="col-sm-8"]');
  const row = col && col.parentElement;
  const empty = (c) => !c.textContent.trim() && !c.querySelector('img, iframe, [data-asset-path]');
  if (row && [...row.children].every((c) => c === col || empty(c))) {
    return 'column-8-12';
  }
  return '';
}

function text(el) {
  return (el.textContent || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

// the band colours of the large hero carousel's slides → the split slide's band (Carousel corp)
const SPLIT_BANDS = {
  'bg-dark-purple-gradient': 'box-purple-gradient',
  'bg-purple-gradient': 'box-purple-gradient',
  'bg-dark-blue-gradient': 'box-blue-gradient',
  'bg-blue-gradient': 'box-blue-gradient',
  'bg-dark': 'box-dark',
  'bg-black': 'box-dark',
};

/**
 * Standardised pages build: the large hero carousel (.c-hero-large-carousel) → Carousel (corp)
 * split slides, each a section (`carousel, split, <band>`) holding a Columns row: the slide's
 * title (h2, line breaks and ® kept), subtitle (its bold as bold) and link (gold: Bold + Italic),
 * and its desktop image, in the stryker.com order. Its header title is the page title.
 */
function largeHeroCarousels(main, doc) {
  main.querySelectorAll('.c-hero-large-carousel').forEach((carousel) => {
    if (carousel.closest('.slick-cloned')) return;
    const header = carousel.parentElement && carousel.parentElement.querySelector(':scope > .c-hero-large-header');
    if (header && header.querySelector('h1') && text(header.querySelector('h1'))) header.classList.add('h1-title');
    const slides = [...carousel.querySelectorAll('.slide')]
      .filter((s) => !s.closest('.slick-cloned') && !s.classList.contains('slick-cloned'));
    const parts = slides.map((slide) => {
      const box = slide.querySelector('.slide-container');
      const band = Object.keys(SPLIT_BANDS).find((c) => box && box.classList.contains(c));
      const copy = doc.createElement('div');
      const title = slide.querySelector('.slide-title');
      if (title && text(title)) {
        const h = doc.createElement('h2');
        h.innerHTML = title.innerHTML.trim();
        copy.append(h);
      }
      const sub = slide.querySelector('.slide-subtitle');
      if (sub && text(sub)) {
        const p = doc.createElement('p');
        p.innerHTML = sub.innerHTML.trim();
        p.querySelectorAll('b').forEach((b) => {
          const strong = doc.createElement('strong');
          while (b.firstChild) strong.append(b.firstChild);
          b.replaceWith(strong);
        });
        p.querySelectorAll('span').forEach((span) => span.replaceWith(...span.childNodes));
        copy.append(p);
      }
      slide.querySelectorAll('.slide-text a[href]').forEach((link) => {
        if (!text(link)) return;
        const p = doc.createElement('p');
        const strong = doc.createElement('strong');
        const em = doc.createElement('em');
        const a = doc.createElement('a');
        a.setAttribute('href', link.getAttribute('href'));
        a.textContent = text(link);
        em.append(a);
        strong.append(em);
        p.append(strong);
        copy.append(p);
      });
      const media = slide.querySelector('.slide-image-container.hidden-xs') || slide.querySelector('.slide-image-container');
      const source = media && media.querySelector('img');
      const image = doc.createElement('div');
      if (source) {
        const img = doc.createElement('img');
        img.setAttribute('src', source.getAttribute('src'));
        img.setAttribute('alt', (source.getAttribute('alt') || '').trim());
        image.append(img);
      }
      const textFirst = !media || !!(slide.querySelector('.slide-text-container')
        && slide.querySelector('.slide-text-container').compareDocumentPosition(media) & 4);
      const out = doc.createElement('div');
      out.setAttribute('data-keep', 'nodes');
      out.setAttribute('data-section-style', ['carousel', 'split', SPLIT_BANDS[band] || 'box-purple-gradient'].join(', '));
      out.append(WebImporter.Blocks.createBlock(doc, {
        name: 'Columns (columns-50-50)',
        cells: [textFirst ? [copy, image] : [image, copy]],
      }));
      return out;
    });
    if (parts.length) carousel.replaceWith(...parts);
  });
}

function sourcePath(payload) {
  try {
    return new URL(payload.params.originalURL).pathname;
  } catch {
    return '';
  }
}

/** A rich-text component (as on the source) holding the given nodes. */
function richText(doc, nodes) {
  const box = doc.createElement('div');
  box.className = 'c-rich-text-editor';
  const inner = doc.createElement('div');
  inner.append(...nodes);
  box.append(inner);
  return box;
}

/** The columns of an AEM column row (.colctrl > .row > .col-*). */
function rowColumns(colctrl) {
  const row = colctrl.querySelector(':scope > .row');
  return row ? [...row.children].filter((el) => /\bcol-(xs|sm|md)-\d+/.test(el.className)) : [];
}

/** Where a slot sits, as in long-page-detail-corp-xf-slots.js: "<row>:<column>" or "". */
function slotSignature(slot) {
  const colctrl = slot.closest('.colctrl');
  if (!colctrl) return '';
  const row = (colctrl.parentElement.className.match(/\bcols[\w-]*/) || [''])[0].replace(/-/g, '_');
  const column = rowColumns(colctrl).findIndex((col) => col.contains(slot)) + 1;
  return `${row}:${column}`;
}

/**
 * Standardised pages build: an XF holding the page's H1 (the neurovascular product heroes, e.g.
 * Broadway: the title is in the hero fragment) gives the page its title, so the page's first
 * section title stays what it is on stryker.com (not promoted to a second H1); read as
 * `data-xf-title` on the document (hasTitle).
 * @param {Element} slot The XF slot about to be replaced by its Fragment block
 */
function markXfTitle(slot) {
  if (!STD_PAGES_IMPORT) return;
  const h1 = [...slot.querySelectorAll('h1')].find((h) => text(h));
  if (h1) slot.ownerDocument.documentElement.setAttribute('data-xf-title', '');
}

function fragmentBlock(doc, path) {
  const a = doc.createElement('a');
  a.href = path;
  a.textContent = path;
  return WebImporter.Blocks.createBlock(doc, { name: 'Fragment', cells: [[a]] });
}

// in review: the product pages' fragment documents, imported with the same standardised rules
// into the review folder (the real /us/en/fragments/… documents stay as they are)
export const STD_REVIEW_FRAGMENTS = '/drafts/astha/pages/fragments/';

// review fragments imported again after a change (2026-11-26: icons beside their text, 3 per
// row; the four link lists as Columns): new documents in a "-v2" folder, so the documents
// already in review stay as they are (the pages imported now link to the new ones)
const REVIEW_FRAGMENTS_V2 = [
  '/mako_smartrobotics_o/global-statistics/master',
  '/lifepak_35/product_page/intuitive-clinically-advanced-proven/master',
  '/emergency-care/en/business_unit/footer/master',
  // 2026-11-27: the slides' media-only fragments (their image or video, as on stryker.com) next
  // to the review documents that held a whole slide
  '/isolibrium_770039638/hero/master',
  '/lifepak_35/hero/master',
  '/lifepak_35/product_page/quotes/master',
  '/lifepak_35/product_page/quotes/hospital-workflow',
  '/lifepak_35/product_page/quotes/navigation',
  '/tpx_hd/total-joint-and-trauma-hero/master',
  '/tpx_hd/foot-and-ankle-hero/master',
  '/tpx_hd/oral-and-maxillofacial/master',
  '/pangea/ambient-video-banner/master',
  '/mako_smartrobotics_o/mako-means-more-hero/master',
  '/isuite_experience/connected-or/master',
  '/or_integration/rise/hero---desktop/master',
];

/**
 * A page's XF or slide XF list as the standardised pages build gives it (std-pages.js, set on
 * the document in the import's preprocess), or null in every other build.
 * @param {Document} doc The source document
 * @param {string} name 'xfs' or 'slides'
 * @returns {Array|null}
 */
function stdPageList(doc, name) {
  const value = doc && doc.documentElement && doc.documentElement.getAttribute(`data-std-page-${name}`);
  return value ? JSON.parse(value) : null;
}

// the standardised pages build sets where fragment documents go (std-pages.js: their real place)
let fragmentPathRule = null;
/**
 * Sets the fragment document path rule of the standardised pages build.
 * @param {Function} rule XF path → fragment document path
 */
export function setFragmentPathRule(rule) {
  fragmentPathRule = rule;
}

/** The review fragment document of an XF (its /us/en/fragments/… path in the review folder). */
export function reviewFragmentPath(xf) {
  if (fragmentPathRule) return fragmentPathRule(xf);
  const path = xfToFragmentPath(xf);
  const v2 = REVIEW_FRAGMENTS_V2.some((end) => (xf || '').endsWith(end));
  const review = path && path.replace(/^\/us\/en\/fragments\//, STD_REVIEW_FRAGMENTS);
  if (!review || !v2) return review;
  return /\/master$/.test(review) ? review.replace(/\/master$/, '-v2/master') : `${review}-v2`;
}

// a Hero (corp) row that holds only media: an image or a Dynamic Media video / image link
const MEDIA_LINK = /\/is\/(image|content)\/|\.(m3u8|mp4)(\?|$)/i;
function isMediaRow(row) {
  const cell = row.cells && row.cells.length === 1 ? row.cells[0] : null;
  if (!cell || cell.querySelector('h1, h2, h3, h4, h5, h6')) return false;
  const media = cell.querySelector('img, picture') || [...cell.querySelectorAll('a[href]')]
    .some((a) => MEDIA_LINK.test(a.getAttribute('href')));
  const words = cell.textContent.replace(/https?:\/\/\S+/g, ' ').trim().split(/\s+/).filter(Boolean);
  return !!media && words.length < 25;
}

/**
 * In review (product pages, staging build): a carousel slide's content is an Experience
 * Fragment on stryker.com — its image or video (the slide's mobile XF its phone image); the
 * headline belongs to the page. Each Hero (corp) block keeps its headline and options; its
 * media rows link to the slides' fragment documents (product-detail-slide-xf.js, page order),
 * which the fragment import writes (their XFs count as product XFs there).
 * @param {Element} main The page content (after the parsers and the DM transformer)
 * @param {Document} document The source document
 * @param {string} page The source page path (/us/en/….html)
 * @returns {string} '' when done or the page has no slide XFs; why not, otherwise (report)
 */
export function slideFragments(main, document, page) {
  // (a slide that is only its fragments is placed by the slide parser already: hero-image-slide.js)
  const done = (document.documentElement.getAttribute('data-std-media-slides') || '').split('|');
  const all = stdPageList(document, 'slides') || SLIDE_XFS[page];
  const slides = all && all.filter(([desktop]) => !done.includes(desktop));
  if (!slides) return '';
  // (the slides' heroes only: a hero without media, the page hero of a .c-page-hero with no
  // image — LIFEPAK 15's title above its slides — has no slide XF)
  const heroes = [...main.querySelectorAll('table')]
    .filter((t) => /^hero corp\b/i.test((t.rows[0] && t.rows[0].textContent.trim()) || ''))
    .filter((t) => [...t.rows].slice(1).some(isMediaRow));
  // the places of slides that are XFs whose content went to the matching (an emptied carousel,
  // long-page-detail-corp-article.js): with the heroes, in page order, one per slide XF
  const places = [...main.querySelectorAll('[data-std-slide-slot]')];
  if (places.length && heroes.length + places.length === slides.length) {
    const targets = [...main.querySelectorAll('table, [data-std-slide-slot]')]
      .filter((el) => heroes.includes(el) || places.includes(el));
    const left = [];
    targets.forEach((el, i) => {
      if (!places.includes(el)) {
        left.push(slides[i]);
        return;
      }
      // the desktop XF (a phone XF has no place of its own here: noted in the QA report)
      el.replaceWith(fragmentBlock(document, reviewFragmentPath(slides[i][0])));
    });
    slides.splice(0, slides.length, ...left);
  }
  main.querySelectorAll('[data-std-slide-slot]').forEach((el) => el.remove());
  if (heroes.length !== slides.length) {
    return `${heroes.length} Hero (corp) blocks for ${slides.length} slide XFs: slides left inline`;
  }
  const link = (xf) => {
    const a = document.createElement('a');
    a.setAttribute('href', reviewFragmentPath(xf));
    a.textContent = reviewFragmentPath(xf);
    return a;
  };
  heroes.forEach((table, i) => {
    const [desktop, mobile] = slides[i];
    const media = [...table.rows].slice(1).filter(isMediaRow);
    if (media[0]) media[0].cells[0].replaceChildren(link(desktop));
    if (mobile && media[1]) media[1].cells[0].replaceChildren(link(mobile));
    // a slide whose desktop fragment is a video has no phone image row on import (MOLLI: the
    // b-roll video, a still image on phones): the phone fragment gets a row of its own after it
    if (mobile && media[0] && !media[1]) {
      const row = media[0].cloneNode(false);
      const cell = media[0].cells[0].cloneNode(false);
      cell.append(link(mobile));
      row.append(cell);
      media[0].after(row);
    }
  });
  return '';
}

/**
 * In review (product pages, staging build; run from the import's preprocess): a paragraph in a
 * column cell that is plain bold (<b>, not Futura bold) as a whole is the body font in bold on
 * stryker.com (Pangea video captions "Proximal Humerus": Humanist 712 bold 14px), where Bold on
 * the site is Futura: it keeps the body font as Text style (`[[body-font]…]` → Body).
 * @param {Document} document The source document
 */
export function markPlainBoldCells(document) {
  if (!stdProductPage(document)) return;
  const squash = (v) => (v || '').replace(/[\s\u00a0]+/g, '');
  document.querySelectorAll('.colctrl [class*="col-"] .c-rich-text-editor p').forEach((p) => {
    const bolds = [...p.querySelectorAll('b')].filter((b) => !b.parentElement.closest('b'));
    if (bolds.length !== 1 || !squash(p.textContent)) return;
    const [b] = bolds;
    if (squash(b.textContent) !== squash(p.textContent)) return;
    if (b.closest('.futura-bold') || b.querySelector('.futura-bold') || p.querySelector('a, img')) return;
    if (/\[\[/.test(b.textContent)) return;
    // (around the bold: Text style markers go outside the formatting)
    b.before(document.createTextNode('[[body-font]'));
    b.after(document.createTextNode(']'));
  });
  // …and a plain bold run inside a text (MEDPOR's "Adaptable" before its description, Adherus's
  // disclaimer "References"): the body font in bold too; a bold run in Egyptienne (MEDPOR's
  // "Adaptable. Comprehensive." in its title) stays serif, as stryker.com draws them
  const serifOf = (b) => !!b.closest('.urw-egyptienne') || [...b.querySelectorAll('.urw-egyptienne')]
    .some((el) => squash(el.textContent) === squash(b.textContent));
  document.querySelectorAll('.c-rich-text-editor b, .c-disclaimer b').forEach((b) => {
    if (b.parentElement.closest('b') || !squash(b.textContent) || /\[\[/.test(b.textContent)) return;
    if (b.closest('.futura-bold') || b.querySelector('.futura-bold, a, img')) return;
    // (already marked as a whole paragraph above)
    const prev = b.previousSibling;
    if (prev && prev.nodeType === 3 && /\[\[body-font\]$/.test(prev.textContent)) return;
    const serif = serifOf(b);
    // (a heading's own bold stays the heading's: Futura in an h2, as stryker.com)
    if (!serif && b.closest('h1, h2, h3, h4, h5, h6')) return;
    b.before(document.createTextNode(serif ? '[[serif]' : '[[body-font]'));
    b.after(document.createTextNode(']'));
  });
}

/**
 * In review (product pages, staging build; run from the import's preprocess): an Egyptienne run
 * on part of a line (ToeTac Xpress "Cannulated tap:" before its Humanist description; a list
 * item's own line above its sub-list, Pro Pelvis "Longer speed locks") keeps its font as Text
 * style (`[[serif]…]` → Serif): the copy styles only see lines that are serif as a whole.
 * @param {Document} document The source document
 */
export function markPartialSerif(document) {
  if (!stdProductPage(document)) return;
  // Egyptienne set as an inline font (Gravity plantar plate's list: `font-family:
  // URWEgyptienneW01-Light`) is the Egyptienne class
  document.querySelectorAll('.c-rich-text-editor [style*="Egyptienne" i]').forEach((el) => {
    if (/font-family\s*:[^;]*egyptienne/i.test(el.getAttribute('style') || '')) el.classList.add('urw-egyptienne');
  });
  const squash = (v) => (v || '').replace(/[\s\u00a0]+/g, '');
  // the line's own text: a list item without its sub-lists
  const ownText = (line) => [...line.childNodes]
    .filter((n) => !(n.nodeType === 1 && n.matches('ul, ol'))).map((n) => n.textContent).join('');
  document.querySelectorAll('.c-rich-text-editor .urw-egyptienne').forEach((span) => {
    if (span.parentElement.closest('.urw-egyptienne') || !squash(span.textContent)) return;
    if (/\[\[|\]/.test(span.textContent) || span.closest('b, strong, a, h1, h2, h3, h4, h5, h6')) return;
    const line = span.closest('p, li');
    if (!line || span.querySelector('p, li, ul, ol, img')) return;
    const nested = !!line.querySelector(':scope > ul, :scope > ol');
    const own = squash(ownText(line));
    // a whole line in Egyptienne is the copy style's (copyStyles: its Futura bold words don't
    // count), except a list item's own line
    const serifText = [...line.querySelectorAll('.urw-egyptienne, .futura-bold')]
      .filter((el) => !el.parentElement.closest('.urw-egyptienne, .futura-bold'))
      .map((el) => squash(el.textContent)).join('');
    if (!nested && serifText.length === squash(line.textContent).length) return;
    if (nested && squash(span.textContent) !== own && !own.includes(squash(span.textContent))) return;
    span.before(document.createTextNode('[[serif]'));
    span.after(document.createTextNode(']'));
  });
}

/**
 * In review (product pages, staging build; run from the import's preprocess, on the source
 * layout): an empty coloured text box drawn as a hairline (stryker.com ProCuity "Product
 * highlights": a .has-background.bg-gray box with no text and a 0.01% bottom padding, a grey
 * line under the heading) is a line, so it becomes a section separator: the divider on the
 * next section, as stryker.com's own separators (long-page-detail-corp-article.js).
 * @param {Document} document The source document
 */
export function markHairlineBoxes(document) {
  if (!stdProductPage(document)) return;
  const view = document.defaultView;
  document.querySelectorAll('.c-rich-text-editor > .has-background').forEach((box) => {
    if (box.textContent.trim() || box.querySelector('img, iframe, video, table, form, hr')) return;
    const r = box.getBoundingClientRect();
    const bg = view ? view.getComputedStyle(box).backgroundColor : '';
    if (r.width < 100 || r.height > 2 || !bg || /^rgba\(0, 0, 0, 0\)$|^rgb\(255, 255, 255\)$/.test(bg)) return;
    const separator = document.createElement('div');
    separator.className = 'sectionseparator';
    const rule = document.createElement('hr');
    rule.className = 'c-section-separator section-separator';
    separator.append(rule);
    (box.closest('.text') || box.closest('.c-rich-text-editor')).replaceWith(separator);
  });
}

/**
 * In review (product pages, staging build; run from the import's preprocess, on the source
 * layout): the space stryker.com shows below each band (.c-full-bleed-panel) before the next
 * text, image, box or band, in px (data-std-space-after). A band on EDS meets the next
 * section, so that space becomes a spacer section, the nearest step (long-page-detail-corp-
 * article.js; Isolibrium "Calculate potential savings" 47px below the gold band →
 * `spacer, large`).
 * @param {Document} document The source document
 */
export function markBandGaps(document) {
  if (!stdProductPage(document)) return;
  const bands = [...document.querySelectorAll('.c-full-bleed-panel')]
    .filter((b) => !b.parentElement.closest('.c-full-bleed-panel') && b.getBoundingClientRect().height > 0);
  if (!bands.length) return;
  const skip = 'header, footer, .g-header, .g-footer, script, style, noscript, .modal';
  // the tops of everything visible below a band: text, media, and the next bands themselves
  const tops = [];
  const walker = document.createTreeWalker(document.body, 4);
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (t.nodeValue.trim() && !t.parentElement.closest(skip)) {
      const range = document.createRange();
      range.selectNodeContents(t);
      const r = range.getBoundingClientRect();
      if (r.height > 0 && r.width > 0) tops.push({ top: r.top, el: t.parentElement });
    }
  }
  // …and the top of any box or bar (a background, border or shadow: the jump bar, a white
  // shadow box), where its own text starts lower
  const view = document.defaultView;
  const drawn = (el) => {
    if (!view) return false;
    const cs = view.getComputedStyle(el);
    const bg = cs.backgroundColor;
    return (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent' && bg !== 'rgb(255, 255, 255)')
      || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none' || parseFloat(cs.borderTopWidth) > 0;
  };
  // (an image not loaded yet has no size, but starts where it will be: it counts)
  document.querySelectorAll('main *, [role="main"] *, body > div *').forEach((el) => {
    if (!(el.matches('img, video, iframe, .c-full-bleed-panel') || drawn(el)) || el.closest(skip)) return;
    const r = el.getBoundingClientRect();
    const media = el.matches('img, video, iframe') && el.offsetParent !== null;
    if ((r.height > 0 && r.width > 0) || media) tops.push({ top: r.top, el });
  });
  bands.forEach((band) => {
    const { bottom } = band.getBoundingClientRect();
    const below = tops.filter((t) => t.top >= bottom - 2 && !band.contains(t.el));
    if (!below.length) return;
    const gap = Math.round(Math.min(...below.map((t) => t.top)) - bottom);
    if (gap >= 15) band.setAttribute('data-std-space-after', String(gap));
  });
}

/**
 * In review (product pages, staging build): no empty sections. Two section breaks with nothing
 * between them (a carousel's own breaks next to the page's, LIFEPAK 35) are one break; space
 * between sections is the section gap, or a `spacer` section where the source has more.
 * @param {Element} main The page content
 */
export function dropEmptySections(main) {
  const doc = main.ownerDocument;
  let prev = null;
  main.querySelectorAll('hr').forEach((hr) => {
    if (!prev) {
      prev = hr;
      return;
    }
    const range = doc.createRange();
    range.setStartAfter(prev);
    range.setEndBefore(hr);
    const between = range.cloneContents();
    const empty = !between.textContent.trim()
      && !between.querySelector('img, picture, video, iframe, table, a, [data-keep]');
    if (empty) hr.remove();
    else prev = hr;
  });
}

/**
 * The standardised pages build: a page that shows fewer XF slots than the export lists (an XF
 * it doesn't render, e.g. Sports Medicine's "sm-test" beside its contact header and contact
 * XFs) matches each slot to its XF by the XF's opening words (std-xf-text.js); a slot without
 * text takes the next XF without text, in order. Null when a slot finds no XF.
 * @param {Element[]} slots The page's XF slots, in order
 * @param {Array<string|null>} xfs The export's XFs of the page, in order
 * @returns {Array<string|null>|null} The XF of each slot
 */
function matchXfsByText(slots, xfs) {
  const norm = (t) => t.replace(/\s+/g, ' ').trim().toLowerCase();
  const left = xfs.map((xf, i) => ({ xf, i }));
  const take = (k) => left.splice(k, 1)[0].xf;
  const matched = slots.map((slot) => {
    const t = norm(slot.textContent || '');
    if (t) {
      const k = left.findIndex(({ xf }) => {
        const sig = xf && XF_TEXT[xf];
        if (!sig) return false;
        const head = sig.slice(0, 40);
        return t.startsWith(head) || t.includes(head) || sig.startsWith(t.slice(0, 40));
      });
      if (k >= 0) return take(k);
    }
    const k = left.findIndex(({ xf }) => xf && !XF_TEXT[xf]);
    return k >= 0 ? take(k) : undefined;
  });
  return matched.includes(undefined) ? null : matched;
}

/**
 * In review (product pages, staging build): every XF the page places becomes a Fragment block
 * in its place (docs/standardisation/fragment.md), matched to the export's list by order (the
 * page shows its XF components in the export's order). A slot count that doesn't match the
 * export leaves the slots to the long-page-detail handling (the standardised pages build first
 * matches fewer slots to the export's XFs by their text, matchXfsByText).
 * @returns {boolean} true when the slots were handled
 */
function productFragments(main, doc, xfs) {
  const slots = [...main.querySelectorAll('.experiencefragment')]
    .filter((slot) => !slot.parentElement.closest('.experiencefragment'));
  if (!xfs) return false;
  let order = xfs;
  if (slots.length !== xfs.length) {
    order = STD_PAGES_IMPORT && slots.length < xfs.length ? matchXfsByText(slots, xfs) : null;
    if (!order) return false;
  }
  slots.forEach((slot, i) => {
    const path = order[i] && reviewFragmentPath(order[i]);
    const empty = !text(slot) && !slot.querySelector('img, [data-asset-path], iframe');
    if (!path || empty) {
      slot.remove();
      return;
    }
    const block = fragmentBlock(doc, path);
    block.setAttribute('data-keep', 'section');
    markXfTitle(slot);
    slot.replaceWith(block);
  });
  return true;
}

/**
 * An Experience Fragment's "building blocks" (AEM responsive grid columns, .buildingblock with
 * aem-GridColumn--default--N: the corporate responsibility commitments' tiles and icons, the
 * Mako global statistics) as the column rows the pages use: each run of sibling building
 * blocks, 12 grid columns per row, becomes a `.cols > .colctrl > .row` with one
 * `col-xs-12 col-sm-N` column per block, so the Columns rows below build them as on the pages
 * (a 3-wide block: 4 per row, `stack`; a 4-wide block: 3 per row).
 * Fragment imports only (the XF's own page): building blocks in an XF left inline on a page
 * keep their earlier output (e.g. Environmental programs' renewable energy Columns).
 */
function buildingBlockRows(main, doc) {
  const width = (el) => Number((el.className.match(/\baem-GridColumn--default--(\d+)\b/) || [])[1]) || 12;
  const isBlock = (el) => el && el.nodeType === 1 && el.matches('.buildingblock');
  const parents = new Set([...main.querySelectorAll('.buildingblock')].map((b) => b.parentElement));
  parents.forEach((parent) => {
    const kids = [...parent.children];
    let i = 0;
    while (i < kids.length) {
      let j = i;
      let sum = 0;
      const run = [];
      while (j < kids.length && isBlock(kids[j]) && width(kids[j]) < 12
        && sum + width(kids[j]) <= 12) {
        sum += width(kids[j]);
        run.push(kids[j]);
        j += 1;
      }
      if (run.length > 1) {
        const cols = doc.createElement('div');
        cols.className = `cols${run.length}`;
        const colctrl = doc.createElement('div');
        colctrl.className = 'colctrl';
        const row = doc.createElement('div');
        row.className = 'row';
        run.forEach((b) => {
          const col = doc.createElement('div');
          col.className = `col-xs-12 col-sm-${width(b)}`;
          col.append(...b.childNodes);
          row.append(col);
        });
        colctrl.append(row);
        cols.append(colctrl);
        run[0].replaceWith(cols);
        run.slice(1).forEach((b) => b.remove());
      }
      i = j > i ? j : i + 1;
    }
  });
}

/**
 * The page's live XFs with no slot on the page: the page changed after the customer's export
 * (Connected OR operating system: stryker.com no longer shows the endoscopy "Connect with us"
 * band and contact aside the CSV maps to it; decided 2026-12-03: our page follows the CSV,
 * #490). The band goes before the form's title row, the contact aside after the form row, as
 * on the other pages with the pair; any other missing XF marks the page for the report.
 */
function missingXfs(main, doc, xfs, matched) {
  const missing = xfs.filter((xf) => !matched.has(xf) && fragmentPath(xf));
  if (!missing.length) return;
  const form = main.querySelector('.c-marketo-form');
  const row = form && form.closest('.colctrl');
  const wrapper = row && row.parentElement && /\bcols/.test(row.parentElement.className) ? row.parentElement : row;
  missing.forEach((xf) => {
    const isBand = /\/contact_information\/header\/master$/.test(xf);
    const isAside = /\/contact_information\/contact\/master$/.test(xf);
    if (!wrapper || (!isBand && !isAside)) {
      main.ownerDocument.body.setAttribute('data-xf-unresolved', String(xfs.length));
      return;
    }
    const block = fragmentBlock(doc, fragmentPath(xf));
    block.setAttribute('data-keep', 'section');
    if (isAside) {
      wrapper.after(block);
      return;
    }
    const title = wrapper.previousElementSibling;
    (title && text(title) ? title : wrapper).before(block);
  });
}

function experienceFragments(main, doc, xfs, slots) {
  const filled = [...main.querySelectorAll('.experiencefragment')]
    .filter((slot) => !slot.parentElement.closest('.experiencefragment'))
    .filter((slot) => {
      if (text(slot) || slot.querySelector('img, [data-asset-path], iframe')) return true;
      slot.remove();
      return false;
    });
  if (!filled.length) {
    missingXfs(main, doc, xfs, new Set());
    return;
  }
  // the export gives a page's XFs, not their order: one XF → every slot shows it; two or
  // more → each slot is matched by its position (long-page-detail-corp-xf-slots.js), XFs with
  // the same position (Mako SmartRobotics overview: global statistics, then the Training Academy
  // call-out, both outside a column row) in the export's order, which is the page's. A slot
  // that matches nothing is imported inline and the page is marked for the report.
  const seen = new Set();
  const matched = new Set();
  filled.forEach((slot) => {
    let xf = xfs.length === 1 ? xfs[0] : null;
    if (!xf && slots) {
      const signature = slotSignature(slot);
      xf = Object.keys(slots).find((key) => slots[key] === signature && !matched.has(key))
        || Object.keys(slots).find((key) => slots[key] === signature) || null;
    }
    if (xf) matched.add(xf);
    if (!xf) {
      main.ownerDocument.body.setAttribute('data-xf-unresolved', String(xfs.length));
      return;
    }
    // the same XF shown twice is imported once
    if (seen.has(xf)) {
      slot.remove();
      return;
    }
    seen.add(xf);
    const path = fragmentPath(xf);
    if (!path) return;
    const block = fragmentBlock(doc, path);
    block.setAttribute('data-keep', 'section');
    markXfTitle(slot);
    slot.replaceWith(block);
  });
  missingXfs(main, doc, xfs, matched);
}

/**
 * Standardised pages build: the product summary row under a product page's hero (stryker.com
 * #product-detail-container, two halves): the short description (.c-page-short-description:
 * its heading and text) on the left, the Contact button and the Related categories
 * (.c-tagcrumb) on the right. The row is `Columns (columns-50-50)` right after the hero: the
 * left half's content (the description, any rich text under it) in the first cell, the right
 * half's own content (if any) in the second. The product-detail template adds to that cell the
 * Contact button (page metadata `Contact`, its link) and the Related categories, which it
 * builds from the page's tags (none with `Related categories: off`, a page stryker.com shows
 * none on). The two metadata values go to the import script on the document element
 * (data-std-contact, data-std-categories). No row when the page shows none of it.
 */
function productSummary(main, doc) {
  const container = main.querySelector('#product-detail-container');
  // (a page without the row shows no Related categories on stryker.com either)
  if (!container) {
    doc.documentElement.setAttribute('data-std-categories', 'off');
    return;
  }
  const description = container.querySelector('.c-page-short-description');
  const contact = container.querySelector('.c-contact-button a[href]');
  const categories = container.querySelector('.c-tagcrumb .c-tagcrumb-item a[href]');
  if (contact) {
    // the business unit's contact page, without .html (an index page: its folder)
    const href = contact.getAttribute('href').replace(/^https?:\/\/www\.stryker\.com/, '')
      .replace(/\/index\.html$/, '/').replace(/\.html(?=$|[?#])/, '');
    doc.documentElement.setAttribute('data-std-contact', href);
  }
  if (!categories) doc.documentElement.setAttribute('data-std-categories', 'off');
  // the order stryker.com lists them in (its tag tree's, which the export doesn't give): the
  // import writes the page's category tags in it (import-corp-pages.js), the template keeps it
  const order = [...container.querySelectorAll('.c-tagcrumb .c-tagcrumb-item a[href]')]
    .map((a) => a.getAttribute('href').replace(/^https?:\/\/www\.stryker\.com/, '').replace(/\.html(?=$|[?#])/, ''));
  if (order.length) doc.documentElement.setAttribute('data-std-category-order', order.join('|'));
  const rich = (nodes) => {
    const rte = doc.createElement('div');
    rte.className = 'c-rich-text-editor';
    const inner = doc.createElement('div');
    inner.className = 'left-to-right';
    inner.append(...nodes);
    rte.append(inner);
    return rte;
  };
  // the description as the rich text it is on stryker.com (a heading, then paragraphs):
  // imported as any rich text, its plain bold, sizes and footnotes included; its heading's bold
  // is the heading's own Egyptienne on stryker.com (500), not Futura
  if (description) {
    const nodes = [...description.querySelectorAll(':scope > h3, .c-page-short-description-content > *')]
      .map((el) => el.cloneNode(true));
    nodes.filter((el) => el.matches('h3')).forEach((h) => h.querySelectorAll('b').forEach((b) => b.replaceWith(...b.childNodes)));
    description.replaceWith(rich(nodes));
  }
  // the right half's own content (a secondary link, "View product resources" on ENT pages)
  // stays in its cell; the template adds the Contact button before it, the categories after
  container.querySelectorAll('.c-contact-button, .c-tagcrumb').forEach((el) => el.remove());
  container.querySelectorAll('.c-secondary-cta').forEach((cta) => {
    const links = [...cta.querySelectorAll('a[href]')].map((a) => {
      const p = doc.createElement('p');
      const link = a.cloneNode(true);
      // an action link (a.action-link: Futura bold teal text, "Additional resources") is a bold
      // underlined link (authoring conventions), as the curated CTAs' link lists
      if (link.matches('.action-link')) {
        const u = doc.createElement('u');
        u.append(...link.childNodes);
        link.append(u);
        const strong = doc.createElement('strong');
        strong.append(link);
        p.append(strong);
      } else p.append(link);
      return p;
    });
    cta.replaceWith(rich(links));
  });
  const halves = [...container.querySelectorAll(':scope > .row > div')];
  const cells = halves.map((half) => cellNodes(half, doc));
  if (!cells.some((c) => c.length) && !contact && !categories) {
    container.remove();
    return;
  }
  const block = WebImporter.Blocks.createBlock(doc, {
    name: 'Columns (columns-50-50)',
    cells: [[0, 1].map((i) => (cells[i] && cells[i].length ? cells[i] : ''))],
  });
  block.setAttribute('data-keep', 'section');
  container.replaceWith(block);
}

/**
 * Standardised pages build: a Related categories component authored in the page (stryker.com
 * .tagcrumb in a column, 3D Systems; not the summary row's): its heading, "Related categories",
 * where it is; the product-detail template adds the page's categories under it, built from its
 * tags as the summary row's.
 */
function authoredCategories(main, doc) {
  main.querySelectorAll('.c-tagcrumb').forEach((crumb) => {
    if (crumb.closest('#product-detail-container')) return;
    // the order stryker.com lists them in (as the summary row's, productSummary, which wins)
    const order = [...crumb.querySelectorAll('.c-tagcrumb-item a[href]')]
      .map((a) => a.getAttribute('href').replace(/^https?:\/\/www\.stryker\.com/, '').replace(/\.html(?=$|[?#])/, ''));
    if (order.length && !doc.documentElement.hasAttribute('data-std-category-order')) {
      doc.documentElement.setAttribute('data-std-category-order', order.join('|'));
    }
    const h3 = doc.createElement('h3');
    h3.textContent = text(crumb.querySelector('.c-tagcrumb-title')) || 'Related categories';
    (crumb.closest('.tagcrumb') || crumb).replaceWith(richText(doc, [h3]));
  });
}

/**
 * Standardised pages build: a Related products grid (stryker.com .c-featured-content-grid:
 * author-picked pages, each shown with its title and description — Artelon, Ankle Truss System,
 * EP Sustainability) → its title as an underlined Heading 2 and its intro text, then
 * `Cards Corp (teaser, three-up)` (stryker.com's related-product teasers) with one row per picked page, the page's link alone: the block fills each card
 * from that page's query-index entry (title, description, image) at load time, so it follows the
 * linked pages as stryker.com's grid does.
 */
function relatedProducts(main, doc) {
  main.querySelectorAll('.c-featured-content-grid').forEach((grid) => {
    if (grid.parentElement.closest('.c-featured-content-grid')) return;
    const links = [...grid.querySelectorAll('.grid-item')].map((item) => item.querySelector('a[href]'))
      .filter(Boolean);
    const nodes = [];
    const title = grid.querySelector('h2');
    if (title && text(title)) {
      const h2 = doc.createElement('h2');
      const u = doc.createElement('u');
      u.textContent = text(title);
      h2.append(u);
      nodes.push(h2);
    }
    const intro = grid.querySelector('.intro');
    if (intro && text(intro)) {
      // (a Heading 3 when stryker.com writes one: Egyptienne Light, the h3 size)
      const p = doc.createElement(intro.matches('h3') || intro.querySelector('h3') ? 'h3' : 'p');
      p.textContent = text(intro);
      nodes.push(p);
    }
    const rows = links.map((a) => {
      const href = a.getAttribute('href').replace(/^https?:\/\/www\.stryker\.com/, '')
        .replace(/\/index\.html$/, '/').replace(/\.html(?=$|[?#])/, '');
      const link = doc.createElement('a');
      link.setAttribute('href', href);
      link.textContent = href;
      return [link];
    });
    const out = [];
    if (nodes.length) out.push(richText(doc, nodes));
    if (rows.length) {
      const block = WebImporter.Blocks.createBlock(doc, { name: 'Cards Corp (teaser, three-up)', cells: rows });
      block.setAttribute('data-keep', 'section');
      out.push(block);
    }
    (grid.closest('.featuredcontentgrid') || grid).replaceWith(...out);
  });
}

/**
 * Standardised pages build: a related-content grid without images (stryker.com .c-customizeable
 * whose items have no picture — HeartSine's "Additional resources": "Disclosure and safety
 * information" + "Learn more"): its title as an underlined Heading 2, then each item's title
 * (a linked Heading 3), its text and its links (action links as bold underlined links, the
 * authoring conventions). Grids with images stay the Cards Corp (teaser) parser's.
 */
function textOnlyRelated(main, doc) {
  main.querySelectorAll('.c-customizeable').forEach((grid) => {
    if (grid.querySelector('.item img')) return;
    // a grid holding only its title (Power-LOAD's "Resources and downloads" above the downloads
    // list): that title, an underlined Heading 2 as the section titles
    if (!grid.querySelector('.item')) {
      const only = grid.querySelector('h2');
      if (!only || !text(only)) return;
      const h2 = doc.createElement('h2');
      const u = doc.createElement('u');
      u.textContent = text(only);
      h2.append(u);
      (grid.closest('.customizable') || grid).replaceWith(richText(doc, [h2]));
      return;
    }
    const nodes = [];
    const clean = (href) => href.replace(/^https?:\/\/www\.stryker\.com/, '')
      .replace(/\/index\.html$/, '/').replace(/\.html(?=$|[?#])/, '');
    const title = grid.querySelector('h2');
    if (title && text(title)) {
      const h2 = doc.createElement('h2');
      const u = doc.createElement('u');
      u.textContent = text(title);
      h2.append(u);
      nodes.push(h2);
    }
    grid.querySelectorAll('.item').forEach((item) => {
      const head = item.querySelector('h3, h4');
      if (head && text(head)) {
        const h3 = doc.createElement('h3');
        const a = head.querySelector('a[href]');
        if (a) {
          const link = doc.createElement('a');
          link.setAttribute('href', clean(a.getAttribute('href')));
          link.textContent = text(head);
          h3.append(link);
        } else h3.textContent = text(head);
        nodes.push(h3);
      }
      item.querySelectorAll('p').forEach((para) => {
        if (!text(para) || para.querySelector('a.action-link')) return;
        const p = doc.createElement('p');
        p.textContent = text(para);
        nodes.push(p);
      });
      item.querySelectorAll('a.action-link[href]').forEach((a) => {
        const link = doc.createElement('a');
        link.setAttribute('href', clean(a.getAttribute('href')));
        const u = doc.createElement('u');
        u.textContent = text(a);
        link.append(u);
        const strong = doc.createElement('strong');
        strong.append(link);
        const p = doc.createElement('p');
        p.append(strong);
        nodes.push(p);
      });
    });
    if (!nodes.length) return;
    (grid.closest('.customizable') || grid).replaceWith(richText(doc, nodes));
  });
}

const anchorSlug = (s) => s.toLowerCase().replace(/[^0-9a-z]/gi, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');

/**
 * Standardised pages build: an empty Large Headline holding a section `anchor` before `el` (the
 * article builder's spacer; its anchor goes to the section that follows). Inside a column row it
 * goes before the row, which a spacer in a cell would not survive (Invision's "about").
 */
function anchorBefore(el, anchors, doc) {
  const spacer = doc.createElement('div');
  spacer.className = 'c-largeheadline';
  spacer.setAttribute('data-anchor', anchors.join(', '));
  let top = el.closest('.colctrl') || el;
  while (top.parentElement && top.parentElement.closest('.colctrl')) top = top.parentElement.closest('.colctrl');
  if (top !== el && top.parentElement.matches('.cols, .cols2, .cols3, .cols4') && top.parentElement.children.length === 1) top = top.parentElement;
  top.before(spacer);
}

function sectionTitles(main, doc) {
  // the page's in-page link targets (#about, …/claw-ii.html#resources)
  // (and #contact, which fragments link to too: InZone's hero "Contact us" button)
  const linked = new Set([...doc.querySelectorAll('a[href*="#"]')]
    .map((a) => anchorSlug(a.getAttribute('href').split('#')[1] || '')).filter(Boolean).concat('contact'));
  // standardised pages build: an accordion that is a #link target (stryker.com .c-accordion
  // id="resources", the foot-and-ankle "RESOURCES" jump links) is its section's anchor
  if (STD_PAGES_IMPORT) {
    main.querySelectorAll('.c-accordion[id]').forEach((acc) => {
      const id = anchorSlug(acc.id);
      if (linked.has(id)) anchorBefore(acc.closest('.accordion') || acc, [id], doc);
    });
  }
  main.querySelectorAll('.c-section-title, .c-title').forEach((title) => {
    const nodes = [];
    const heading = title.querySelector('h2');
    if (heading && text(heading)) {
      const h2 = doc.createElement('h2');
      const u = doc.createElement('u');
      // the underlined title keeps the standard grey line: stryker.com draws its
      // h2.border-bottom-gold titles' line grey too (rgb 178 180 174), not gold
      u.textContent = text(heading);
      h2.append(u);
      nodes.push(h2);
    }
    const container = title.querySelector('.title-container') || title;
    [...container.children].filter((el) => el !== heading && text(el)).forEach((el) => {
      nodes.push(el.cloneNode(true));
    });
    // an empty section title (a jump bar anchor, OR staff: before each band) is its 30px
    // bottom margin on the source, as an empty Large Headline: one for the article builder
    // (a `spacer` section)
    if (!nodes.length) {
      const spacer = doc.createElement('div');
      spacer.className = 'c-largeheadline';
      // review build: its title (data-title) is the jump bar target, the section's `anchor`
      // (blocks/sticky-nav reads .section[data-anchor]); the id the jump bar links to
      // (standardised pages build: or its id alone, Vocera's "connect", "marketo-form")
      const label = STD_DRAFT_IMPORT && ((title.getAttribute('data-title') || '').trim()
        || (STD_PAGES_IMPORT ? (title.id || '').trim() : ''));
      // standardised pages build: the title's id too, where stryker.com's #links point when it
      // differs from the title (Oculan's "Contact us" is id="contact": "Contact us" buttons
      // link to #contact)
      const id = STD_PAGES_IMPORT && label ? anchorSlug(title.id || '') : '';
      const anchors = label ? [...new Set([anchorSlug(label), id].filter(Boolean))] : [];
      if (anchors.length) spacer.setAttribute('data-anchor', anchors.join(', '));
      // standardised pages build: a jump bar target inside a column row (Invision's "about",
      // "specification") would be lost in the row's cell: it goes before the row, a section
      // anchor of its own
      if (STD_PAGES_IMPORT && anchors.length && title.closest('.colctrl')) {
        anchorBefore(title, anchors, doc);
        title.remove();
        return;
      }
      title.replaceWith(spacer);
      return;
    }
    // standardised pages build: a titled section title that is a #link target (Triathlon TS
    // "Request more info" is id="contact") is its section's anchor too
    const named = STD_PAGES_IMPORT
      && [(title.getAttribute('data-title') || '').trim(), (title.id || '').trim()].map(anchorSlug).filter(Boolean);
    if (named && named.some((n) => linked.has(n))) anchorBefore(title, [...new Set(named)], doc);
    title.replaceWith(richText(doc, nodes));
  });
}

/**
 * The title of a Resources & downloads component ("Brochures", "Clinical articles" on the
 * endoscopy medical-education pages: Futura bold with a grey rule below) as an underlined
 * Heading 2 before the downloads (authoring conventions; as the section titles).
 */
function downloadTitles(main, doc) {
  main.querySelectorAll('.c-resourcesanddownload').forEach((downloads) => {
    const title = downloads.querySelector('.title-container :is(h2, h3, h4)');
    if (!title || !text(title)) return;
    const h2 = doc.createElement('h2');
    const u = doc.createElement('u');
    u.textContent = text(title);
    h2.append(u);
    (downloads.closest('.resourcesanddownload') || downloads).before(richText(doc, [h2]));
    title.remove();
  });
}

function videoCaptions(main, doc) {
  main.querySelectorAll('.c-standalone-video').forEach((video) => {
    const caption = video.querySelector('.desc-content');
    if (!caption) return;
    if (text(caption)) {
      const copy = caption.cloneNode(true);
      (video.closest('.standalonevideo') || video).after(richText(doc, [...copy.childNodes]));
    }
    caption.remove();
  });
}

/**
 * The source local navigation (.localpagenavigation nav) → `Local Nav Corp` block: row 1 the
 * parent page link, row 2 the links shown in the bar, row 3 (when the source has them) the
 * links under its "⋮" more menu (.hidden-links: stryker.com fixes that split per page);
 * `border` when the source draws the 1px rule under the bar (nav-border-bottom); in the review
 * build `top-line` when it draws the grey rule above the navigation. The current
 * page's name is not authored (local-nav-corp.js takes the page title). Removed from the
 * page; null when the page has none.
 */
function localNav(main, doc) {
  const nav = main.querySelector('.localpagenavigation nav');
  if (!nav) return null;
  const parent = nav.querySelector('a.parent-node');
  const links = [...nav.querySelectorAll('ul.links > li > a[href]')];
  const more = [...nav.querySelectorAll('ul.hidden-links > li > a[href]')];
  const border = nav.classList.contains('nav-border-bottom');
  // review build: `top-line`, the grey rule stryker.com draws above it (.margin-hr
  // .rule-separator). A navigation that is the page's first item (.localpagenavigation
  // .first-item, Connected OR) draws none, though the rule's element is there
  const widget = nav.closest('[data-widget="local-page-nav"]') || nav.parentElement;
  const firstItem = stdProductPage(doc) && nav.closest('.localpagenavigation').classList.contains('first-item');
  const topLine = STD_DRAFT_IMPORT && !firstItem
    && !!(widget && widget.querySelector('.margin-hr.rule-separator'));
  nav.closest('.localpagenavigation').remove();
  if (!parent && !links.length && !more.length) return null;
  const link = (source) => {
    const a = doc.createElement('a');
    a.href = source.getAttribute('href');
    a.textContent = text(source);
    return a;
  };
  const list = (sources) => {
    const ul = doc.createElement('ul');
    sources.forEach((source) => {
      const li = doc.createElement('li');
      li.append(link(source));
      ul.append(li);
    });
    return ul;
  };
  const rows = [[parent ? link(parent) : ''], [list(links)]];
  if (more.length) rows.push([list(more)]);
  const options = [border ? 'border' : '', topLine ? 'top-line' : ''].filter(Boolean);
  return WebImporter.Blocks.createBlock(doc, {
    name: options.length ? `Local Nav Corp (${options.join(', ')})` : 'Local Nav Corp',
    cells: rows,
  });
}

/** A source Marketo form (form[data-marketo-form-id]) → `Marketo Form` block, or null. */
function marketoBlock(container, doc) {
  const form = container.querySelector('form[data-marketo-form-id]');
  if (!form) return null;
  const cells = [
    ['Base URL', form.getAttribute('data-marketo-base-url') || ''],
    ['Munchkin ID', form.getAttribute('data-marketo-munchkin-id') || ''],
    ['Form ID', form.getAttribute('data-marketo-form-id') || ''],
  ];
  return WebImporter.Blocks.createBlock(doc, { name: 'Marketo Form', cells });
}

const CELL_COMPONENTS = [
  '.c-rich-text-editor', '.c-standalone-image', '.c-standalone-video', '.c-largeheadline',
  '.c-curatedcta', '.buttonset', 'table',
].join(', ');

// the gradient boxes a column's Large Headline can sit in → its `[[box-<gradient>]…]` tag
const CELL_BOXES = {
  'golden-gradient': 'box-gold-gradient',
  'gray-gradient': 'box-gray-gradient',
  'dark-purple-gradient': 'box-dark-purple-gradient',
  'dark-teal-gradient': 'box-dark-teal-gradient',
  'dark-blue-gradient': 'box-dark-blue-gradient',
  'dark-orange-gradient': 'box-dark-orange-gradient',
};

// the solid colours a column's rich-text title bar can have → its `[[box-<colour>]…]` tag
const SOLID_BOXES = {
  orange: 'box-orange', blue: 'box-blue', teal: 'box-teal', purple: 'box-purple',
};

/**
 * Marks the rich-text title bars of a row the Columns variants cannot draw (a different
 * colour per column, giving-back "Advancing healthcare" orange, "Supporting education" blue…):
 * a coloured rich text box with more content after it in its column gets `data-box-tag`.
 */
function markTitleBars(columns, colctrl) {
  columns.forEach((col) => {
    const parts = [...col.querySelectorAll(CELL_COMPONENTS)]
      .filter((c) => c.closest('.colctrl') === colctrl && !c.parentElement.closest(CELL_COMPONENTS));
    parts.forEach((c, i) => {
      if (!c.matches('.c-rich-text-editor') || i === parts.length - 1) return;
      const box = c.querySelector(':scope > .has-background');
      const name = box && (/\bbg-([a-z]+)\b/.exec(box.className) || [])[1];
      if (SOLID_BOXES[name]) c.setAttribute('data-box-tag', SOLID_BOXES[name]);
    });
  });
}

/** The box tag of a Large Headline set in a gradient box inside a column, or ''. */
function headlineBoxTag(component) {
  if (!component.closest('[class*="col-sm-"], [class*="col-md-"]')) return '';
  const box = component.querySelector('.has-background[class*="-gradient"]') || (component.matches('.has-background') ? component : null);
  const name = box && (/\bbg-([a-z-]+-gradient)\b/.exec(box.className) || [])[1];
  return CELL_BOXES[name] || '';
}

/** The link around a standalone image (a[href] > img), or null. */
function linkedImage(component) {
  const img = component.querySelector('img');
  const link = img && img.closest('a[href]');
  return link && component.contains(link) ? link : null;
}

/**
 * A row of four columns that stryker.com sets one per row on phones (col-xs-12, e.g. the nse
 * grids, surgical videos): `Columns (stack)` (corp 4-cell rows are two per row on phones).
 */
function stackRow(columns) {
  return columns.length === 4 && columns.every((col) => !/\bcol-xs-([1-9]|1[01])\b/.test(col.className));
}

/**
 * A `stack` row whose columns alternate media and text (TEACH talks chapters: video, text,
 * video, text): `Columns (stack, media-text)`, each cell its own height and no gap between a
 * video and its text (columns-corp). Empty columns (a last row of two) don't break it.
 */
function mediaTextRow(columns) {
  const media = 'img, iframe, video, [data-asset-path]';
  const isMedia = (col) => !text(col) && !!col.querySelector(media);
  const isText = (col) => !!text(col) && !col.querySelector(media);
  const isEmpty = (col) => !text(col) && !col.querySelector(media);
  // at least one media column followed by its text (not a lone image in a row of empty
  // columns: the nse grids' last row)
  const pair = columns.some((col, i) => i % 2 === 0 && isMedia(col)
    && !!columns[i + 1] && isText(columns[i + 1]));
  return pair && columns.every((col, i) => isEmpty(col) || (i % 2 ? isText(col) : isMedia(col)));
}

// a source box colour (.has-background.bg-…, a .dimensional-box without a colour: `boxed`)
// → its Columns box colour (the standard choices: docs/standardisation/columns.md)
const BOX_COLOURS = {
  'light-gray': 'gray',
  blue: 'blue',
  gold: 'gold',
  purple: 'purple',
  teal: 'teal',
  'dark-gray': 'dark',
  'dark-blue-gradient': 'dark-blue-gradient',
  'dark-purple-gradient': 'dark-purple-gradient',
};
// in review (staging build): every stryker.com box colour, exact — the nearest is never taken
// (bg-gray is mid grey #b2b4ae, bg-lighter-gray pale grey, bg-orange dark gold, and the grey,
// dark teal and dark orange gradients are their own colours)
const BOX_COLOURS_STD = {
  ...BOX_COLOURS,
  gray: 'mid-gray',
  'lighter-gray': 'pale-gray',
  orange: 'dark-gold',
  black: 'black',
  'golden-gradient': 'gold-gradient',
  'gray-gradient': 'gray-gradient',
  'dark-teal-gradient': 'teal-gradient',
  'dark-orange-gradient': 'orange-gradient',
};
const boxColours = () => (STD_DRAFT_IMPORT ? BOX_COLOURS_STD : BOX_COLOURS);
// the Columns box variants (columns-corp) other builds write (boxVariant)
const BOX_VARIANTS = new Set(['gray-last', 'gray-2', 'gray-all', 'boxed-all', 'blue-all', 'gold-lead',
  'dark-lead', 'purple-last', 'gold-first', 'boxed-last', 'gray-lead']);
// review build: a box in one cell that is neither the first nor the last (`gray-2`) and a box on
// the first line of the text (`-lead`) keep their own Columns variants; the others are the
// standard box options (reviewBoxVariant)
const REVIEW_BOX_VARIANTS = new Set(['gray-2', 'gold-lead', 'dark-lead', 'gray-lead']);

// the box's inner spacing (the source's padding %, per side) → the nearest step; 5% is the
// default and 15% and more is the large step
const SPACE_STEPS = [[0, 'space-none'], [3, 'space-s'], [5, ''], [10, 'space-l']];
function spaceStep(boxes) {
  const values = boxes.flatMap((b) => ['top', 'right', 'bottom', 'left']
    .map((side) => (b.getAttribute('style') || '').match(new RegExp(`padding-${side}\\s*:\\s*([\\d.]+)%`)))
    .filter(Boolean).map((m) => Number(m[1])));
  if (!values.length) return '';
  const sorted = [...values].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  // product pages: `None` only for a box without padding (as Panel, components.js panelOptions)
  const steps = stdProductPage(boxes[0].ownerDocument) && median > 0
    ? SPACE_STEPS.filter(([v]) => v > 0) : SPACE_STEPS;
  return steps.reduce((best, step) => (Math.abs(step[0] - median) < Math.abs(best[0] - median)
    ? step : best))[1];
}

// a source image border colour (img.bor-*) → the Columns image border (the agreed colours:
// blue goes to teal, white to none; other colours keep no border)
const IMAGE_BORDERS = {
  gray: 'image-border', teal: 'image-border-teal', black: 'image-border-black', blue: 'image-border-teal',
};
/**
 * Product pages (review build): whether every filled column's image shows narrower than its
 * column (under 85% of the column's text width, as laid out on the loaded source page), e.g.
 * stryker.com Connected OR "Safe / Efficient / Scalable": 300px images centred in 440px
 * columns. Such a row takes `image-centre` (images at their own size, centred). Images not
 * laid out (in a closed tab) leave it off.
 */
function smallImages(columns) {
  const images = columns.map((col) => col.querySelector('.c-standalone-image img')).filter(Boolean);
  if (!images.length || images.length !== columns.length) return false;
  return images.every((img, i) => {
    const { width } = img.getBoundingClientRect();
    const room = columns[i].getBoundingClientRect().width - 30;
    return width > 0 && room > 0 && width < room * 0.85;
  });
}

/**
 * Product pages (review build): whether a two-column image + text row shows its text in the
 * middle of the image's height on the loaded source page (stryker.com authors set a top
 * padding on the text for it, e.g. Mako SmartRobotics "Mako Total Knee": a 194px text block
 * 73px below the top of a 330px image). Such a row takes `valign-middle`; text that starts at
 * the top of the image (within 12% of its height) stays top-aligned. Columns not laid out (a
 * closed tab, phone width) leave it off.
 */
function valignMiddle(columns) {
  if (columns.length !== 2) return false;
  const imageOf = (col) => [...col.querySelectorAll('.c-standalone-image img, img')]
    .find((img) => img.getBoundingClientRect().height > 0);
  const images = columns.map(imageOf);
  const at = images.findIndex(Boolean);
  if (at < 0 || images.filter(Boolean).length !== 1) return false;
  const textCol = columns[1 - at];
  if (textCol.querySelector('img') || !text(textCol)) return false;
  // the laid-out boxes of its text (paragraphs, or lines joined by breaks)
  const lines = [];
  const walker = textCol.ownerDocument.createTreeWalker(textCol, 4 /* NodeFilter.SHOW_TEXT */);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeValue.trim() && !/^:(start-[a-z0-9-]+|end):$|^\[\[|^\]$/.test(node.nodeValue.trim())) {
      const range = textCol.ownerDocument.createRange();
      range.selectNodeContents(node);
      const rect = range.getBoundingClientRect();
      if (rect.height > 0) lines.push({ getBoundingClientRect: () => rect });
    }
  }
  if (!lines.length) return false;
  const ib = images[at].getBoundingClientRect();
  const cb = columns[at].getBoundingClientRect();
  const tb = textCol.getBoundingClientRect();
  const sameRow = cb.top < tb.bottom && tb.top < cb.bottom && Math.abs(cb.left - tb.left) > 50;
  if (!sameRow || ib.height < 80) return false;
  const top = Math.min(...lines.map((el) => el.getBoundingClientRect().top));
  const bottom = Math.max(...lines.map((el) => el.getBoundingClientRect().bottom));
  const height = bottom - top;
  const offset = (top + bottom) / 2 - (ib.top + ib.bottom) / 2;
  return height < ib.height * 0.8 && top - ib.top > ib.height * 0.12
    && Math.abs(offset) < ib.height * 0.15;
}

/**
 * In review (staging build), product pages and their XFs: marks the two-column rows whose text
 * sits vertically centred to the image (data-std-valign; Columns option valign-middle). Run
 * from the import's preprocess, on the source layout before the importer's own cleanup drops
 * the blank paragraphs that some rows use to push their text down (Pangea "Variable angle
 * locking technology").
 */
export function markCentredRows(document) {
  if (!STD_DRAFT_IMPORT) return;
  document.querySelectorAll('.colctrl').forEach((colctrl) => {
    const filled = rowColumns(colctrl).filter((col) => text(col) || col.querySelector('img'));
    if (valignMiddle(filled)) colctrl.setAttribute('data-std-valign', 'middle');
  });
}

function imageBorder(columns) {
  const colours = columns.flatMap((col) => [...col.querySelectorAll('.c-standalone-image img[class*="bor-"]')]
    .map((img) => (img.className.match(/\bbor-([a-z]+)/) || [])[1]));
  const counts = {};
  colours.forEach((c) => { counts[c] = (counts[c] || 0) + 1; });
  const main = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  return IMAGE_BORDERS[main] || '';
}

/**
 * How a column's text sits in a coloured box (its own row's boxes, not a nested row's):
 * { colour, kind } with kind `whole` (all its text is in the box; an image above it stays
 * out) or `lead` (its first text is the box, more text follows), else null.
 */
function cellBox(col) {
  const row = col.closest('.colctrl');
  const boxes = [...col.querySelectorAll('.has-background:not(.bg-white), .dimensional-box')]
    .filter((b) => b.closest('.colctrl') === row && text(b))
    .filter((b) => !b.parentElement.closest('.has-background:not(.bg-white), .dimensional-box'));
  if (!boxes.length) return null;
  const colourOf = (b) => {
    const bg = (b.className.match(/\bbg-([a-z-]+)/) || [])[1];
    if (b.classList.contains('dimensional-box') && (!bg || bg === 'white')) return 'boxed';
    return boxColours()[bg] || '';
  };
  const colours = [...new Set(boxes.map(colourOf))];
  if (colours.length !== 1 || !colours[0]) return { colour: '', kind: '' };
  const squash = (value) => value.replace(/[\s\u00a0]+/g, '');
  const boxed = squash(boxes.map((b) => b.textContent).join(''));
  if (boxed === squash(col.textContent)) return { colour: colours[0], kind: 'whole', boxes };
  const first = [...col.querySelectorAll(CELL_COMPONENTS)]
    .filter((c) => !c.parentElement.closest(CELL_COMPONENTS) && text(c))[0];
  if (boxes.length === 1 && first && first.contains(boxes[0])) return { colour: colours[0], kind: 'lead', boxes };
  return { colour: '', kind: '' };
}

/**
 * The Columns box options of a row: one colour, all its text cells boxed (`box-all`), the first
 * or the last cell boxed (`box-first`, last by default), the white dimensional box with its
 * shadow, and the box spacing step; a box on every text cell's first line keeps its `-lead`
 * variant, a single middle cell `gray-2`; else '' (options separated by ", ").
 */
function reviewBoxVariant(columns) {
  const boxes = columns.map(cellBox);
  const used = boxes.filter(Boolean);
  if (!used.length) return '';
  const colours = [...new Set(used.map((b) => b.colour))];
  const kinds = [...new Set(used.map((b) => b.kind))];
  if (colours.length !== 1 || !colours[0] || kinds.length !== 1) return '';
  const textCols = columns.filter((col) => text(col));
  const colour = colours[0] === 'boxed' ? ['box-white', 'shadow'] : [`box-${colours[0]}`];
  const space = spaceStep(used.flatMap((b) => b.boxes || []));
  const standard = (cell) => [...colour, cell, space].filter(Boolean).join(', ');
  if (kinds[0] === 'lead' && used.length === textCols.length) {
    // product pages: one cell whose first text holds several lines in the box, more text below
    // it (Complex Instability: the quote, name and place boxed, the consultant note under the
    // box): the cell's box, ending at a line (`box-end`; reviewCellNodes puts the line after
    // the boxed text)
    const multi = used.length === 1 && used[0].boxes.length === 1
      && used[0].boxes[0].querySelectorAll('p, h1, h2, h3, h4, h5, h6, li').length > 1;
    if (multi && stdProductPage(columns[0].ownerDocument)) {
      const at = boxes.findIndex(Boolean);
      used[0].boxes[0].closest(CELL_COMPONENTS).setAttribute('data-box-end', '');
      return [...colour, at === 0 && columns.length > 1 ? 'box-first' : '', space, 'box-end']
        .filter(Boolean).join(', ');
    }
    // product pages: a white shadow box around each cell's first line (Mako "MICS 3") is
    // `white-lead`
    if (colours[0] === 'boxed' && stdProductPage(columns[0].ownerDocument)) return 'white-lead';
    const lead = `${colours[0]}-lead`;
    return REVIEW_BOX_VARIANTS.has(lead) ? lead : '';
  }
  // the last column alone opening with a box that a video or image follows (jr45 season 1
  // faculty rows: "Watch …" in grey above the episode video): the last cell (columns.js ends
  // the box at the media)
  const last = columns[columns.length - 1];
  if (kinds[0] === 'lead' && used.length === 1 && boxes[columns.length - 1]
    && last.querySelector('.c-standalone-video, .c-standalone-image, [data-asset-path]')) {
    return standard('');
  }
  if (kinds[0] === 'whole') {
    if (used.length > 1 && used.length === textCols.length) return standard('box-all');
    if (used.length === 1) {
      const i = boxes.findIndex(Boolean);
      if (i === columns.length - 1) return standard('');
      if (i === 0) return standard('box-first');
      const middle = `${colours[0]}-${i + 1}`;
      return REVIEW_BOX_VARIANTS.has(middle) ? middle : '';
    }
  }
  return '';
}

/**
 * The Columns box variant of a row (other builds): `<colour>-all`, `-first`, `-last`, `-lead`,
 * `-2`; the review build: its standard box options (reviewBoxVariant).
 */
function boxVariant(columns) {
  if (STD_DRAFT_IMPORT) return reviewBoxVariant(columns);
  const boxes = columns.map(cellBox);
  const used = boxes.filter(Boolean);
  if (!used.length) return '';
  const colours = [...new Set(used.map((b) => b.colour))];
  const kinds = [...new Set(used.map((b) => b.kind))];
  if (colours.length !== 1 || !colours[0] || kinds.length !== 1) return '';
  const textCols = columns.filter((col) => text(col));
  let name = '';
  if (kinds[0] === 'lead' && used.length === textCols.length) name = `${colours[0]}-lead`;
  // the last column alone opening with a box that a video or image follows (jr45 season 1
  // faculty rows: "Watch …" in grey above the episode video): `-last` (columns.js ends the
  // box at the media)
  const last = columns[columns.length - 1];
  if (kinds[0] === 'lead' && used.length === 1 && boxes[columns.length - 1]
    && last.querySelector('.c-standalone-video, .c-standalone-image, [data-asset-path]')) {
    name = `${colours[0]}-last`;
  }
  if (kinds[0] === 'whole') {
    // (one boxed card in a row padded with empty columns, CLOUT's 9th evidence card: `-all`)
    const padded = used.length === 1 && textCols.length === 1 && columns.length > 1
      && columns.some((col) => !text(col) && !col.querySelector('img, [data-asset-path], iframe'));
    if ((used.length > 1 || padded) && used.length === textCols.length) name = `${colours[0]}-all`;
    else if (used.length === 1) {
      const i = boxes.findIndex(Boolean);
      if (i === columns.length - 1) name = `${colours[0]}-last`;
      else if (i === 0) name = `${colours[0]}-first`;
      else name = `${colours[0]}-${i + 1}`;
    }
  }
  return BOX_VARIANTS.has(name) ? name : '';
}

/**
 * The content of one column of a source column row, cleaned as in the article builder.
 * The Large Headline marked `data-page-title` (the page's first, on a page without a
 * title) is the page H1.
 */
function reviewCellNodes(col, doc) {
  const out = [];
  // (a section separator between the cell's texts is a line in the cell: the ProCuity
  // article's figures, a line between each)
  [...col.querySelectorAll(`${CELL_COMPONENTS}, .sectionseparator`)]
    .filter((c) => !c.parentElement.closest(CELL_COMPONENTS))
    .forEach((c) => {
      if (c.matches('.sectionseparator')) {
        if (!c.classList.contains('aem-GridColumn--default--hide')) out.push(doc.createElement('hr'));
      } else if (c.matches('.c-rich-text-editor')) {
        out.push(...richTextNodes(c, doc).nodes);
        // the end of a cell box that holds only part of the cell (`box-end`, reviewBoxVariant)
        if (c.hasAttribute('data-box-end')) out.push(doc.createElement('hr'));
      } else if (c.matches('.c-standalone-image')) {
        const nodes = imageNodes(c, doc);
        // a linked image (the endoscopy resources specialty tiles): the link alone on the
        // line after it makes the image clickable (`Columns (media-pair)`, columns.js), its
        // text the image's alt text; before the image's caption heading (OR staff tiles)
        const link = linkedImage(c);
        if (link && nodes.length) {
          const a = doc.createElement('a');
          a.setAttribute('href', newTabHref(link, absoluteAsset(link.getAttribute('href'))));
          a.textContent = link.querySelector('img').getAttribute('alt') || text(link) || a.getAttribute('href');
          const p = doc.createElement('p');
          p.append(a);
          nodes.splice(1, 0, p);
        }
        out.push(...nodes);
      } else if (c.matches('.c-standalone-video')) {
        const a = videoLink(c, doc);
        if (a) {
          const p = doc.createElement('p');
          p.append(a);
          out.push(p);
        }
      } else if (c.matches('.c-largeheadline')) {
        const lines = headlineNodes(c, doc);
        if (c.hasAttribute('data-page-title') && lines.length) {
          out.push(titleHeading(lines, doc));
        } else out.push(...lines);
      } else if (c.matches('.c-curatedcta, .buttonset')) out.push(...buttonNodes(c, doc));
      else if (c.matches('table') && /^fragment$/i.test(text(c.querySelector('th')))) {
        // an XF in a column (Power-PRO 2 Smart Equipment Management): a block can't sit in a
        // cell, so its link alone on its line, which loads the fragment there (scripts.js)
        const link = c.querySelector('td a');
        if (link) {
          const p = doc.createElement('p');
          p.append(link);
          out.push(p);
        }
      } else out.push(c);
    });
  // only a line between texts stays (one at the start or end of a cell, or two in a row,
  // draws nothing on stryker.com that the cell's own spacing doesn't)
  const isLine = (n) => n && n.nodeType === 1 && n.tagName === 'HR';
  while (isLine(out[0])) out.shift();
  while (isLine(out[out.length - 1])) out.pop();
  return out.filter((n, k) => !(isLine(n) && isLine(out[k - 1])));
}

function cellNodes(col, doc) {
  if (STD_DRAFT_IMPORT) return reviewCellNodes(col, doc);
  const out = [];
  [...col.querySelectorAll(CELL_COMPONENTS)]
    .filter((c) => !c.parentElement.closest(CELL_COMPONENTS))
    .forEach((c) => {
      if (c.matches('.c-rich-text-editor')) {
        const { nodes } = richTextNodes(c, doc);
        // a title bar in a solid colour over the rest of the column (giving-back tiles): its
        // paragraph gets the `[[box-<colour>]…]` tag, outermost, once the row's size tags are
        // in (columnRows; template CSS draws the bar)
        const tag = c.getAttribute('data-box-tag');
        if (tag && nodes.length === 1 && nodes[0].tagName === 'P') nodes[0].boxTag = tag;
        out.push(...nodes);
      } else if (c.matches('.c-standalone-image')) {
        const nodes = imageNodes(c, doc);
        // a linked image (the endoscopy resources specialty tiles): the link alone on the
        // line after it makes the image clickable (`Columns (media-pair)`, columns.js), its
        // text the image's alt text; before the image's caption heading (OR staff tiles)
        const link = linkedImage(c);
        if (link && nodes.length) {
          const a = doc.createElement('a');
          a.setAttribute('href', newTabHref(link, absoluteAsset(link.getAttribute('href'))));
          a.textContent = link.querySelector('img').getAttribute('alt') || text(link) || a.getAttribute('href');
          const p = doc.createElement('p');
          p.append(a);
          // an image that opens a video (YouTube, new tab: SKILL Assist MAX) stays that image
          // with its link, as on the source (not a player; columns.js keeps a YouTube link
          // under a `media-pair` image as the image's link)
          nodes.splice(1, 0, p);
        }
        out.push(...nodes);
      } else if (c.matches('.c-standalone-video')) {
        const a = videoLink(c, doc);
        if (a) {
          const p = doc.createElement('p');
          p.append(a);
          out.push(p);
        }
      } else if (c.matches('.c-largeheadline')) {
        const lines = headlineNodes(c, doc);
        const box = headlineBoxTag(c);
        if (c.hasAttribute('data-page-title') && lines.length) {
          out.push(titleHeading(lines, doc));
        } else if (box && lines.length) {
          // a Large Headline in a gradient box in a column (build-your-asc phases): its lines
          // in one paragraph, in the `[[box-<gradient>]…]` tag (template CSS draws the box)
          const p = doc.createElement('p');
          lines.forEach((line, i) => {
            if (i) p.append(doc.createElement('br'));
            p.append(...line.childNodes);
          });
          p.prepend(doc.createTextNode(`[[${box}]`));
          p.append(doc.createTextNode(']'));
          out.push(p);
        } else out.push(...lines);
      } else if (c.matches('.c-curatedcta, .buttonset')) out.push(...buttonNodes(c, doc));
      else out.push(c);
    });
  return out;
}

/**
 * A source column whose content is all centred (images in a .text-center box, paragraphs
 * with text-align: center; e.g. the rep-portal icon + link cells): the row gets `center`.
 */
function reviewCentredColumn(col) {
  const centred = (el) => !!el.closest('.text-center, [style*="text-align: center"], [style*="text-align:center"]');
  const images = [...col.querySelectorAll('.c-standalone-image img')];
  // the text too: rich text, Large Headline lines and an image's title (OR staff tiles,
  // instruments contact information: centred images over left-aligned text, not centred)
  const paragraphs = [...col.querySelectorAll('.c-rich-text-editor :is(p, h1, h2, h3, h4, h5, h6, li), .c-standalone-image .title-content :is(h2, h3, h4, h5), .c-largeheadline .line')]
    .filter((el) => text(el));
  const items = [...images, ...paragraphs];
  return items.length > 0 && items.every(centred);
}

function centredColumn(col) {
  if (STD_DRAFT_IMPORT) return reviewCentredColumn(col);
  const CENTRED = '.text-center, [style*="text-align: center"], [style*="text-align:center"]';
  // a Large Headline line is centred by the box inside it (build-your-asc phase boxes)
  const centred = (el) => !!el.closest(CENTRED) || (el.matches('.line') && !!el.querySelector(CENTRED)
    && [...el.querySelectorAll(':scope > *')].every((c) => c.matches(CENTRED)));
  const images = [...col.querySelectorAll('.c-standalone-image img')];
  // the text too: rich text, Large Headline lines and an image's title (OR staff tiles,
  // instruments contact information: centred images over left-aligned text, not centred)
  const paragraphs = [...col.querySelectorAll('.c-rich-text-editor :is(p, h1, h2, h3, h4, h5, h6, li), .c-standalone-image .title-content :is(h2, h3, h4, h5), .c-largeheadline .line')]
    .filter((el) => text(el));
  const items = [...images, ...paragraphs];
  return items.length > 0 && items.every(centred);
}

/**
 * A source column whose last text is rich text with a 5% bottom padding (build-your-asc
 * phases: the gold "… months prior to first cases" lines): with every column of the row so,
 * the row gets `cell-padding`.
 */
function paddedColumn(col, colctrl) {
  const parts = [...col.querySelectorAll(CELL_COMPONENTS)]
    .filter((c) => c.closest('.colctrl') === colctrl && text(c));
  const last = parts[parts.length - 1];
  const box = last && last.matches('.c-rich-text-editor') && last.querySelector(':scope > div');
  return !!box && /padding-bottom:\s*5%/.test(box.getAttribute('style') || '');
}

/**
 * Drops a `[[<tag>]…]` around all the text of a paragraph (only other tags before it): the row
 * sizes the paragraph already (build-your-asc gold "36-48+ months prior to first cases": a
 * `text-1-25` tag in a `p-1-25` section, 21.9px instead of 17.5px).
 */
function dropWholeTag(n, tag) {
  const texts = [];
  // (a list item: its own text, not its nested list's)
  const walk = (node) => node.childNodes.forEach((c) => {
    if (c.nodeType === 3) texts.push(c);
    else if (c.nodeType === 1 && !(n.matches('li') && c.matches('ul, ol'))) walk(c);
  });
  walk(n);
  const open = `[[${tag}]`;
  const onlyTags = (value) => !value.replace(/\[\[[a-z0-9,-]+\]/g, '').trim();
  // the opening tag in the leading text (other tags' openings only before it; the tags can
  // be separate text nodes: "[[color-gold]", "[[text-1-25]")
  let first = null;
  let at = -1;
  texts.every((t) => {
    at = t.nodeValue.indexOf(open);
    if (at >= 0) {
      first = onlyTags(t.nodeValue.slice(0, at)) ? t : null;
      return false;
    }
    return onlyTags(t.nodeValue);
  });
  const last = [...texts].reverse().find((t) => t.nodeValue.trim());
  // (the tag can open and close in one text: "[[text-1-25]Inclusion:]")
  if (!first || !last.nodeValue.trimEnd().endsWith(']')) return;
  if (first === last && first.nodeValue.trimEnd().length <= at + open.length) return;
  first.nodeValue = first.nodeValue.slice(0, at) + first.nodeValue.slice(at + open.length);
  const end = last.nodeValue.lastIndexOf(']');
  last.nodeValue = last.nodeValue.slice(0, end) + last.nodeValue.slice(end + 1);
}

/**
 * A source column whose text is all right-aligned (rep-portal "HOME ▸" beside "BLUEPRINT 3D
 * PLANNING"): with the last column of a row so, the row gets `right-last`.
 */
function rightColumn(col) {
  const RIGHT = '[style*="text-align: right"], [style*="text-align:right"], .text-right';
  const blocks = [...col.querySelectorAll('.c-rich-text-editor :is(p, h1, h2, h3, h4, h5, h6, li)')]
    .filter((el) => text(el));
  return blocks.length > 0 && blocks.every((el) => !!el.closest(RIGHT));
}

/**
 * A row whose columns open with an image with a stryker.com border class (img.bor-dark_gray_40T,
 * bor-gray: environmental programs' location maps, the icons under them without): the row
 * gets `image-border` (the first image of each cell framed).
 */
function borderedImages(columns, colctrl) {
  const firsts = columns.map((col) => [...col.querySelectorAll('.c-standalone-image')]
    .find((c) => c.closest('.colctrl') === colctrl && c.querySelector('img'))).filter(Boolean);
  return firsts.length > 0 && firsts.every((c) => c.hasAttribute('data-image-border'));
}

/** The size tag of a copy style: 'p-1-25' → 'text-1-25', '' when it sets no size. */
function sizeTag(copyStyle) {
  const size = (copyStyle || '').split(',').map((s) => s.trim()).find((s) => /^p-\d/.test(s));
  return size ? `text-${size.slice(2)}` : '';
}

/**
 * Wraps the text of a paragraph or list in a bracket tag (`[[tag]…]`): each paragraph, or
 * each list item, nested ones too; a list item's paragraphs, or its text before a nested
 * list, so a tag never holds a block (Mako refreshers: "case reviews" over a nested list).
 */
function tagCopy(n, tag, doc) {
  const wrap = (first, last) => {
    if (first.nodeType === 3 && first.textContent.trimStart().startsWith(`[[${tag}]`)) return;
    first.before(doc.createTextNode(`[[${tag}]`));
    last.after(doc.createTextNode(']'));
  };
  if (!n.matches('ul, ol')) {
    if (n.firstChild) wrap(n.firstChild, n.lastChild);
    return;
  }
  n.querySelectorAll('li').forEach((li) => {
    const paragraphs = li.querySelectorAll(':scope > p');
    if (paragraphs.length) {
      paragraphs.forEach((p) => { if (p.firstChild) wrap(p.firstChild, p.lastChild); });
      return;
    }
    const inline = [];
    for (let c = li.firstChild; c && !(c.nodeType === 1 && c.matches('ul, ol')); c = c.nextSibling) inline.push(c);
    if (inline.some((c) => c.textContent.trim())) wrap(inline[0], inline[inline.length - 1]);
  });
}

/**
 * The copy style of a column row: the style of most of its text (by length) becomes the
 * section style (e.g. `p-1-25` for 17.5px lists); text in another size gets its size tag
 * (e.g. `[[text-2]Program objectives]`, 28px), as the cells share the section. When some
 * of the text is in the default size (14px), the section sets no size and each sized text
 * gets its tag instead (nse grids: 21px item names over 14px sizes; neurosurgical events:
 * a 21px card title over a 14px date), as there is no tag for the default size.
 */
function reviewRowCopyStyle(cells, doc) {
  const copy = cells.flat().filter((n) => n.nodeType === 1 && n.copyStyle !== undefined
    && n.copyStyle !== null && !/^H\d$/.test(n.tagName));
  const serif = (style) => (style || '').split(',').map((x) => x.trim()).includes('serif');
  // staging build (draft pages): each paragraph carries its own size and font as Text style
  // markers, so the row looks the same on any page (no section style, no template rule);
  // other copy styles stay the section's
  if (STD_DRAFT_IMPORT) {
    copy.filter((n) => sizeTag(n.copyStyle) || serif(n.copyStyle))
      .forEach((n) => tagCopy(n, [sizeTag(n.copyStyle), serif(n.copyStyle) ? 'serif' : '']
        .filter(Boolean).join(','), doc));
    const product = stdProductPage(doc);
    // a heading in its source size span keeps that size (headingSpanSizes); product pages: a
    // heading that is not bold throughout is Egyptienne on stryker.com (serifHeadings), its bold
    // words Futura (Sage CHG cloths "Surgery prep cloths: The clinically proven solution…")
    cells.flat().filter((n) => n.nodeType === 1 && /^H[1-3]$/.test(n.tagName)
      && (n.stdHeadingSize || (product && n.serifHeading)))
      .forEach((n) => tagCopy(n, [n.stdHeadingSize || '', product && n.serifHeading ? 'serif' : '']
        .filter(Boolean).join(','), doc));
    // product pages: a small-print line in a row (0.8em, LIFEPAK 35's document code below its
    // form) is that line's small size (Text style), not a disclaimer section around the row
    if (product) {
      copy.filter((n) => (n.copyStyle || '').split(',').map((x) => x.trim()).includes('disclaimer'))
        .forEach((n) => tagCopy(n, 'text-0-8', doc));
    }
    const rest = new Set(copy.flatMap((n) => (n.copyStyle || '').split(',').map((x) => x.trim()))
      .filter((x) => x && x !== 'serif' && !/^p-\d/.test(x) && !(product && x === 'disclaimer')));
    return [...rest].join(', ');
  }
  const weight = {};
  copy.forEach((n) => { weight[n.copyStyle] = (weight[n.copyStyle] || 0) + text(n).length; });
  let dominant = Object.keys(weight).sort((a, b) => weight[b] - weight[a])[0] || '';
  if (sizeTag(dominant) && copy.some((n) => !sizeTag(n.copyStyle))) {
    dominant = dominant.split(',').map((s) => s.trim()).filter((s) => !/^p-\d/.test(s)).join(', ');
  }
  // a serif cell in a row that is not serif keeps the font in its tag (jr45 season 3 March:
  // the Egyptienne 24.5px intro in the grey box beside the faculty)
  copy.filter((n) => sizeTag(n.copyStyle) && sizeTag(n.copyStyle) !== sizeTag(dominant))
    .forEach((n) => tagCopy(n, [sizeTag(n.copyStyle), serif(n.copyStyle) && !serif(dominant) ? 'serif' : '']
      .filter(Boolean).join(','), doc));
  // serif copy at the source's 14px: `serif, p-1` (in Columns `serif` alone is 21px;
  // footed attachments, jr45 faculty)
  const parts = dominant.split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.includes('serif') && !parts.some((s) => sizeTag(s))) return ['p-1', ...parts].join(', ');
  return dominant;
}

function rowCopyStyle(cells, doc) {
  if (STD_DRAFT_IMPORT) return reviewRowCopyStyle(cells, doc);
  const copy = cells.flat().filter((n) => n.nodeType === 1 && n.copyStyle !== undefined
    && n.copyStyle !== null && !/^H\d$/.test(n.tagName));
  const serif = (style) => (style || '').split(',').map((x) => x.trim()).includes('serif');
  // staging build (draft pages): each paragraph carries its own size and font as Text style
  // markers, so the row looks the same on any page (no section style, no template rule);
  // other copy styles stay the section's
  if (STD_DRAFT_IMPORT) {
    copy.filter((n) => sizeTag(n.copyStyle) || serif(n.copyStyle))
      .forEach((n) => tagCopy(n, [sizeTag(n.copyStyle), serif(n.copyStyle) ? 'serif' : '']
        .filter(Boolean).join(','), doc));
    const product = stdProductPage(doc);
    // a heading in its source size span keeps that size (headingSpanSizes); product pages: a
    // heading that is not bold throughout is Egyptienne on stryker.com (serifHeadings), its bold
    // words Futura (Sage CHG cloths "Surgery prep cloths: The clinically proven solution…")
    cells.flat().filter((n) => n.nodeType === 1 && /^H[1-3]$/.test(n.tagName)
      && (n.stdHeadingSize || (product && n.serifHeading)))
      .forEach((n) => tagCopy(n, [n.stdHeadingSize || '', product && n.serifHeading ? 'serif' : '']
        .filter(Boolean).join(','), doc));
    // product pages: a small-print line in a row (0.8em, LIFEPAK 35's document code below its
    // form) is that line's small size (Text style), not a disclaimer section around the row
    if (product) {
      copy.filter((n) => (n.copyStyle || '').split(',').map((x) => x.trim()).includes('disclaimer'))
        .forEach((n) => tagCopy(n, 'text-0-8', doc));
    }
    const rest = new Set(copy.flatMap((n) => (n.copyStyle || '').split(',').map((x) => x.trim()))
      .filter((x) => x && x !== 'serif' && !/^p-\d/.test(x) && !(product && x === 'disclaimer')));
    return [...rest].join(', ');
  }
  const weight = {};
  copy.forEach((n) => { weight[n.copyStyle] = (weight[n.copyStyle] || 0) + text(n).length; });
  let dominant = Object.keys(weight).sort((a, b) => weight[b] - weight[a])[0] || '';
  // …and when some is 1.25x (the `text-1-25` tag is relative to the text around it: in a
  // larger section copy it grows, ASC operating room "Advanced imaging modalities" 30.5px
  // instead of 17.5px), each size gets its own tag
  const relative = (style) => sizeTag(style) === 'text-1-25';
  const ownTags = (n) => !sizeTag(n.copyStyle) || (relative(n.copyStyle) && !relative(dominant));
  if (sizeTag(dominant) && copy.some(ownTags)) {
    dominant = dominant.split(',').map((s) => s.trim()).filter((s) => !/^p-\d/.test(s)).join(', ');
  }
  // a paragraph all in 1.25x is sized by the row (the section style or its own tag below): no
  // 1.25x tag of its own as well (the tag is relative, the two would multiply)
  copy.filter((n) => relative(n.copyStyle)).forEach((n) => {
    dropWholeTag(n, 'text-1-25');
  });
  // a serif cell in a row that is not serif keeps the font in its tag (jr45 season 3 March:
  // the Egyptienne 24.5px intro in the grey box beside the faculty)
  copy.filter((n) => sizeTag(n.copyStyle) && sizeTag(n.copyStyle) !== sizeTag(dominant))
    .forEach((n) => tagCopy(n, [sizeTag(n.copyStyle), serif(n.copyStyle) && !serif(dominant) ? 'serif' : '']
      .filter(Boolean).join(','), doc));
  // serif copy at the source's 14px: `serif, p-1` (in Columns `serif` alone is 21px;
  // footed attachments, jr45 faculty)
  const parts = dominant.split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.includes('serif') && !parts.some((s) => sizeTag(s))) return ['p-1', ...parts].join(', ');
  return dominant;
}

// source column widths (col-sm-*) → the Columns variant
const COLUMN_VARIANTS = {
  '8,4': 'columns-67-33',
  '4,8': 'columns-33-67',
  '6,6': 'columns-50-50',
  '4,4,4': 'columns-3-cols',
  '3,3,3,3': 'columns-4-cols',
};

function columnWidth(col) {
  const m = col.className.match(/\bcol-sm-(\d+)/) || col.className.match(/\bcol-md-(\d+)/);
  return m ? Number(m[1]) : 12;
}

// the desktop widths (col-md-*): three and four equal columns are col-sm-6 on tablets
function desktopWidth(col) {
  const m = col.className.match(/\bcol-md-(\d+)/) || col.className.match(/\bcol-sm-(\d+)/);
  return m ? Number(m[1]) : 12;
}

/**
 * A source row whose content stays as it is (one column with content in a row of one or two
 * columns: not a Columns block) adds its 20px (30px from 840px) below its content, also
 * when nested in another row (webinars, the general-surgery downloads): its last content (a
 * component, or an inner row) is marked `data-row-end` (one per row level); the article
 * builder adds a `spacer` section after it (template CSS sets the row spacing). A row that
 * becomes Columns has its spacing already (template CSS).
 */
function markRowEnds(main) {
  const COMPONENT = '[class^="c-"], [class*=" c-"]';
  const hasContent = (el) => text(el) || el.querySelector('img, iframe, [data-asset-path]');
  main.querySelectorAll('.colctrl').forEach((colctrl) => {
    const row = colctrl.querySelector(':scope > .row');
    const all = row ? [...row.children] : [];
    const cols = all.filter(hasContent);
    if (cols.length !== 1 || all.length > 2) return;
    // the last unit with content: an inner row (its .cols wrapper) or a top-level component;
    // an empty coloured panel counts (OR staff: the gold bar under the title ends the row)
    const units = [...cols[0].querySelectorAll(`.colctrl, ${COMPONENT}`)].filter((el) => {
      const outer = el.parentElement.closest(`.colctrl, ${COMPONENT}`);
      return (!outer || outer === colctrl) && (text(el) || el.querySelector('img, iframe, [data-asset-path]')
        || el.matches('.c-full-bleed-panel[class*="bg-"]'));
    });
    const last = units[units.length - 1];
    if (!last) return;
    const unit = last.matches('.colctrl') && last.parentElement && /\bcols/.test(last.parentElement.className)
      ? last.parentElement : last;
    unit.setAttribute('data-row-end', String(Number(unit.getAttribute('data-row-end') || 0) + 1));
  });
  // an empty row (no content, no rule: e.g. between the nse product rows) still adds its
  // row spacing on the source: a row end after the content before it
  const mark = (el) => el.setAttribute('data-row-end', String(Number(el.getAttribute('data-row-end') || 0) + 1));
  main.querySelectorAll('.colctrl').forEach((colctrl) => {
    if (hasContent(colctrl) || colctrl.querySelector('.c-section-separator, .sectionseparator, hr')) return;
    const wrapper = colctrl.parentElement && /\bcols/.test(colctrl.parentElement.className) ? colctrl.parentElement : colctrl;
    let prev = wrapper.previousElementSibling;
    while (prev && !hasContent(prev)) prev = prev.previousElementSibling;
    if (!prev) return;
    if (/\bcols/.test(prev.className) && prev.querySelector(':scope > .colctrl')) {
      mark(prev);
      return;
    }
    const parts = [...prev.querySelectorAll(COMPONENT)]
      .filter((el) => !el.parentElement.closest(COMPONENT) && hasContent(el));
    const last = parts[parts.length - 1] || (prev.matches(COMPONENT) ? prev : null);
    if (last) mark(last);
  });
}

/*
 * In review (staging build only, STD_DRAFT_IMPORT; docs/standardisation/cards-corp.md): a row of
 * tiles is Cards (corp), one card per cell (its image or video, then its text), as the business
 * decided: 3 or more cells holding the same unit (an image and text, text only, or an image only),
 * or 2 cells with the same unit in a box. The row's choices carry over: cards per row, the box
 * colour (with its shadow and spacing), image borders, centred text; a title before the image is
 * `title-above`, images without text `no-text`. The media-pair link under an image is the card's
 * link (the image links to it), so it is dropped when the text links to the same page.
 */
const TILE_MEDIA = 'img, picture, video, iframe, a[href*="/is/content/"], a[href*="/is/image/"], '
  + 'a[href*="youtube.com/"], a[href*="youtu.be/"]';
const TILE_VIDEO = 'a[href*="/is/content/"], a[href*="youtube.com/"], a[href*="youtu.be/"]';
const nodeText = (n) => (n.textContent || '').trim();
const holdsMedia = (n) => n.nodeType === 1
  && (n.matches(TILE_MEDIA) || !!n.querySelector(TILE_MEDIA));
const isTileMedia = (n) => holdsMedia(n)
  && [...n.querySelectorAll('a')].every((a) => a.matches(TILE_MEDIA))
  && !n.querySelector('h1, h2, h3, h4, h5, h6, ul, ol')
  && (n.matches(TILE_MEDIA) || n.children.length === 1);
const tileParts = (nodes) => nodes.filter((n) => nodeText(n) || holdsMedia(n));
const unitOf = (nodes) => {
  const kinds = tileParts(nodes).map((n) => (isTileMedia(n) ? 'm' : 't'));
  return kinds.filter((k, i) => k !== kinds[i - 1]).join('');
};
const hrefOf = (n) => {
  const a = n.nodeType === 1 && (n.matches('a[href]') ? n : n.querySelector('a[href]'));
  return a ? a.getAttribute('href').split('#')[0] : '';
};
const TILE_KEEP = new RegExp('^(box-(?!all$|first$|last$)[a-z-]+|shadow|space-[a-z]+'
  + '|image-border(-[a-z]+)?|text-center|image-centre)$');
const TILE_NOT = /-lead$|^box-first$|^left-border-bottom$/;

// a card colour as authors read it in its colour cell (cards-corp.js reads it back)
const CARD_COLOUR_LABELS = {
  gray: 'Light grey',
  dark: 'Dark grey',
  'dark-blue-gradient': 'Blue gradient',
  'dark-purple-gradient': 'Purple gradient',
  'mid-gray': 'Mid grey',
  'pale-gray': 'Pale grey',
  'gray-gradient': 'Grey gradient',
  'teal-gradient': 'Dark teal gradient',
  'orange-gradient': 'Dark orange gradient',
};
const cardColourLabel = (c) => CARD_COLOUR_LABELS[c] || c.replace(/-/g, ' ').replace(/^./, (x) => x.toUpperCase());

/** drops the line-box tags a card's own colour replaces (`[[box-<colour>]` … `]` per line) */
function dropLineBoxes(nodes, colour) {
  nodes.filter((n) => n.nodeType === 1).forEach((n) => {
    [...(n.matches('p, h1, h2, h3, h4, h5, h6, li') ? [n] : []), ...n.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li')]
      .forEach((line) => {
        if (line.firstChild?.nodeType === 3 && line.firstChild.nodeValue === `[[box-${colour}]`
          && line.lastChild?.nodeType === 3 && line.lastChild.nodeValue === ']') {
          line.firstChild.remove();
          line.lastChild.remove();
        }
      });
  });
}

function tileCards(cells, variant, doc, colours = []) {
  // a cell holding a table (data or block) is not a tile: tables stay tables
  if (cells.some((c) => c.some((n) => n.nodeType === 1 && (n.matches('table') || n.querySelector('table'))))) return null;
  const filled = cells.filter((c) => tileParts(c).length);
  const units = filled.map(unitOf);
  const names = variant.split(', ').filter(Boolean);
  // (two cells: tiles only when both are boxed, `box-all`; a box in one cell is a Columns row
  // with that cell's box, e.g. the ProCuity article's text beside its dark figure box)
  const boxed = names.some((v) => v.startsWith('box-') && v !== 'box-first')
    && (cells.length !== 2 || names.includes('box-all'));
  const same = units.length > 0 && units.every((u) => u === units[0]);
  if (!same || (filled.length < 3 && !(filled.length === 2 && boxed))) return null;
  if (!/^t?m?t?$/.test(units[0]) || names.some((v) => TILE_NOT.test(v))) return null;
  // product pages: four text columns (stryker.com LIFEPAK 35 "Explore / Learn / Support /
  // More" link lists, col-sm-3: 4 per row, 2 on phones) stay Columns, whose four cells give
  // that layout (Cards text has no four per row)
  if (stdProductPage(doc) && units[0] === 't' && cells.length === 4) return null;
  // a colour per card (a different box colour in each cell): each card row opens with its
  // colour cell (cards-corp.js), when every card has one
  const filledColours = cells.map((c, i) => (tileParts(c).length ? colours[i] || '' : null))
    .filter((c) => c !== null);
  const perCard = filledColours.length === filled.length && filledColours.every(Boolean)
    && new Set(filledColours).size > 1;
  const rows = filled.map((nodes, i) => {
    if (perCard) dropLineBoxes(nodes, filledColours[i]);
    const parts = tileParts(nodes);
    const at = parts.findIndex(isTileMedia);
    if (at < 0) return [parts];
    const media = parts[at];
    const next = parts[at + 1];
    let rest = parts.filter((n) => n !== media);
    const others = rest.filter((n) => n !== next).map(hrefOf).filter(Boolean);
    if (next && next.nodeType === 1 && hrefOf(next) && !next.querySelector('strong, u')
      && others.includes(hrefOf(next))) {
      rest = rest.filter((n) => n !== next);
    }
    return [[media], rest];
  });
  const textCards = rows.every((r) => r.length === 1);
  const video = units[0].includes('m') && filled.every((c) => c.some((n) => n.nodeType === 1
    && (n.matches(TILE_VIDEO) || !!n.querySelector(TILE_VIDEO))));
  const perRow = { 2: 'two-up', 3: 'three-up' }[cells.length] || '';
  // linked images whose only text is their link (media-pair): images only
  const imageOnly = units[0] === 'm' || (names.includes('media-pair') && rows.every((r) => r.length === 2
    && r[1].length === 1 && hrefOf(r[1][0]) && nodeText(r[1][0]) === nodeText(r[1][0].querySelector('a') || r[1][0])));
  const options = [textCards ? 'text' : '', video ? 'video' : '', perRow,
    ...names.filter((v) => TILE_KEEP.test(v)),
    units[0].startsWith('tm') ? 'title-above' : '', imageOnly ? 'no-text' : ''].filter(Boolean);
  const cardRows = perCard
    ? rows.map((r, i) => [cardColourLabel(filledColours[i]), ...r]) : rows;
  // the Card box names of the gradients (Columns calls them dark-…)
  const named = options.map((o) => o.replace(/^box-dark-(blue|purple)-gradient$/, 'box-$1-gradient'));
  return WebImporter.Blocks.createBlock(doc, {
    name: named.length ? `Cards Corp (${named.join(', ')})` : 'Cards Corp',
    cells: cardRows,
  });
}

/**
 * Source column rows (.colctrl) with two or more columns that have content, innermost
 * first:
 *   - a row with a Marketo form: the `Marketo Form` block in a section of its own, a
 *     Fragment block in another column (the contact aside) in the same section
 *   - any other row: a `Columns` block (variant from the column widths), its own section
 */
/**
 * In review (staging build only, docs/standardisation/page-comparison.md): the rows of an XF's
 * AEM responsive grid (e.g. the Isolibrium feature rows: a 4-column image beside an 8-column
 * text) become a column row (.colctrl > .row > .col-md-N), so columnRows makes them one Columns
 * block in their source widths. Grid items fill a row up to the grid's 12 columns (offset +
 * span); a row with two or more filled items is converted; a full-width item stays as it is.
 * Outer grids first: an item's own grid (e.g. LIFEPAK 35's icon beside its text, in a row of
 * three) stays inside its cell (no blocks inside blocks).
 * @param {Element} main The page content
 * @param {Document} doc The document
 */
function xfGridRows(main, doc, selector = '.experiencefragment .aem-Grid') {
  const num = (el, re) => Number(((el.className || '').match(re) || [])[1]) || 0;
  const filled = (el) => !!text(el) || !!el.querySelector('img, [data-asset-path], iframe');
  [...main.querySelectorAll(selector)].forEach((grid) => {
    if (grid.closest('header, footer, .modal, .colctrl')) return;
    const n = num(grid, /\baem-Grid--(\d+)\b/) || 12;
    const rows = [];
    let row = null;
    // an item hidden on desktop (aem-GridColumn--default--hide: Sage CHG cloths' separators
    // between the Efficacy columns) takes no room in the row
    [...grid.children].filter((el) => el.classList.contains('aem-GridColumn')
      && !el.classList.contains('aem-GridColumn--default--hide')).forEach((item) => {
      const span = num(item, /\baem-GridColumn--default--(\d+)\b/) || n;
      // (an offset in a grid narrower than the page's 12 columns doesn't show on stryker.com:
      // the Project C.U.R.E. article's text, offset 2 in its 8-column grid, starts at its left)
      const offset = n < 12 ? 0 : num(item, /\baem-GridColumn--offset--default--(\d+)\b/);
      // an item the grid starts on a new line (aem-GridColumn--default--newline: Sage CHG
      // cloths' "Formulation" label above its diagram and text) starts a row of its own
      const newline = /\baem-GridColumn--default--newline\b/.test(item.className);
      if (row && !newline && row.used + offset + span <= n) {
        row.items.push([span, item]);
        row.used += offset + span;
      } else {
        row = { used: offset + span, lead: offset, items: [[span, item]] };
        rows.push(row);
      }
    });
    rows.forEach((r) => {
      // a row centred by its first item's offset (the Project C.U.R.E. article: a 5 + 3 column
      // row from offset 2 of 12): its columns share the row's 8 columns, not the page's 12, and
      // 8 of 12 centred is the narrow column (columnStyle)
      const spanSum = r.items.reduce((sum, [span]) => sum + span, 0);
      const centred = r.lead > 0 && r.lead * 2 + spanSum === n;
      const base = centred ? spanSum : n;
      // product pages: a coloured text box alone in part of a row (Sage CHG cloths' gold
      // "Formulation" label, 4 of 12 columns) keeps its width: an empty column fills the row
      // (columnRows: Columns with that cell's box)
      // (…and an image alone in at most half of the row, e.g. the linked "Keep reading" image of
      // A winning spirit, 3 of 12 columns: at that width, not across the page)
      const only = r.items[0][1];
      const lone = stdProductPage(doc) && r.items.length === 1 && r.items[0][0] < n
        && (!!only.querySelector('.c-rich-text-editor .has-background[class*="bg-"]')
          || (r.items[0][0] * 2 <= n && only.matches('.standaloneimage') && !text(only)));
      if (lone) {
        const rest = doc.createElement('div');
        rest.className = `aem-GridColumn aem-GridColumn--default--${n - r.items[0][0]}`;
        r.items[0][1].after(rest);
        r.items.push([n - r.items[0][0], rest]);
      }
      const cells = lone ? r.items : r.items.filter(([, item]) => filled(item));
      if (cells.length < 2 || cells.some(([, item]) => item.querySelector('.colctrl'))) return;
      // a row of linked images without text (the contact aside's social icons) is a row of
      // icons, not columns: it stays default content (product pages: an icon row)
      if (stdProductPage(doc) && cells.every(([, item]) => !text(item) && item.querySelector('a[href] img'))) return;
      const colctrl = doc.createElement('div');
      colctrl.className = 'colctrl';
      if (centred && n === 12 && spanSum === 8) colctrl.classList.add('aem-GridColumn--default--8', 'aem-GridColumn--offset--default--2');
      const inner = doc.createElement('div');
      inner.className = 'row';
      colctrl.append(inner);
      cells[0][1].before(colctrl);
      cells.forEach(([span, item]) => {
        const col = doc.createElement('div');
        // in twelfths of the row, as a column row has them: an 8-column grid's 4 + 4 (the
        // centred building block of the ProCuity article) is two halves (6 + 6)
        const twelfths = Math.round((span * 12) / base);
        col.className = `col-sm-${twelfths} col-md-${twelfths}`;
        // product pages: the item's phone width too (stryker.com LIFEPAK 35 footer link lists:
        // aem-GridColumn--phone--6, two per row on phones), as a source column row has it
        const phone = num(item, /\baem-GridColumn--phone--(\d+)\b/);
        if (stdProductPage(doc) && phone) col.className += ` col-xs-${phone}`;
        col.append(item);
        inner.append(col);
      });
    });
  });
}

/**
 * Review build (as before the merge with main): the source column rows as Columns with the
 * standard options, tile cards, line boxes (docs/standardisation/columns.md).
 */
function reviewColumnRows(main, doc) {
  [...main.querySelectorAll('.colctrl')].reverse().forEach((colctrl) => {
    const all = rowColumns(colctrl);
    const filled = all
      .filter((col) => text(col) || col.querySelector('img, [data-asset-path], iframe, form, table'));
    // a row of three or more columns whose content leaves some empty (e.g. the 4th endoscopy
    // video under a row of three, the webinars text in a one-third column): the whole row,
    // the empty columns as empty cells, so the content keeps its source column width (a
    // two-column row with one empty column stays the content alone, e.g. a thank-you page)
    // (product pages: one filled column in the middle of three is the content alone, at the page's
    // content width like every section: the ProCuity article's figures)
    const middle = stdProductPage(doc) && all.length === 3 && filled.length === 1
      && filled[0] === all[1];
    const columns = !middle && filled.length && filled.length < all.length && all.length >= 3
      ? all : filled;
    // …centred, as the column sits in the middle of the page on stryker.com
    if (middle) {
      filled[0].querySelectorAll('.c-rich-text-editor p, .c-largeheadline .line').forEach((el) => {
        el.setAttribute('style', `${el.getAttribute('style') || ''}; text-align: center;`.replace(/^; /, ''));
      });
    }
    const wrapper = colctrl.parentElement && /\bcols/.test(colctrl.parentElement.className)
      ? colctrl.parentElement : colctrl;
    // product pages: a coloured Large Headline box in one half of a row whose other half is
    // empty (SafeAir "SafeAir compact smoke evacuator": a gold band over the left half) is
    // Columns two equal with that cell's box, the other cell empty (as the source row). A white
    // box (bg-white, no shadow) on the white page is no box, as everywhere else: its text is
    // plain text at the content edge, in line with the text under it (Mako "Mako 4")
    // (also a text box alone in a third or two thirds of the row: Sage CHG cloths' gold
    // "Formulation" label over a third, Columns narrow + wide with the first cell's box)
    const widths = all.map(columnWidth).join(',');
    const halves = { '6,6': 'columns-50-50', '4,8': 'columns-33-67', '8,4': 'columns-67-33' }[widths];
    if (stdProductPage(doc) && all.length === 2 && filled.length === 1
      && (widths === '6,6' || (halves && filled[0].querySelector('.c-rich-text-editor .has-background[class*="bg-"]')))) {
      const box = filled[0].querySelector('.c-largeheadline .has-background[class*="bg-"]')
        || (widths !== '6,6' && filled[0].querySelector('.c-rich-text-editor .has-background[class*="bg-"]'));
      const colour = box && { 'bg-gold': 'box-gold', 'bg-light-gray': 'box-gray' }[
        [...box.classList].find((c) => /^bg-/.test(c))];
      if (colour) {
        const nodes = cellNodes(filled[0], doc);
        rowCopyStyle([nodes], doc);
        const cells = all.map((col) => (col === filled[0] ? nodes : ''));
        const first = all[0] === filled[0];
        const block = WebImporter.Blocks.createBlock(doc, {
          name: `Columns (${halves}, ${colour}${first ? ', box-first' : ''})`,
          cells: [cells],
        });
        block.setAttribute('data-keep', 'section');
        wrapper.replaceWith(block);
        return;
      }
    }
    // product pages: an image alone in the first quarter or third of a row, the rest empty (the
    // linked "Keep reading" image of A winning spirit, 3 of 12 columns; xfGridRows): Columns
    // narrow + wide with the image in the first cell, the other empty, so it keeps about its
    // width (a linked image: media-pair, its link on the line after it)
    if (stdProductPage(doc) && all.length === 2 && filled[0] === all[0] && filled.length === 1
      && columnWidth(all[0]) <= 4 && !text(filled[0]) && filled[0].querySelector('.c-standalone-image img')) {
      const nodes = cellNodes(filled[0], doc);
      const linked = [...filled[0].querySelectorAll('.c-standalone-image')].some(linkedImage);
      // its border as on stryker.com (img.bor-black: the Image border option, as other rows)
      const border = imageBorder(all);
      const block = WebImporter.Blocks.createBlock(doc, {
        name: `Columns (columns-33-67${linked ? ', media-pair' : ''}${border ? `, ${border}` : ''})`,
        cells: [[nodes, '']],
      });
      block.setAttribute('data-keep', 'section');
      wrapper.replaceWith(block);
      return;
    }
    if (columns.length < 2) return;
    const form = marketoBlock(colctrl, doc);
    if (form) {
      form.setAttribute('data-keep', 'section');
      const asides = [...colctrl.querySelectorAll('table')].filter((t) => t.getAttribute('data-keep'));
      asides.forEach((t) => t.setAttribute('data-keep', 'join'));
      // the content of the other columns (e.g. the spine contact page's "Check out our social
      // media" and its buttons) joins the form's section too, so none of it is lost
      const box = (nodes) => {
        const div = doc.createElement('div');
        div.setAttribute('data-keep', 'join');
        div.append(...nodes);
        return div;
      };
      // in review (staging build only, docs/standardisation/section-layout.md): the form and
      // the content beside it stay side by side in their source order, a `flex` section in the
      // first column's width (2/3 → `flex-67-33`, 1/3 → `flex-33-67`, halves → `flex`)
      const at = columns.findIndex((col) => col.querySelector('.c-marketo-form'));
      if (STD_DRAFT_IMPORT && at >= 0) {
        const ratio = { 8: 'flex-67-33', 4: 'flex-33-67' }[columnWidth(columns[0])];
        const side = [];
        // product pages: the form's column keeps its other content (stryker.com LIFEPAK 35: the
        // "Have feedback…" line above the form, the document code below it), in order; the
        // section layout stacks it with the form in the wide column
        const formColumn = (col) => {
          let top = col.querySelector('.c-marketo-form');
          while (top.parentElement && top.parentElement !== col && !top.parentElement.matches('.row')) {
            top = top.parentElement;
          }
          const items = top.parentElement ? [...top.parentElement.children] : [top];
          return items.flatMap((item) => {
            if (item === top) return [form];
            const holder = doc.createElement('div');
            holder.append(item.cloneNode(true));
            const nodes = cellNodes(holder, doc);
            if (!nodes.length) return [];
            side.push(nodes);
            return [box(nodes)];
          });
        };
        const parts = columns.map((col, i) => {
          if (i === at) return stdProductPage(doc) ? formColumn(col) : [form];
          // (a column holding a block, a fragment for one, keeps its text too: the
          // Interventional Spine "Be in the know" text above its social icons fragment)
          if (col.querySelector('table[data-keep]')) {
            if (!STD_PAGES_IMPORT) return asides.filter((t) => col.contains(t));
            const nodes = cellNodes(col, doc);
            nodes.filter((n) => n.matches && !n.matches('table')).forEach((n) => side.push([n]));
            return nodes.map((n) => (n.matches && n.matches('table') ? n : box([n])));
          }
          const nodes = cellNodes(col, doc);
          if (nodes.length) side.push(nodes);
          return nodes.length ? [box(nodes)] : [];
        }).flat();
        // the text beside the form keeps its size and font (Text style markers), as a row's
        const copy = rowCopyStyle(side, doc);
        form.setAttribute('data-keep', 'join');
        parts[0].setAttribute('data-keep', 'section');
        parts[0].setAttribute('data-section-style', ['flex', ratio, copy].filter(Boolean).join(', '));
        wrapper.replaceWith(...parts);
        return;
      }
      const others = columns
        .filter((col) => !col.querySelector('.c-marketo-form') && !col.querySelector('table[data-keep]'))
        .map((col) => cellNodes(col, doc))
        .filter((nodes) => nodes.length)
        .map(box);
      wrapper.replaceWith(form, ...asides, ...others);
      return;
    }
    // in review (staging build only, docs/standardisation/table.md): a row with a Table in a
    // column is a side-by-side section (no block inside Columns): each column's content in
    // source order, the Table blocks as parts of their own, in the first column's width
    if (STD_DRAFT_IMPORT && colctrl.querySelector(STD_TABLE)) {
      const box = (nodes) => {
        const div = doc.createElement('div');
        div.setAttribute('data-keep', 'join');
        div.append(...nodes);
        return div;
      };
      const perColumn = columns.map((col) => {
        const out = [];
        let run = [];
        cellNodes(col, doc).forEach((n) => {
          if (n.nodeType === 1 && n.matches(STD_TABLE)) {
            if (run.length) out.push(box(run));
            run = [];
            n.setAttribute('data-keep', 'join');
            out.push(n);
          } else run.push(n);
        });
        if (run.length) out.push(box(run));
        return out;
      }).filter((p) => p.length);
      const parts = perColumn.flat();
      if (parts.length) {
        const ratio = { 8: 'flex-67-33', 4: 'flex-33-67' }[columnWidth(columns[0])];
        // side by side when each column is one part, or (wide + narrow) the narrow one is: the
        // section layout stacks the other parts in the wide column; otherwise (a heading, a
        // table and a note in each of three columns, Transend) the parts follow one another
        const narrow = ratio === 'flex-67-33' ? perColumn[perColumn.length - 1] : perColumn[0];
        const side = perColumn.every((p) => p.length === 1)
          || (ratio && perColumn.length === 2 && narrow.length === 1);
        parts[0].setAttribute('data-keep', 'section');
        if (side) parts[0].setAttribute('data-section-style', ['flex', ratio].filter(Boolean).join(', '));
        if (wrapper.hasAttribute('data-row-end')) parts[0].setAttribute('data-row-end', wrapper.getAttribute('data-row-end'));
        wrapper.replaceWith(...parts);
        return;
      }
    }
    // in review (staging build only, docs/standardisation/panel.md): a column made only of
    // coloured or shadow boxes beside a column without any (Isolibrium "Integrated and
    // intuitive touch screen": a gold heading box over a white shadow box, the photo beside)
    // is the package's "box beside other content": a side-by-side section of Panel blocks (one
    // per box, stacked in their column, scripts/corp.js) and the other column's content — only
    // where the Columns cell box can't carry it (a single box in a cell stays the cell box;
    // several separate boxes in one cell are Panels, Mako "Q Guidance System display monitors",
    // "FP8000 camera", "Small OR footprint")
    const severalBoxes = columns.some((col) => ((cellBox(col) || {}).boxes || []).length > 1);
    if (stdProductPage(doc) && columns.length === 2 && (!boxVariant(columns) || severalBoxes)) {
      const boxOf = (c) => c.querySelector(':scope > .dimensional-box, :scope > .has-background, :scope > div > .dimensional-box');
      const squash = (v) => (v || '').replace(/[\s\u00a0]+/g, '');
      const texts = columns.map((col) => [...col.querySelectorAll('.c-rich-text-editor')]
        .filter((c) => c.closest('.colctrl') === colctrl && !c.parentElement.closest('.c-rich-text-editor') && text(c))
        .map((c) => ({ c, box: boxOf(c) }))
        .map((t) => ({ ...t, variant: t.box ? panelOptions(t.box, t.c) : '' })));
      const onlyBoxes = (i) => texts[i].length > 0 && texts[i].every((t) => t.variant)
        && squash(texts[i].map((t) => t.c.textContent).join('')) === squash(columns[i].textContent);
      const at = [0, 1].find((i) => onlyBoxes(i) && !texts[1 - i].some((t) => t.variant));
      if (at !== undefined) {
        const panels = texts[at].map(({ c, variant }) => {
          const holder = doc.createElement('div');
          holder.append(c.cloneNode(true));
          const nodes = cellNodes(holder, doc);
          rowCopyStyle([nodes], doc);
          // a heading of Futura bold words and Egyptienne ones (span.futura-bold beside plain
          // text): the plain words keep the serif (Text style), the bold words stay Futura
          nodes.filter((n) => n.nodeType === 1 && /^H[1-6]$/.test(n.tagName) && n.querySelector('strong'))
            .forEach((h) => {
              const walker = doc.createTreeWalker(h, 4);
              const runs = [];
              for (let t = walker.nextNode(); t; t = walker.nextNode()) {
                if (!t.parentElement.closest('strong') && t.nodeValue.replace(/\[\[[^\]]*\]|\]/g, '').trim()) runs.push(t);
              }
              runs.forEach((t) => {
                const m = t.nodeValue.match(/^(\s*(?:\[\[[^\]]*\])*)([\s\S]*?)(\]*\s*)$/);
                if (!m || !m[2].trim()) return;
                t.nodeValue = `${m[1]}[[serif]${m[2]}]${m[3]}`;
              });
            });
          const block = WebImporter.Blocks.createBlock(doc, { name: `Panel (${variant})`, cells: [[nodes]] });
          block.setAttribute('data-keep', 'join');
          return block;
        });
        const otherNodes = cellNodes(columns[1 - at], doc);
        rowCopyStyle([otherNodes], doc);
        const other = doc.createElement('div');
        other.setAttribute('data-keep', 'join');
        other.append(...otherNodes);
        const parts = at === 0 ? [...panels, other] : [other, ...panels];
        const ratio = { 8: 'flex-67-33', 4: 'flex-33-67' }[columnWidth(columns[0])];
        parts[0].setAttribute('data-keep', 'section');
        parts[0].setAttribute('data-section-style', ['flex', ratio].filter(Boolean).join(', '));
        if (wrapper.hasAttribute('data-row-end')) parts[0].setAttribute('data-row-end', wrapper.getAttribute('data-row-end'));
        wrapper.replaceWith(...parts);
        return;
      }
    }
    const key = columns.map(columnWidth).join(',');
    // linked images (the endoscopy resources specialty tiles): `media-pair`
    const linked = filled.some((col) => [...col.querySelectorAll('.c-standalone-image')].some(linkedImage));
    const boxes = boxVariant(columns);
    // a coloured box the row's box options can't carry (around part of a cell, a colour per
    // cell): each of its lines in a Text style line box of its colour (`[[box-<colour>]…]`, the
    // Text style markers, corp-text-markers.js), its white text kept
    const lineBoxed = new Set();
    if (!boxes && STD_DRAFT_IMPORT) {
      columns.flatMap((col) => [...col.querySelectorAll('.has-background:not(.bg-white)')])
        .filter((b) => b.closest('.colctrl') === colctrl && text(b)
          && !b.parentElement.closest('.has-background:not(.bg-white), .dimensional-box'))
        .forEach((b) => {
          const colour = boxColours()[(b.className.match(/\bbg-([a-z-]+)/) || [])[1]];
          if (!colour) return;
          // a Large Headline's lines are its span.line elements ("Build your ASC" phase cards)
          const lines = b.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li').length
            ? b.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li') : b.querySelectorAll('.line');
          lines.forEach((line) => {
            if (!text(line) || line.parentElement.closest('p, h1, h2, h3, h4, h5, h6, li')) return;
            // inside a headline line's own block (its <div>), so no line break comes first
            const into = line.matches('.line') && line.querySelector(':scope > div') ? line.querySelector(':scope > div') : line;
            into.prepend(doc.createTextNode(`[[box-${colour}]`));
            into.append(doc.createTextNode(']'));
          });
          lineBoxed.add(b);
        });
    }
    // white text in any other coloured box the row has no option for stays in the text colour,
    // so it stays readable
    if (!boxes) {
      colctrl.querySelectorAll('[data-white-tag]').forEach((el) => {
        // only the boxes of this row (not a band around it, not a nested row's)
        const inBox = el.closest('.has-background:not(.bg-white), .dimensional-box, .c-full-bleed-panel');
        if (!inBox || inBox.matches('.c-full-bleed-panel') || inBox.closest('.colctrl') !== colctrl) return;
        if (lineBoxed.has(inBox)) return;
        if (el.firstChild && el.firstChild.nodeValue === '[[color-white]') el.firstChild.remove();
        if (el.lastChild && el.lastChild.nodeValue === ']') el.lastChild.remove();
        el.removeAttribute('data-white-tag');
      });
    }
    // a rule at the end of the first of two columns (the nse intros: a section separator under
    // the text, not under the image beside it): `left-border-bottom`
    const parts = columns.length === 2 ? [...columns[0].querySelectorAll(`${CELL_COMPONENTS}, .sectionseparator`)]
      .filter((c) => c.closest('.colctrl') === colctrl && (text(c) || c.matches('.sectionseparator'))) : [];
    const firstRule = parts.length > 1 && parts[parts.length - 1].matches('.sectionseparator');
    const centred = filled.every(centredColumn);
    let layout = COLUMN_VARIANTS[key] || COLUMN_VARIANTS[columns.map(desktopWidth).join(',')];
    // review build, product pages: two columns in widths no layout has, with room left in the
    // row (Sage CHG cloths: a 4-column diagram beside a 5-column text): the layout whose first
    // column is nearest the first column's own width (a third, a half or two thirds)
    if (!layout && stdProductPage(doc) && columns.length === 2) {
      const first = desktopWidth(columns[0]);
      layout = { 4: 'columns-33-67', 6: 'columns-50-50', 8: 'columns-67-33' }[
        [4, 6, 8].reduce((x, y) => (Math.abs(y - first) < Math.abs(x - first) ? y : x))];
    }
    const variant = [layout, linked ? 'media-pair' : '', stackRow(columns) ? 'stack' : '', boxes,
      imageBorder(columns), centred ? 'text-center' : '', firstRule ? 'left-border-bottom' : '',
      // (product pages: the row's image columns; an icon beside its text, Sage CHG cloths' 25+)
      stdProductPage(doc) && smallImages(filled.filter((col) => col.querySelector('.c-standalone-image img')))
        ? 'image-centre' : '',
      stdProductPage(doc) && colctrl.getAttribute('data-std-valign') === 'middle' ? 'valign-middle' : '',
      // (product pages: a plate row of open accordions, plateColumns)
      colctrl.getAttribute('data-columns') === 'accordions' ? 'accordions' : '']
      .filter(Boolean).join(', ');
    const cells = columns.map((col) => cellNodes(col, doc));
    const style = rowCopyStyle(cells, doc);
    // each column's own box colour (a colour per card), in review
    const colours = STD_DRAFT_IMPORT && !boxes ? columns.map((col) => {
      const box = cellBox(col);
      return box && box.kind === 'whole' && box.colour !== 'boxed' ? box.colour : '';
    }) : [];
    // (product pages: the plate rows, plateColumns, stay Columns as on stryker.com)
    const block = (STD_DRAFT_IMPORT && !colctrl.hasAttribute('data-columns')
      && tileCards(cells, variant, doc, colours))
      || WebImporter.Blocks.createBlock(doc, {
        name: variant ? `Columns (${variant})` : 'Columns',
        cells: [cells],
      });
    block.setAttribute('data-keep', 'section');
    if (style) block.setAttribute('data-section-style', style);
    if (wrapper.hasAttribute('data-row-end')) block.setAttribute('data-row-end', wrapper.getAttribute('data-row-end'));
    wrapper.replaceWith(block);
  });
  // a Marketo form outside a column row: a section of its own
  [...main.querySelectorAll('.c-marketo-form')].forEach((component) => {
    const form = marketoBlock(component, doc);
    if (!form) return;
    form.setAttribute('data-keep', 'section');
    (component.closest('.marketoform') || component).replaceWith(form);
  });
}

function columnRows(main, doc) {
  if (STD_DRAFT_IMPORT) {
    reviewColumnRows(main, doc);
    return;
  }
  [...main.querySelectorAll('.colctrl')].reverse().forEach((colctrl) => {
    const all = rowColumns(colctrl);
    const filled = all
      .filter((col) => text(col) || col.querySelector('img, [data-asset-path], iframe, form, table'));
    // a row of three or more columns whose content leaves some empty (e.g. the 4th endoscopy
    // video under a row of three, the webinars text in a one-third column): the whole row,
    // the empty columns as empty cells, so the content keeps its source column width (a
    // two-column row with one empty column stays the content alone, e.g. a thank-you page)
    const columns = filled.length && filled.length < all.length && all.length >= 3 ? all : filled;
    if (columns.length < 2) return;
    const wrapper = colctrl.parentElement && /\bcols/.test(colctrl.parentElement.className)
      ? colctrl.parentElement : colctrl;
    const form = marketoBlock(colctrl, doc);
    if (form) {
      form.setAttribute('data-keep', 'section');
      const asides = [...colctrl.querySelectorAll('table')].filter((t) => t.getAttribute('data-keep'));
      asides.forEach((t) => t.setAttribute('data-keep', 'join'));
      // the content of the other columns (e.g. the spine contact page's "Check out our social
      // media" and its buttons) joins the form's section too, so none of it is lost
      const others = columns
        .filter((col) => !col.querySelector('.c-marketo-form') && !col.querySelector('table[data-keep]'))
        .map((col) => cellNodes(col, doc))
        .filter((nodes) => nodes.length)
        .map((nodes) => {
          const box = doc.createElement('div');
          box.setAttribute('data-keep', 'join');
          box.append(...nodes);
          return box;
        });
      wrapper.replaceWith(form, ...asides, ...others);
      return;
    }
    const key = columns.map(columnWidth).join(',');
    // linked images (the endoscopy resources specialty tiles, SKILL Assist MAX's images that
    // open YouTube videos): `media-pair`; with a caption line under them, `image-captions`
    const linkedImages = filled.flatMap((col) => [...col.querySelectorAll('.c-standalone-image')]
      .filter((c) => linkedImage(c)));
    const linked = linkedImages.length > 0;
    const captioned = linkedImages.some((c) => [...c.querySelectorAll('.c-standalone-image-content > p.u-white-space-pre')]
      .some((caption) => text(caption)));
    const boxes = boxVariant(columns);
    if (!boxes) markTitleBars(columns, colctrl);
    // white text in a coloured box the row has no variant for (a colour per cell, a gradient)
    // stays in the text colour, so it stays readable
    if (!boxes) {
      colctrl.querySelectorAll('[data-white-tag]').forEach((el) => {
        // only the boxes of this row (not a band around it, not a nested row's)
        const inBox = el.closest('.has-background:not(.bg-white), .dimensional-box, .c-full-bleed-panel');
        if (!inBox || inBox.matches('.c-full-bleed-panel') || inBox.closest('.colctrl') !== colctrl) return;
        // a gradient box that becomes a box tag keeps its white text
        const headline = el.closest('.c-largeheadline');
        if ((headline && headlineBoxTag(headline)) || el.closest('[data-box-tag]')) return;
        if (el.firstChild && el.firstChild.nodeValue === '[[color-white]') el.firstChild.remove();
        if (el.lastChild && el.lastChild.nodeValue === ']') el.lastChild.remove();
        el.removeAttribute('data-white-tag');
      });
    }
    // a rule at the end of the first of two columns (the nse intros: a section separator under
    // the text, not under the image beside it): `left-border-bottom`
    const parts = columns.length === 2 ? [...columns[0].querySelectorAll(`${CELL_COMPONENTS}, .sectionseparator`)]
      .filter((c) => c.closest('.colctrl') === colctrl && (text(c) || c.matches('.sectionseparator'))) : [];
    const firstRule = parts.length > 1 && parts[parts.length - 1].matches('.sectionseparator');
    const variant = [COLUMN_VARIANTS[key], linked ? 'media-pair' : '', captioned ? 'image-captions' : '',
      stackRow(columns) ? 'stack' : '',
      stackRow(columns) && mediaTextRow(columns) ? 'media-text' : '', boxes,
      firstRule ? 'left-border-bottom' : '',
      filled.length > 1 && rightColumn(columns[columns.length - 1]) && !rightColumn(columns[0]) ? 'right-last' : '',
      borderedImages(columns, colctrl) ? 'image-border' : '']
      .filter(Boolean).join(', ');
    // captioned images (SKILL Assist MAX) keep their captions on the left, as on the source: the
    // row is not centred even though the source centres the image itself
    const centred = !captioned && filled.every(centredColumn);
    const padded = filled.every((col) => paddedColumn(col, colctrl));
    const cells = columns.map((col) => cellNodes(col, doc));
    const style = [rowCopyStyle(cells, doc), centred ? 'center' : '', padded ? 'cell-padding' : '']
      .filter(Boolean).join(', ');
    cells.flat().filter((n) => n.boxTag).forEach((n) => {
      // a blank last line the source keeps in the bar (giving-back "Advancing healthcare<br>
      // &nbsp;": three lines, as the other bars) stays: a second break after the last one
      const closing = (t) => t.nodeType === 3 && !t.textContent.split(']').join('').trim();
      let last = n.lastChild;
      while (last && closing(last)) last = last.previousSibling;
      while (last && last.nodeType === 1 && last.nodeName !== 'BR' && last.lastChild) last = last.lastChild;
      if (last && last.nodeName === 'BR') last.after(doc.createElement('br'));
      n.prepend(doc.createTextNode(`[[${n.boxTag}]`));
      n.append(doc.createTextNode(']'));
    });
    const block = WebImporter.Blocks.createBlock(doc, {
      name: variant ? `Columns (${variant})` : 'Columns',
      cells: [cells],
    });
    block.setAttribute('data-keep', 'section');
    if (style) block.setAttribute('data-section-style', style);
    if (wrapper.hasAttribute('data-row-end')) block.setAttribute('data-row-end', wrapper.getAttribute('data-row-end'));
    wrapper.replaceWith(block);
  });
  // a Marketo form outside a column row: a section of its own
  [...main.querySelectorAll('.c-marketo-form')].forEach((component) => {
    const form = marketoBlock(component, doc);
    if (!form) return;
    form.setAttribute('data-keep', 'section');
    (component.closest('.marketoform') || component).replaceWith(form);
  });
}

/*
 * In review (staging build only, STD_DRAFT_IMPORT; docs/standardisation/table.md): a source
 * data table (content/table `.c-table`, the patent lists `.c-patenttables`) is the `Table`
 * block; the committed build drops the full-width ones. The first row is the header when it
 * uses <th> or every filled cell of it is all bold (its bold is dropped: a header cell is bold);
 * otherwise `no-header`. `mobile-enabled` (stryker.com's mobile design) is `mobile-stacked`;
 * the patent lists are `sheet` (a long list, kept in a sheet on stryker.com) and always
 * stacked. Widths (55%, 75% on 3 tables) are not kept: full width. A table in a column row is
 * a part of a side-by-side section (columnRows), not a block inside Columns. The component's
 * subheading stays as an H3 before it.
 */
function tableCellNodes(td, doc) {
  const cell = td.cloneNode(true);
  cell.querySelectorAll('.cell-mobile-title').forEach((el) => el.remove());
  cell.querySelectorAll('.cell-content').forEach((el) => el.replaceWith(...el.childNodes));
  if (!text(cell)) return [];
  // downloads stay on www.stryker.com, PDFs and new-tab links get the #_blank marker
  cell.querySelectorAll('a[href]').forEach((a) => {
    a.setAttribute('href', newTabHref(a, absoluteAsset(a.getAttribute('href'))));
  });
  const div = doc.createElement('div');
  div.append(...cell.childNodes);
  return [div];
}

function headerRow(tr) {
  const cells = [...tr.children].filter((c) => /^T[HD]$/.test(c.tagName));
  if (cells.some((c) => c.tagName === 'TH' && text(c))) return true;
  const filled = cells.filter((c) => text(c));
  const squash = (value) => value.replace(/[\s\u00a0]+/g, '');
  return filled.length > 0 && filled.every((c) => squash([...c.querySelectorAll('b, strong')]
    .filter((b) => !b.parentElement.closest('b, strong'))
    .map((b) => b.textContent).join('')) === squash(c.textContent));
}

function dataTables(main, doc) {
  main.querySelectorAll('.c-patenttables, .c-table').forEach((component) => {
    if (!component.isConnected || component.parentElement.closest('.c-patenttables, .c-table')) return;
    const table = component.querySelector('table');
    const trs = table ? [...table.querySelectorAll('tr')].filter((tr) => text(tr)) : [];
    if (!trs.length) return;
    const header = headerRow(trs[0]);
    if (header) {
      trs[0].querySelectorAll('b, strong').forEach((b) => b.replaceWith(...b.childNodes));
    }
    const sheet = component.matches('.c-patenttables');
    const options = [header ? '' : 'no-header',
      sheet || component.matches('.mobile-enabled') ? 'mobile-stacked' : '',
      sheet ? 'sheet' : ''].filter(Boolean);
    let rows = trs.map((tr) => [...tr.children].filter((c) => /^T[HD]$/.test(c.tagName))
      .map((td) => tableCellNodes(td, doc)));
    // a column empty in every row (an authoring leftover, e.g. Vocera easter eggs) is dropped
    const width = Math.max(...rows.map((r) => r.length));
    const used = [...Array(width).keys()].filter((i) => rows.some((r) => r[i] && r[i].length));
    rows = rows.map((r) => used.map((i) => r[i] || []));
    const block = WebImporter.Blocks.createBlock(doc, {
      name: options.length ? `Table (${options.join(', ')})` : 'Table',
      cells: rows,
    });
    block.setAttribute('data-std-table', '');
    block.setAttribute('data-keep', 'body');
    const subheading = component.querySelector('.component-subheading');
    const parts = [block];
    if (subheading && text(subheading)) {
      const h3 = doc.createElement('h3');
      h3.textContent = text(subheading);
      h3.setAttribute('data-keep', 'body');
      parts.unshift(h3);
    }
    (component.closest('.table.parbase, .patenttables') || component).replaceWith(...parts);
  });
}

/** The rows of a block table (its name row first). */
function tableRows(table) {
  return [...table.querySelectorAll(':scope > tbody > tr, :scope > tr')];
}

const MEDIA = 'img, picture, video, iframe, [data-asset-path], a[href*="/is/content/"], a[href*="/is/image/"]';
const isMediaCell = (td) => !td.textContent.trim() || (td.querySelector(MEDIA)
  && [...td.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li')].every((el) => el.querySelector(MEDIA) || !text(el)));

/**
 * Consecutive rows of one source grid become the rows of one Columns block, so authors edit a
 * grid in one place (the nse grids: 10 blocks for 4 rows before): a Columns block followed by
 * another with the same name and number of cells, with nothing between them but empty source
 * components (an empty row: its spacing is not kept inside the grid). A row of images followed by
 * a row of their names (the nse grids) first becomes one row of tiles, each image with its name
 * (on phones each image then its own name). The rows also share the section style.
 */
function gridRows(main) {
  const isColumns = (el) => el && el.matches('table[data-keep="section"]')
    && /^Columns\b/.test(text(tableRows(el)[0] || el));
  const empty = (el) => !text(el) && !el.querySelector(`${MEDIA}, table, form, hr, .sectionseparator`)
    && !el.matches('[data-keep], .sectionseparator, hr');
  const next = (el) => {
    let n = el.nextElementSibling;
    while (n && empty(n)) n = n.nextElementSibling;
    return n;
  };
  const cellsOf = (table) => tableRows(table).slice(1).map((tr) => [...tr.children]);
  const textOnly = (td) => !td.querySelector(MEDIA);
  const sameBlock = (x, y) => isColumns(y) && text(tableRows(y)[0]) === text(tableRows(x)[0]);
  // the merged block ends where the last one ended (its source row spacing after it)
  const takeEnd = (into, from) => {
    if (from.hasAttribute('data-row-end')) into.setAttribute('data-row-end', from.getAttribute('data-row-end'));
    else into.removeAttribute('data-row-end');
  };
  const blocks = () => [...main.querySelectorAll('table[data-keep="section"]')].filter(isColumns);
  // 1. an image row and the row of names under it: one row of tiles
  blocks().forEach((first) => {
    const b = next(first);
    if (!first.isConnected || !sameBlock(first, b)) return;
    const [rowA] = cellsOf(first);
    const rowsB = cellsOf(b);
    const pair = cellsOf(first).length === 1 && rowsB.length === 1
      && rowsB[0].length === rowA.length;
    const images = rowA.every(isMediaCell) && rowA.some((td) => td.querySelector(MEDIA));
    if (!pair || !images || !rowsB[0].every(textOnly)) return;
    rowA.forEach((td, i) => td.append(...rowsB[0][i].childNodes));
    const style = b.getAttribute('data-section-style');
    if (style) first.setAttribute('data-section-style', style);
    else first.removeAttribute('data-section-style');
    takeEnd(first, b);
    b.remove();
  });
  // 2. consecutive rows of one grid: one block
  blocks().forEach((first) => {
    if (!first.isConnected) return;
    const width = cellsOf(first)[0].length;
    let b = next(first);
    while (sameBlock(first, b) && cellsOf(b).every((r) => r.length === width)
      && (first.getAttribute('data-section-style') || '') === (b.getAttribute('data-section-style') || '')) {
      const body = tableRows(first)[0].parentElement;
      tableRows(b).slice(1).forEach((tr) => body.append(tr));
      takeEnd(first, b);
      const after = next(b);
      b.remove();
      b = after;
    }
  });
}

/**
 * A banner (stryker.com .pDiv or .fullWidthImageHero with a text box and its image: a text
 * column over the image's top left from 840px, the text first on phones) → `Hero Corp
 * (banner)` in a section of its own: rows the image (the desktop one, picture source
 * ≥840px), then the text. The column width (col-sm-4 / 6 / 8) → the section's `Text width`
 * (33 / 50 / 67; none for the full width).
 */
function banners(main, doc) {
  main.querySelectorAll('.pDiv, .fullWidthImageHero').forEach((banner) => {
    const box = banner.querySelector('.textBoxId');
    const img = banner.querySelector('.imgBoxId img');
    if (!box || !img || !text(box)) return;
    const source = banner.querySelector('.imgBoxId source[srcset]');
    const src = source ? source.getAttribute('srcset').split(/\s+/)[0] : img.getAttribute('src');
    // a Heading 2 line in the banner's large headline (rep-portal "Rep portal", 24.5px):
    // its text in `[[text-1-75]…]`, as the copy around it is 14px
    const subheads = [...box.querySelectorAll('.c-largeheadline .line h2')].map((h2) => text(h2)).filter(Boolean);
    const heroRows = heroTextRows(heroText(box, doc));
    if (!heroRows.rows.length) return;
    const untag = (value) => value.replace(/\[\[[a-z0-9,-]+\]/g, '').split(']').join('').trim();
    heroRows.rows.flat(2).flatMap((cell) => (cell.querySelectorAll ? [cell, ...cell.querySelectorAll('p, h2')] : []))
      .filter((p) => ['P', 'H2'].includes(p.tagName) && subheads.includes(untag(p.textContent)))
      .forEach((p) => {
        p.prepend(doc.createTextNode('[[text-1-75]'));
        p.append(doc.createTextNode(']'));
      });
    // a banner H1 (SKILL "SKILL Centers of Excellence") is the page title: the headings below
    // stay as they are
    if (box.querySelector('h1')) main.setAttribute('data-banner-title', '');
    // a phone image of its own (another asset than the desktop one, rep-portal): a second row
    const asset = (url) => (url || '').split('?')[0];
    const rows = [[heroImage(img, doc, src)]];
    if (source && asset(img.getAttribute('src')) !== asset(src)) rows.push([heroImage(img, doc)]);
    const block = WebImporter.Blocks.createBlock(doc, {
      name: 'Hero Corp (banner)',
      cells: [...rows, ...heroRows.rows],
    });
    block.setAttribute('data-keep', 'section');
    const props = {};
    const cols = Number((/\bcol-sm-(\d+)\b/.exec(box.className) || [])[1] || 12);
    if (cols < 12) props['Text width'] = String(Math.round((cols / 12) * 100));
    // a text box holding a column row with one text column, the others empty (bunion, total
    // ankle replacement: "Our patient education brochures…" in the right half, "It's important
    // that you have…" in the left half, over the image's white side): the text as wide as its
    // column, after the empty columns before it
    const row = box.querySelector(':scope > div > .colctrl > .row, :scope > .colctrl > .row');
    if (row) {
      const rowCols = [...row.children].filter((el) => /\bcol-sm-\d+/.test(el.className));
      const width = (el) => Number((/\bcol-sm-(\d+)\b/.exec(el.className) || [])[1] || 12);
      const firstText = rowCols.findIndex((el) => text(el));
      const alone = rowCols.slice(firstText + 1).every((el) => !text(el));
      if (firstText >= 0 && rowCols.length > 1 && alone) {
        const before = rowCols.slice(0, firstText).reduce((sum, el) => sum + width(el), 0);
        const share = (n) => String(Math.round(((n / 12) * cols * 100) / 12));
        if (before) props['Text position'] = `0, ${share(before)}, 0`;
        // less the text box's own right padding (bunion "It's important that you have…": 12%
        // of its column, so it stays clear of the image on the right)
        const textBox = rowCols[firstText].querySelector('.c-rich-text-editor > div');
        const padRight = Number((/padding-right:\s*(\d+(?:\.\d+)?)%/.exec(textBox ? textBox.getAttribute('style') || '' : '') || [])[1] || 0);
        const colShare = (width(rowCols[firstText]) / 12) * (1 - padRight / 100);
        props['Text width'] = String(Math.round((colShare * cols * 100) / 12));
      }
    }
    if (heroRows.box) props['Text box'] = heroRows.box;
    if (Object.keys(props).length) block.setAttribute('data-section-props', JSON.stringify(props));
    // the image box's soft shadow (.bg-shadow: rep-portal, e-Lab): the `shadow` section style
    if (banner.querySelector('.imgBoxId.bg-shadow')) block.setAttribute('data-section-style', 'shadow');
    banner.replaceWith(block);
  });
}

/**
 * A full-width image (stryker.com .imgBoxId.full-width-img, 22 boxes on 17 pages: the
 * container width, edge to edge on phones): its image in a section with the
 * `full-width-image` style, `shadow` for .bg-shadow (template CSS). The desktop image
 * (picture source ≥840px) comes first; a different phone image (img src, incl. the white
 * placeholder some forms show on phones) follows and replaces it below 600px. URLs and alt
 * text as on the source.
 */
function fullWidthImages(main, doc) {
  main.querySelectorAll('.imgBoxId.full-width-img').forEach((box) => {
    const img = box.querySelector('img');
    // (a page hero's image stays in it: hero-full-width-image.js)
    if (!img || box.closest('[data-std-fw-hero]')) return;
    const desktop = (box.querySelector('source[srcset]') || {}).getAttribute?.('srcset') || img.getAttribute('src');
    const phone = img.getAttribute('src');
    const alt = img.getAttribute('alt') || '';
    // review build, product pages: a desktop and a phone image are a `desktop-only` and a
    // `mobile-only` section (standard section styles; RISE "Hydro irrigation system"); the
    // image shadow has no standard style (the soft shadow is a box's)
    const sources = [...new Set([desktop, phone])].filter(Boolean);
    if (stdReviewPage(doc)) {
      box.replaceWith(...sources.map((src, i) => {
        const one = doc.createElement('div');
        one.setAttribute('data-keep', 'nodes');
        const device = ['desktop-only', 'mobile-only'][i];
        one.setAttribute('data-section-style', sources.length > 1 ? `full-width-image, ${device}` : 'full-width-image');
        const p = doc.createElement('p');
        const image = doc.createElement('img');
        image.setAttribute('src', src);
        image.setAttribute('alt', alt);
        p.append(image);
        one.append(p);
        return one;
      }));
      return;
    }
    const holder = doc.createElement('div');
    holder.setAttribute('data-keep', 'nodes');
    holder.setAttribute('data-section-style', box.classList.contains('bg-shadow') ? 'full-width-image, shadow' : 'full-width-image');
    sources.forEach((src) => {
      const p = doc.createElement('p');
      const image = doc.createElement('img');
      image.setAttribute('src', src);
      image.setAttribute('alt', alt);
      p.append(image);
      holder.append(p);
    });
    box.replaceWith(holder);
  });
}

/** Replaces an element by a `tag` element with the same content. */
function renameTo(el, tag, doc) {
  if (el.tagName.toLowerCase() === tag) return el;
  const out = doc.createElement(tag);
  out.append(...el.childNodes);
  el.replaceWith(out);
  return out;
}

/** Wraps the content of an element in a bracket tag (`[[tag]…]`). */
function sizeTagged(el, tag, doc) {
  el.prepend(doc.createTextNode(`[[${tag}]`));
  el.append(doc.createTextNode(']'));
  return el;
}

// heading size spans with a size tag (template CSS)
const TITLE_SIZES = ['1-25', '1-5', '1-75', '2', '2-5'];

/**
 * A rich-text heading that is the page title, as an H1 looking like the source heading:
 * an h4-h6 is Futura bold (span.futura-bold → bold), and a size span around all of it
 * (span.fontsize-2-5em) becomes its size tag (e.g. the Mako thank-you page's H4).
 */
function reviewTitleFromHeading(heading, doc) {
  const level = heading.tagName;
  const h1 = renameTo(heading, 'h1', doc);
  const spans = [...h1.querySelectorAll('[class*="fontsize-"]')]
    .filter((span) => text(span) === text(h1));
  let size = spans.map((span) => (/\bfontsize-([\d-]+)em\b/.exec(span.className) || [])[1])
    .find((n) => TITLE_SIZES.includes(n));
  // review build, product pages: nested size spans multiply, as on stryker.com; the nearest
  // size step (RISE "RISE": 2.5em in 2em, 140px → 2.5x)
  if (size && stdReviewPage(doc)) {
    const factor = spans.map((span) => (/\bfontsize-(\d+)(?:-(\d+))?em\b/.exec(span.className) || []))
      .filter((m) => m[1]).reduce((f, m) => f * Number(`${m[1]}.${m[2] || 0}`), 1);
    const off = (n) => Math.abs(Math.log(Number(n.replace('-', '.')) / factor));
    size = TITLE_SIZES.reduce((x, y) => (off(y) < off(x) ? y : x));
  }
  // a Heading 4 enlarged 2.5x keeps its size relative to the heading (43.75 / 35px): the
  // `h4-2-5` section style (the builder's heading sizes), not a copy size tag
  const h4Enlarged = level === 'H4' && size === '2-5';
  if (size) spans.forEach((span) => span.classList.remove(...[...span.classList].filter((c) => c.startsWith('fontsize-'))));
  if (h4Enlarged) spans[0].classList.add('fontsize-h4-2-5');
  if (/^H[4-6]$/.test(level) && !h1.querySelector('.futura-bold, b, strong')) {
    const bold = doc.createElement('span');
    bold.className = 'futura-bold';
    bold.append(...h1.childNodes);
    h1.append(bold);
  }
  if (size && !h4Enlarged) sizeTagged(h1, `text-${size}`, doc);
  return h1;
}

function titleFromHeading(heading, doc) {
  if (STD_DRAFT_IMPORT) return reviewTitleFromHeading(heading, doc);
  const level = heading.tagName;
  const h1 = renameTo(heading, 'h1', doc);
  const spans = [...h1.querySelectorAll('[class*="fontsize-"]')]
    .filter((span) => text(span) === text(h1));
  let size = spans.map((span) => (/\bfontsize-([\d-]+)em\b/.exec(span.className) || [])[1])
    .find((n) => TITLE_SIZES.includes(n));
  // review build, product pages: nested size spans multiply, as on stryker.com; the nearest
  // size step (RISE "RISE": 2.5em in 2em, 140px → 2.5x)
  if (size && stdReviewPage(doc)) {
    const factor = spans.map((span) => (/\bfontsize-(\d+)(?:-(\d+))?em\b/.exec(span.className) || []))
      .filter((m) => m[1]).reduce((f, m) => f * Number(`${m[1]}.${m[2] || 0}`), 1);
    const off = (n) => Math.abs(Math.log(Number(n.replace('-', '.')) / factor));
    size = TITLE_SIZES.reduce((x, y) => (off(y) < off(x) ? y : x));
  }
  // a Heading 4 enlarged 2.5x keeps its size relative to the heading (43.75 / 35px): the
  // `h4-2-5` section style (the builder's heading sizes), not a copy size tag
  const h4Enlarged = level === 'H4' && size === '2-5';
  if (size) spans.forEach((span) => span.classList.remove(...[...span.classList].filter((c) => c.startsWith('fontsize-'))));
  if (h4Enlarged) spans[0].classList.add('fontsize-h4-2-5');
  if (/^H[4-6]$/.test(level) && !h1.querySelector('.futura-bold, b, strong')) {
    const bold = doc.createElement('span');
    bold.className = 'futura-bold';
    bold.append(...h1.childNodes);
    h1.append(bold);
  }
  if (size && !h4Enlarged) sizeTagged(h1, `text-${size}`, doc);
  // a rich-text Heading 2 keeps its source look as the page H1: the H2's 24.5px (21px on
  // phones on the source), in Egyptienne unless it is all bold (SKILL e-Lab "A 24/7 online
  // training platform"; the H1 is 28px Futura bold)
  if (!size && level === 'H2') {
    const squash = (value) => value.replace(/[\s\u00a0]+/g, '');
    const bold = [...h1.querySelectorAll('.futura-bold, b, strong')]
      .filter((b) => !b.parentElement.closest('.futura-bold, b, strong'));
    const serif = squash(bold.map((b) => b.textContent).join('')) !== squash(h1.textContent);
    sizeTagged(h1, serif ? 'text-1-75,serif' : 'text-1-75', doc);
  }
  return h1;
}

/** The asset name of an image address (…/is/image/stryker/<name>?…), '' for none. */
const assetName = (src) => ((src || '').match(/\/is\/(?:image|content)\/([^?#]+)/) || [])[1] || '';

/**
 * Product pages (review build): the images of standalone-image columns a quarter or less of
 * their grid wide with text beside them (icons), by asset name.
 * @param {Element} main The page content
 * @returns {Set<string>} The asset names
 */
function iconSources(main) {
  const names = new Set();
  main.querySelectorAll('.standaloneimage[class*="aem-GridColumn--default--"]').forEach((col) => {
    const grid = col.parentElement && col.parentElement.className.match(/\baem-Grid--default--(\d+)\b/);
    const width = col.className.match(/\baem-GridColumn--default--(\d+)\b/);
    // (its text: a rich text or a Large Headline right after it, e.g. the Project C.U.R.E.
    // article's grey caption box beside its photo)
    let beside = col.nextElementSibling && col.nextElementSibling.matches('.text, .largeheadline') && text(col.nextElementSibling);
    let share = grid && width ? Number(width[1]) / Number(grid[1]) : 1;
    // the image alone in a building block, its text in the next block (MOLLI marker: a
    // 2-column image in a 3-column block beside a 9-column text block): the block's share of
    // its grid counts too
    const block = col.parentElement && col.parentElement.parentElement;
    if (!beside && grid && width && block && block.matches('.buildingblock')) {
      const outer = block.parentElement && block.parentElement.className.match(/\baem-Grid--default--(\d+)\b/);
      const blockWidth = block.className.match(/\baem-GridColumn--default--(\d+)\b/);
      if (outer && blockWidth) share *= Number(blockWidth[1]) / Number(outer[1]);
      beside = block.nextElementSibling && text(block.nextElementSibling);
    }
    if (!grid || !width || !beside || share * 4 > 1) return;
    col.querySelectorAll('img').forEach((img) => names.add(assetName(img.getAttribute('src'))));
  });
  names.delete('');
  return names;
}

/**
 * Product pages (review build): a Cards or Columns block whose images are all icons
 * (iconSources) is a Columns (icon-text) block, the standard look for a small icon beside its
 * text, the icons in their source rows (Mako global statistics: 3 then 2 per row, 87px icons
 * beside each figure on stryker.com).
 */
function iconBlocks(root, icons, doc) {
  root.querySelectorAll('table').forEach((table) => {
    const trs = [...table.querySelectorAll(':scope > tbody > tr, :scope > tr')];
    const head = trs[0] && trs[0].firstElementChild;
    const m = head && head.textContent.trim().match(/^(Cards Corp|Columns)(?: \((.*)\))?$/);
    if (!m) return;
    const names = [...table.querySelectorAll('img')].map((img) => assetName(img.getAttribute('src')))
      .concat([...table.querySelectorAll('a[href]')].map((a) => assetName(a.getAttribute('href')))
        .filter((n) => n && !/\.(?:m3u8|mp4)$/.test(n)));
    if (!names.length || !names.every((n) => icons.has(n))) return;
    const media = (n) => n.nodeType === 1 && (n.matches('img, picture') || !!n.querySelector('img, picture')
      || (n.matches('a[href], p') && icons.has(assetName((n.matches('a') ? n : n.querySelector('a[href]'))?.getAttribute('href')))));
    // the icon units in source order, each [icon, its text…], grouped as the source rows: a
    // Columns row's cells, or a Cards block's cards per row (three-up / two-up)
    const units = [];
    trs.slice(1).forEach((tr) => {
      const cells = [...tr.children];
      if (m[1] === 'Cards Corp' && cells.length === 2) {
        units.push({ row: units.length, nodes: [...cells[0].childNodes, ...cells[1].childNodes] });
        return;
      }
      // a Columns row of an icon cell and a text cell (MOLLI marker: the icon beside its
      // sentence): one unit, the icon then the text
      if (m[1] === 'Columns' && cells.length === 2 && [...cells[0].childNodes].some(media)
        && ![...cells[1].childNodes].some(media)) {
        const nodes = [...cells[0].childNodes];
        const at = nodes.findIndex(media);
        const row = units.length ? units[units.length - 1].row + 1 : 0;
        units.push({
          row, nodes: [nodes[at], ...nodes.filter((n, k) => k !== at), ...cells[1].childNodes],
        });
        return;
      }
      const row = units.length ? units[units.length - 1].row + 1 : 0;
      cells.forEach((cell) => {
        const nodes = [...cell.childNodes];
        const at = nodes.findIndex(media);
        if (at < 0) return;
        units.push({ row, nodes: [nodes[at], ...nodes.filter((n, k) => k !== at)] });
      });
    });
    if (!units.length) return;
    const perRow = m[1] === 'Cards Corp'
      ? ({ 'two-up': 2, 'three-up': 3 }[(m[2] || '').split(', ').find((v) => /-up$/.test(v))] || 3) : 0;
    const grouped = [];
    units.forEach((unit, i) => {
      const at = perRow ? Math.floor(i / perRow) : unit.row;
      (grouped[at] = grouped[at] || []).push(unit.nodes);
    });
    const rows = grouped.filter(Boolean);
    // one icon per row (an icon beside a whole-width text): the icon and its text are the
    // row's two cells; icons side by side (stryker.com Mako global statistics, LIFEPAK 35
    // "Intuitive / Clinically advanced / Proven": 3 per row): each cell holds its icon and
    // its text, side by side within the cell (columns-corp.css)
    const cells = rows.every((r) => r.length === 1)
      ? rows.map(([nodes]) => [[nodes[0]], nodes.slice(1)])
      : rows.map((r) => r.map((nodes) => {
        const [icon, ...rest] = nodes;
        const paragraph = (inline) => {
          const p = doc.createElement('p');
          p.append(...inline);
          return p;
        };
        const block = (n) => n.nodeType === 1 && /^(P|H[1-6]|UL|OL|DIV|TABLE)$/.test(n.tagName);
        const filled = (list) => list.some((n) => n.nodeType === 1 || n.textContent.trim());
        // the icon and the text in paragraphs of their own (loose text, e.g. a figure and its
        // line, is one paragraph), so the cell's text sits beside the icon as a whole
        const out = [block(icon) ? icon : paragraph([icon])];
        let run = [];
        rest.forEach((n) => {
          if (block(n)) {
            if (filled(run)) out.push(paragraph(run));
            run = [];
            out.push(n);
          } else run.push(n);
        });
        if (filled(run)) out.push(paragraph(run));
        return out;
      }));
    table.replaceWith(WebImporter.Blocks.createBlock(doc, { name: 'Columns (icon-text)', cells }));
  });
}

/** Drops the video components whose asset is a plain DAM file (not Dynamic Media). */
function dropDamVideos(main) {
  main.querySelectorAll('.c-standalone-video').forEach((video) => {
    const asset = video.querySelector('[data-asset-path]');
    if (asset && asset.getAttribute('data-asset-path').startsWith('/content/dam/')) {
      (video.closest('.standalonevideo') || video).remove();
    }
  });
}

const SHOW_TEXT = 4; // NodeFilter.SHOW_TEXT

/** "at:https://…" → "at: https://…", so EDS doesn't read `:https:` as an icon. */
function spaceUrlColons(main, doc) {
  const walker = doc.createTreeWalker(main, SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (/\S:https?:\/\//.test(node.textContent)) {
      node.textContent = node.textContent.replace(/(\S):(https?:\/\/)/g, '$1: $2');
    }
  }
}

/**
 * A Marketo form with the contact aside fragment after it in its section (the endoscopy and
 * communications pages: on stryker.com the form in the left 2/3 of a 2/3 + 1/3 row, the
 * aside in the right third): `Marketo Form (with-aside)`, the form 2/3 beside the aside.
 */
function formsWithAside(main) {
  [...main.querySelectorAll('table')].forEach((table) => {
    const head = table.querySelector('tr');
    const name = text(head);
    if (!/^marketo form\b/i.test(name)) return;
    let next = table.nextElementSibling;
    while (next && next.tagName !== 'TABLE' && next.tagName !== 'HR' && !text(next)) next = next.nextElementSibling;
    const link = next && next.tagName === 'TABLE' && /^fragment$/i.test(text(next.querySelector('tr')))
      && next.querySelector('a[href]');
    if (!link || !/\/contact-information\/contact\/master$/.test(link.getAttribute('href'))) return;
    const m = name.match(/^([^(]+?)\s*(?:\((.*)\))?$/);
    const list = (m[2] || '').split(',').map((v) => v.trim()).filter(Boolean);
    if (!list.includes('with-aside')) list.push('with-aside');
    head.firstElementChild.textContent = `${m[1]} (${list.join(', ')})`;
  });
}

export default function transform(hookName, element, payload) {
  if (hookName !== 'beforeTransform') return;
  // in review (staging build only): a slide's headline box can be a rich text box
  // (.has-background.bg-…, e.g. LIFEPAK 35's dark purple gradient slides), which the steps
  // below unwrap: its colour is kept on the slide's overlay for the slide parser (slideOptions)
  if (STD_DRAFT_IMPORT) {
    element.querySelectorAll('.overlayparsys').forEach((overlay) => {
      const box = overlay.querySelector('.has-background[class*="bg-"]');
      const bg = box && [...box.classList].find((c) => /^bg-/.test(c));
      if (bg) overlay.setAttribute('data-std-box', bg);
    });
  }
  if (!payload || !payload.template || !TEMPLATES.includes(payload.template.name)) return;
  const doc = element.ownerDocument;
  const main = doc.querySelector('[role="main"]') || element;

  const path = sourcePath(payload);
  // in review: an XF of a product page imported as its own fragment document (the fragments
  // import marks it product-detail): its own grid rows are the XF's rows, and it has no page
  // title (the page that places it has the H1)
  const productXf = stdProductPage(doc) && payload.template.name === 'long-page-detail-corp-fragments';
  main.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href').replace(/^https:\/\/www\.stryker\.com/, '');
    if (SOURCE_REDIRECTS[href]) a.setAttribute('href', SOURCE_REDIRECTS[href]);
  });
  // the second, white-on-white H1 below a full-width image hero is not visible content
  main.querySelectorAll('.hero-space').forEach((el) => el.remove());
  // images with a border class (img.bor-dark_gray_40T: environmental programs' maps), marked
  // on their component before the image classes go (borderedImages; the review build: the
  // Columns image border option, reviewColumnRows)
  if (!STD_DRAFT_IMPORT) {
    main.querySelectorAll('.c-standalone-image img[class*="bor-"]').forEach((img) => {
      img.closest('.c-standalone-image').setAttribute('data-image-border', '');
    });
  }
  // review build, product pages: a size typed in pixels (RISE "Connectivity" in a 21px span)
  // reads as the size step it is (1.5em of the 14px copy), as the size spans
  if (stdReviewPage(doc)) {
    const STEPS = ['8', '1-25', '1-5', '1-75', '2', '2-5'];
    main.querySelectorAll('span[style*="font-size"]').forEach((span) => {
      const m = (span.getAttribute('style') || '').match(/font-size:\s*(\d+(?:\.\d+)?)px/i);
      if (!m) return;
      const factor = Number(m[1]) / 14;
      const off = (n) => Math.abs(Math.log((n === '8' ? 0.8 : Number(n.replace('-', '.'))) / factor));
      const step = STEPS.reduce((x, y) => (off(y) < off(x) ? y : x));
      if (Math.abs(factor - 1) > 0.1) span.classList.add(`fontsize-${step}em`);
    });
  }
  dropDamVideos(main);
  // the banners as Hero Corp (the review build: the hero parsers, import-corp-pages.js)
  if (!STD_DRAFT_IMPORT) banners(main, doc);
  main.querySelectorAll('.fullWidthImageHero').forEach((el) => el.setAttribute('data-keep', 'section'));
  // standardised pages build, product pages: a Full Width Image whose text box holds the page
  // title (High Speed Drills: title, copy and "Contact us" over the shadowed image) is the page
  // hero, as a Full Width Image Hero is (hero-full-width-image.js), not an image under loose text
  if (STD_PAGES_IMPORT && stdProductPage(doc)) {
    main.querySelectorAll('.fullWidthImage').forEach((el) => {
      if (el.closest('.fullWidthImageHero') || !el.querySelector('.imgBoxId img')) return;
      // (its text a Large Headline, which the parser reads; a Page Hero in the text box, Trevo NXT,
      // stays the page hero it is)
      const title = el.querySelector('.textBoxId .c-largeheadline h1');
      if (el.querySelector('.textBoxId .c-page-hero')) return;
      // (only a simple text box: one Large Headline without a coloured box, its curated CTAs; a
      // richer one, Target Tetra's two boxed headlines or Q Guidance's button sets, stays the
      // page's text with the image under it, as the hero would crop the image behind the text)
      const box = el.querySelector('.textBoxId');
      if (box.querySelectorAll('.c-largeheadline').length !== 1 || box.querySelector('.buttonset')
        || box.querySelector('.c-largeheadline .has-background')) return;
      if (!title || !text(title)) return;
      el.setAttribute('data-keep', 'section');
      el.setAttribute('data-std-fw-hero', '');
    });
  }
  fullWidthImages(main, doc);
  spaceUrlColons(main, doc);
  const nav = localNav(main, doc);
  // below the local nav, an empty Large Headline opening the page is its 30px of space
  // (TEACH talks: before the logo): a spacer, as the empty Large Headlines further down (not in
  // the review build)
  if (nav && !STD_DRAFT_IMPORT) {
    const COMPONENT = '[class^="c-"], [class*=" c-"]';
    const first = [...main.querySelectorAll(COMPONENT)]
      .find((c) => !c.parentElement.closest(COMPONENT));
    const empty = first && first.matches('.c-largeheadline') && !text(first)
      && !first.querySelector('img, picture, video, iframe, [data-asset-path]');
    if (empty) first.setAttribute('data-spacer', '');
  }
  // a review run of pages of other templates: their XFs from review-pages-xf.js
  const pageXfs = stdPageList(doc, 'xfs') || PRODUCT_XFS[path]
    || (STD_REVIEW_IMPORT ? REVIEW_XFS[path] : undefined);
  if (!(stdProductPage(doc) && productFragments(main, doc, pageXfs))) {
    experienceFragments(main, doc, PAGE_XFS[path] || [], PAGE_XF_SLOTS[path]);
  }
  if (STD_PAGES_IMPORT && stdProductPage(doc)) {
    authoredCategories(main, doc);
    relatedProducts(main, doc);
    textOnlyRelated(main, doc);
    productSummary(main, doc);
  }
  // standardised pages build: a carousel whose slide is text only (no image or video: Copilot's
  // "Introducing Copilot", once a slide XF stryker.com no longer serves) is that text, its
  // Large Headlines where the carousel was
  if (STD_PAGES_IMPORT && stdProductPage(doc)) {
    main.querySelectorAll('.c-autocarousel').forEach((carousel) => {
      if (carousel.closest('.slick-cloned') || carousel.querySelector('img, video, iframe, [data-asset-path]')) return;
      const parts = [...carousel.querySelectorAll('.carouselslide:not(.slick-cloned) .overlayparsys > *')]
        .filter((el) => text(el));
      if (parts.length) (carousel.closest('.carouselslidegroup') || carousel).replaceWith(...parts);
    });
  }
  // standardised pages build: the large hero carousel (.c-hero-large-carousel, Malis: split
  // slides, an image beside a white title and subtitle on a coloured band) is a Carousel (corp)
  // of split slides, one section per slide (`carousel, split` and its band colour), each a
  // Columns row in the stryker.com order (text | image); its header title (.c-hero-large-header
  // h1 "Malis") is the page title
  if (STD_PAGES_IMPORT && stdProductPage(doc)) largeHeroCarousels(main, doc);
  sectionTitles(main, doc);
  downloadTitles(main, doc);
  videoCaptions(main, doc);
  if (STD_DRAFT_IMPORT) dataTables(main, doc);
  const hasTitle = productXf
    || !!(main.querySelector('.h1-title h1') && text(main.querySelector('.h1-title h1')))
    || !!main.querySelector('.fullWidthImageHero h1, .c-autocarousel h1, [data-std-fw-hero] h1')
    // standardised pages build: a page intro's H1 (.c-hero h1.title: Reprocessed HARMONIC
    // Shears, XprESS) is the page title, so "Resources and downloads" stays the Heading 2 it is
    || (STD_PAGES_IMPORT && [...main.querySelectorAll('.c-hero h1, .c-hero-content h1')].some((x) => text(x)))
    || main.hasAttribute('data-banner-title')
    // standardised pages build: a page hero's H1 (.c-page-hero .title, made the hero's title
    // below) is the page title too, so the first section title (Audion's "Features and
    // benefits") or Large Headline stays what it is on stryker.com, not a second H1
    || (STD_PAGES_IMPORT && [...main.querySelectorAll('.c-page-hero h1')].some((x) => text(x)))
    || (STD_PAGES_IMPORT && doc.documentElement.hasAttribute('data-xf-title'))
    // (or in its slides' fragments: the neurovascular heroes, InZone, Target)
    || (STD_PAGES_IMPORT && stdProductPage(doc) && (stdPageList(doc, 'slides') || []).some((pair) => pair && pair[0]));
  main.removeAttribute('data-banner-title');
  // no title: the first non-empty Large Headline or rich-text heading (in source order) is
  // the page H1 (e.g. the Mako thank-you page's "Thank you for registering." H4); any other
  // rich-text H1 is an H2 (the OR staff form has two), so the page has one H1. Not in a
  // fragment document: its page has the title (a Virtual Learning Center video title stays
  // the underlined Heading 2 it is on the page)
  const isFragment = payload.template.name === 'long-page-detail-corp-fragments';
  let firstTitle = !hasTitle && !isFragment && [...main.querySelectorAll('.c-largeheadline, .c-rich-text-editor :is(h1, h2, h3, h4, h5, h6)')]
    .find((el) => text(el) && !el.closest('.h1-title')
      // standardised pages build, product pages: a section title (an underlined Heading 2:
      // Target Xtra's "Features and benefits") or the Related categories title stays what it
      // is on stryker.com, which has no H1 on those pages
      && !(STD_PAGES_IMPORT && stdProductPage(doc) && (el.querySelector('u') || text(el) === 'Related categories')));
  const firstHeadline = firstTitle && firstTitle.matches('.c-largeheadline') ? firstTitle : null;
  if (firstTitle && !firstHeadline) firstTitle = titleFromHeading(firstTitle, doc);
  // review build, product pages: the H1 in the first slide's text is the page title (stryker.com
  // MOLLI, LUCAS 3: the banner's headline), so it stays the page's H1
  const slideTitle = stdProductPage(doc)
    ? [...main.querySelectorAll('.c-autocarousel .c-rich-text-editor h1')]
      .find((x) => text(x) && !x.closest('.slick-cloned')) : null;
  main.querySelectorAll('.c-rich-text-editor h1').forEach((h) => {
    if (h === firstTitle || h === slideTitle) return;
    // a second H1 keeps the source's 28px (the H1 size) as an H2, and its Egyptienne light
    // unless it is all Futura bold (the OR staff form titles); one all in a 1.75em span
    // (49px, Mako refreshers "Together with our customers…") is a statement paragraph, as
    // the other pages' "Together with our customers" lines
    const squash = (value) => value.replace(/[\s\u00a0]+/g, '');
    const bold = [...h.querySelectorAll('.futura-bold, b, strong')]
      .filter((b) => !b.parentElement.closest('.futura-bold, b, strong'));
    const serif = squash(bold.map((b) => b.textContent).join('')) !== squash(h.textContent);
    const big = [...h.querySelectorAll('.fontsize-1-75em')].filter((s) => !s.parentElement.closest('.fontsize-1-75em'));
    const statement = squash(big.map((s) => s.textContent).join('')) === squash(h.textContent);
    // (standardised pages build, product pages: a size tag in a heading counts from the
    // heading's own size, so the H2 is 28px without one: Dekompressor's "Step by step")
    const h2Size = STD_PAGES_IMPORT && stdProductPage(doc) ? '' : 'text-2';
    const tag = [statement ? 'text-3-5' : h2Size, serif ? 'serif' : ''].filter(Boolean).join(',');
    if (statement) big.forEach((span) => span.classList.remove('fontsize-1-75em'));
    const renamed = renameTo(h, statement ? 'p' : 'h2', doc);
    if (tag) sizeTagged(renamed, tag, doc);
  });
  if (firstHeadline) {
    firstHeadline.setAttribute('data-page-title', '');
    // plain bold (<b>) in the title keeps the heading's serif on the source; imported as
    // bold it would be Futura (corp <strong>), so it is plain text (e.g. jr45 "Complex
    // revision total hip"); Futura bold (span.futura-bold) stays bold
    firstHeadline.querySelectorAll('b').forEach((b) => {
      if (!b.closest('.futura-bold') && !b.querySelector('.futura-bold')) b.replaceWith(...b.childNodes);
    });
  }
  // product pages (and the review run): images in a narrow grid column beside their text (a
  // quarter or less, e.g. the Mako global statistics and LIFEPAK 35 icons, 1 of 4 columns):
  // their cards / columns are icon-text rows
  const icons = stdProductPage(doc) ? iconSources(main) : null;
  const helpers = {
    cellNodes, richText, text, tagCopy,
  };
  // review build, product pages: a carousel slide on its own (not in a carousel) that is only
  // its image fragments, without text (Sage CHG cloths' "Shop Stryker home care" banner) is those
  // fragments: the desktop one shown on desktop, the phone one on phones, each in a section of its
  // own; the export lists each slide's pair in page order (slideFragments skips the pairs done)
  const pageSlides = stdPageList(doc, 'slides') || SLIDE_XFS[path];
  // (the slides in page order, before any is replaced: the export's pairs are in that order)
  const sourceSlides = [...main.querySelectorAll('.carouselslide')].filter((s) => !s.closest('.slick-cloned')
    && !s.classList.contains('slick-cloned'));
  if (stdProductPage(doc) && pageSlides) {
    const slides = [...main.querySelectorAll('.carouselslide')].filter((s) => !s.closest('.slick-cloned')
      && !s.classList.contains('slick-cloned'));
    slides.forEach((slide, i) => {
      const pair = pageSlides[i];
      const overlay = slide.querySelector('.overlayparsys');
      if (!pair || !pair[1] || slide.closest('.c-autocarousel') || (overlay && text(overlay))) return;
      const kept = (xf, style) => {
        const a = doc.createElement('a');
        a.setAttribute('href', reviewFragmentPath(xf));
        a.textContent = reviewFragmentPath(xf);
        const box = doc.createElement('div');
        box.setAttribute('data-keep', 'nodes');
        box.setAttribute('data-section-style', style);
        box.append(WebImporter.Blocks.createBlock(doc, { name: 'Fragment', cells: [[a]] }));
        return box;
      };
      slide.replaceWith(kept(pair[0], 'desktop-only'), kept(pair[1], 'mobile-only'));
      const done = doc.documentElement.getAttribute('data-std-media-slides');
      doc.documentElement.setAttribute('data-std-media-slides', [done, pair[0]].filter(Boolean).join('|'));
    });
  }
  // standardised pages: a one-slide carousel whose slide is a content fragment, its image beside
  // its text in one grid row on a plain background, with no headline over it (Dual Mobility,
  // Triathlon Hinge, Triathlon Revision, GMRS: a 3-4/12 product image beside the 5-7/12 title and
  // copy) is no image hero: it is those fragments, each in a section of its own (the desktop one
  // on desktop, the phone one on phones). A slide whose text sits above a wide image (Mako "Are
  // you ready for more?", 5/12 + 10/12) stays a hero.
  if (STD_PAGES_IMPORT && stdProductPage(doc) && pageSlides) {
    const width = (el) => {
      const m = (el.className || '').match(/aem-GridColumn--default--(\d+)/);
      return m ? Number(m[1]) : 12;
    };
    const offset = (el) => {
      const m = (el.className || '').match(/aem-GridColumn--offset--default--(\d+)/);
      return m ? Number(m[1]) : 0;
    };
    const sideBySide = (xf) => {
      if (!xf) return false;
      const cols = [...xf.querySelectorAll('.aem-GridColumn')]
        .filter((c) => !c.parentElement.closest('.aem-GridColumn'));
      // the grid's rows: columns fill 12 then wrap
      let used = 0;
      let row = [];
      const rows = [row];
      cols.forEach((c) => {
        const w = offset(c) + width(c);
        if (used + w > 12) { row = []; rows.push(row); used = 0; }
        row.push(c);
        used += w;
      });
      return rows.some((r) => r.some((c) => c.matches('.standaloneimage') && c.querySelector('img'))
        && r.some((c) => !c.matches('.standaloneimage') && text(c)));
    };
    sourceSlides.forEach((slide, i) => {
      const pair = pageSlides[i];
      const carousel = main.contains(slide) && slide.closest('.c-autocarousel');
      const overlay = slide.querySelector('.overlayparsys');
      if (!pair || !pair[0] || !carousel || (overlay && text(overlay))) return;
      if ([...carousel.querySelectorAll('.carouselslide')].filter((s) => !s.closest('.slick-cloned')
        && !s.classList.contains('slick-cloned')).length !== 1) return;
      if (!sideBySide(slide.querySelector('.experienceFragment-ef'))) return;
      const kept = (xf, style) => {
        const a = doc.createElement('a');
        a.setAttribute('href', reviewFragmentPath(xf));
        a.textContent = reviewFragmentPath(xf);
        const box = doc.createElement('div');
        box.setAttribute('data-keep', 'nodes');
        if (style) box.setAttribute('data-section-style', style);
        box.append(WebImporter.Blocks.createBlock(doc, { name: 'Fragment', cells: [[a]] }));
        return box;
      };
      const parts = pair[1] && pair[1] !== pair[0]
        ? [kept(pair[0], 'desktop-only'), kept(pair[1], 'mobile-only')] : [kept(pair[0], '')];
      (carousel.closest('.carouselslidegroup') || carousel).replaceWith(...parts);
      const done = doc.documentElement.getAttribute('data-std-media-slides');
      doc.documentElement.setAttribute('data-std-media-slides', [done, pair[0]].filter(Boolean).join('|'));
    });
  }

  // (main's fragment building-block rows; the review build keeps its own grid rows, xfGridRows)
  if (isFragment && !STD_DRAFT_IMPORT) buildingBlockRows(main, doc);
  convertBeforeRows(main, doc, helpers);
  markRowEnds(main);
  // review build, product pages: a thin vertical line set as an image between columns (Sage CHG
  // cloths' "vertical-separator" beside each Efficacy column) is decoration, not content
  if (stdProductPage(doc)) {
    main.querySelectorAll('.standaloneimage').forEach((col) => {
      const img = col.querySelector('img');
      const name = img && (assetName(img.getAttribute('src')) || assetName(img.getAttribute('data-src')));
      if (name && /(^|\/)vertical-separator$/i.test(name)) col.remove();
    });
    // …and a separator stryker.com hides on desktop (aem-GridColumn--default--hide: a line
    // between columns only once they stack on phones) is no line on the page
    main.querySelectorAll('.sectionseparator.aem-GridColumn--default--hide').forEach((el) => el.remove());
  }
  if (STD_DRAFT_IMPORT) xfGridRows(main, doc, productXf ? '.aem-Grid' : undefined);
  columnRows(main, doc);
  gridRows(main);
  convertAfterRows(main, doc, helpers);
  // a marked inner row that stays as its content (not Columns): its last component ends it
  main.querySelectorAll('[data-row-end]:not([data-keep], [class^="c-"], [class*=" c-"])').forEach((wrapper) => {
    const parts = [...wrapper.querySelectorAll('[data-keep], [class^="c-"], [class*=" c-"]')]
      .filter((el) => !el.parentElement.closest('[data-keep], [class^="c-"], [class*=" c-"]')
        && (text(el) || el.querySelector('img, iframe, [data-asset-path]')));
    const last = parts[parts.length - 1];
    if (last) {
      const count = Number(wrapper.getAttribute('data-row-end')) + Number(last.getAttribute('data-row-end') || 0);
      last.setAttribute('data-row-end', String(count));
    }
    wrapper.removeAttribute('data-row-end');
  });
  buildArticle(element, {
    keep: '.c-resourcesanddownload, [data-keep]',
    spacer: false,
    componentStyle: columnStyle,
    // review build of the shared fragments: Text style sizes, icon rows side by side
    stdText: STD_DRAFT_IMPORT && payload.template.name === 'long-page-detail-corp-fragments',
  });
  if (icons && icons.size) iconBlocks(element, icons, doc);

  // (main's form-with-aside marking; not in the review build, as before the merge)
  if (!STD_DRAFT_IMPORT) formsWithAside(element);
  // the local navigation: a section of its own above the page
  if (nav) element.prepend(nav, doc.createElement('hr'));
}
