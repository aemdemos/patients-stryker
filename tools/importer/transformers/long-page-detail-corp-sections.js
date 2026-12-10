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
import { convertBeforeRows, convertAfterRows } from './long-page-detail-corp-components.js';
import PAGE_XF_SLOTS from '../long-page-detail-corp-xf-slots.js';
import { xfToFragmentPath } from '../xf-fragment-path.js';
import PAGE_XFS from '../long-page-detail-corp-xf.js';

const TEMPLATES = ['long-page-detail-corp', 'long-page-detail-corp-fragments', 'base'];
// templates whose rich-text title is only a source H1 (a lower heading keeps its level)
const H1_TITLE_ONLY = ['base'];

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
export function blankLineSpacers(document, url) {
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

function columnStyle(component) {
  if (component.closest(CENTRED_COLUMN)) return 'column-10-12';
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

function fragmentBlock(doc, path) {
  const a = doc.createElement('a');
  a.href = path;
  a.textContent = path;
  return WebImporter.Blocks.createBlock(doc, { name: 'Fragment', cells: [[a]] });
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
    slot.replaceWith(block);
  });
  missingXfs(main, doc, xfs, matched);
}

function sectionTitles(main, doc) {
  main.querySelectorAll('.c-section-title, .c-title').forEach((title) => {
    const nodes = [];
    const heading = title.querySelector('h2');
    if (heading && text(heading)) {
      const h2 = doc.createElement('h2');
      const u = doc.createElement('u');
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
      // a jump target (`data-section-id`, set by a page builder) stays the Section Metadata `Id`
      if (title.hasAttribute('data-section-id')) spacer.setAttribute('data-section-id', title.getAttribute('data-section-id'));
      title.replaceWith(spacer);
      return;
    }
    const box = richText(doc, nodes);
    if (title.hasAttribute('data-section-id')) box.setAttribute('data-section-id', title.getAttribute('data-section-id'));
    title.replaceWith(box);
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
 * `border` when the source draws the 1px rule under the bar (nav-border-bottom). The current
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
  return WebImporter.Blocks.createBlock(doc, {
    name: border ? 'Local Nav Corp (border)' : 'Local Nav Corp',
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
  // a page builder may ask for the Altcha captcha rows (`data-captcha`) the corp form pages carry
  if (container.matches('[data-captcha]') || container.querySelector('[data-captcha]')) {
    cells.push(
      ['Captcha Script', 'https://www.stryker.com/etc.clientlibs/stryker/components/content/altcha/altcha.js'],
      ['Captcha Challenge URL', 'https://www.stryker.com/bin/stryker/captcha/challenge'],
    );
  }
  const block = WebImporter.Blocks.createBlock(doc, { name: 'Marketo Form', cells });
  // a page builder may ask for the section style of the form (`data-form-style`)
  const style = (container.matches('[data-form-style]') ? container : container.querySelector('[data-form-style]'))
    ?.getAttribute('data-form-style');
  if (style) block.setAttribute('data-section-style', style);
  return block;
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
 * A four-column row of link directories (the country lists of Select your location): no
 * media, at least two links in every filled column. It is `link-groups` (normal flow), not a
 * `stack` of image / name tiles whose cells have three rows.
 */
function linkDirectory(columns) {
  const filled = columns.filter((col) => text(col));
  return columns.length === 4 && filled.length === 4
    && filled.every((col) => !col.querySelector('img, iframe, video, [data-asset-path]')
      && col.querySelectorAll('a[href]').length >= 2);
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
// → its Columns variant colour
const BOX_COLOURS = {
  'light-gray': 'gray', blue: 'blue', gold: 'gold', purple: 'purple', 'dark-gray': 'dark',
};
// the Columns box variants (columns-corp): a cell's text in a coloured box
const BOX_VARIANTS = new Set(['gray-last', 'gray-2', 'gray-all', 'boxed-all', 'blue-all', 'gold-lead',
  'dark-lead', 'purple-last', 'gold-first', 'boxed-last', 'gray-lead']);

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
    return BOX_COLOURS[bg] || '';
  };
  const colours = [...new Set(boxes.map(colourOf))];
  if (colours.length !== 1 || !colours[0]) return { colour: '', kind: '' };
  const squash = (value) => value.replace(/[\s\u00a0]+/g, '');
  const boxed = squash(boxes.map((b) => b.textContent).join(''));
  if (boxed === squash(col.textContent)) return { colour: colours[0], kind: 'whole' };
  const first = [...col.querySelectorAll(CELL_COMPONENTS)]
    .filter((c) => !c.parentElement.closest(CELL_COMPONENTS) && text(c))[0];
  if (boxes.length === 1 && first && first.contains(boxes[0])) return { colour: colours[0], kind: 'lead' };
  return { colour: '', kind: '' };
}

/**
 * The Columns box variant of a row: one colour, all its text cells boxed (`gray-all`), one cell
 * boxed (`gray-last`, `gray-2`, `gold-first`) or every text cell opening with a box
 * (`dark-lead`); only the variants columns-corp has, else ''.
 */
function boxVariant(columns) {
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
function cellNodes(col, doc) {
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
function centredColumn(col) {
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
function rowCopyStyle(cells, doc) {
  const copy = cells.flat().filter((n) => n.nodeType === 1 && n.copyStyle !== undefined
    && n.copyStyle !== null && !/^H\d$/.test(n.tagName));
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
  const serif = (style) => (style || '').split(',').map((x) => x.trim()).includes('serif');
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
const COLUMN_VARIANTS = { '8,4': 'columns-67-33', '4,8': 'columns-33-67', '6,6': 'columns-50-50' };

function columnWidth(col) {
  const m = col.className.match(/\bcol-sm-(\d+)/) || col.className.match(/\bcol-md-(\d+)/);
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

/**
 * Source column rows (.colctrl) with two or more columns that have content, innermost
 * first:
 *   - a row with a Marketo form: the `Marketo Form` block in a section of its own, a
 *     Fragment block in another column (the contact aside) in the same section
 *   - any other row: a `Columns` block (variant from the column widths), its own section
 */
function columnRows(main, doc) {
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
      stackRow(columns) && linkDirectory(columns) ? 'link-groups' : '',
      stackRow(columns) && !linkDirectory(columns) ? 'stack' : '',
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
  // `data-no-merge`: a block that stays on its own (one hero carousel slide per section)
  const isColumns = (el) => el && el.matches('table[data-keep="section"]:not([data-no-merge])')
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
    if (!img) return;
    const desktop = (box.querySelector('source[srcset]') || {}).getAttribute?.('srcset') || img.getAttribute('src');
    const phone = img.getAttribute('src');
    const alt = img.getAttribute('alt') || '';
    const holder = doc.createElement('div');
    holder.setAttribute('data-keep', 'nodes');
    holder.setAttribute('data-section-style', box.classList.contains('bg-shadow') ? 'full-width-image, shadow' : 'full-width-image');
    [...new Set([desktop, phone])].filter(Boolean).forEach((src) => {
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
function titleFromHeading(heading, doc) {
  const level = heading.tagName;
  const h1 = renameTo(heading, 'h1', doc);
  const spans = [...h1.querySelectorAll('[class*="fontsize-"]')]
    .filter((span) => text(span) === text(h1));
  const size = spans.map((span) => (/\bfontsize-([\d-]+)em\b/.exec(span.className) || [])[1])
    .find((n) => TITLE_SIZES.includes(n));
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
  if (!payload || !payload.template || !TEMPLATES.includes(payload.template.name)) return;
  const doc = element.ownerDocument;
  const main = doc.querySelector('[role="main"]') || element;

  const path = sourcePath(payload);
  main.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href').replace(/^https:\/\/www\.stryker\.com/, '');
    if (SOURCE_REDIRECTS[href]) a.setAttribute('href', SOURCE_REDIRECTS[href]);
  });
  // the second, white-on-white H1 below a full-width image hero is not visible content
  main.querySelectorAll('.hero-space').forEach((el) => el.remove());
  // images with a border class (img.bor-dark_gray_40T: environmental programs' maps), marked
  // on their component before the image classes go (borderedImages)
  main.querySelectorAll('.c-standalone-image img[class*="bor-"]').forEach((img) => {
    img.closest('.c-standalone-image').setAttribute('data-image-border', '');
  });
  dropDamVideos(main);
  banners(main, doc);
  main.querySelectorAll('.fullWidthImageHero').forEach((el) => el.setAttribute('data-keep', 'section'));
  fullWidthImages(main, doc);
  spaceUrlColons(main, doc);
  const nav = localNav(main, doc);
  // below the local nav, an empty Large Headline opening the page is its 30px of space
  // (TEACH talks: before the logo): a spacer, as the empty Large Headlines further down
  if (nav) {
    const COMPONENT = '[class^="c-"], [class*=" c-"]';
    const first = [...main.querySelectorAll(COMPONENT)]
      .find((c) => !c.parentElement.closest(COMPONENT));
    const empty = first && first.matches('.c-largeheadline') && !text(first)
      && !first.querySelector('img, picture, video, iframe, [data-asset-path]');
    if (empty) first.setAttribute('data-spacer', '');
  }
  experienceFragments(main, doc, PAGE_XFS[path] || [], PAGE_XF_SLOTS[path]);
  sectionTitles(main, doc);
  downloadTitles(main, doc);
  videoCaptions(main, doc);
  const hasTitle = !!(main.querySelector('.h1-title h1') && text(main.querySelector('.h1-title h1')))
    || !!main.querySelector('.fullWidthImageHero h1, .c-autocarousel h1')
    || main.hasAttribute('data-banner-title');
  main.removeAttribute('data-banner-title');
  // no title: the first non-empty Large Headline or rich-text heading (in source order) is
  // the page H1 (e.g. the Mako thank-you page's "Thank you for registering." H4); any other
  // rich-text H1 is an H2 (the OR staff form has two), so the page has one H1. Not in a
  // fragment document: its page has the title (a Virtual Learning Center video title stays
  // the underlined Heading 2 it is on the page)
  const isFragment = payload.template.name === 'long-page-detail-corp-fragments';
  const titleHeadings = H1_TITLE_ONLY.includes(payload.template.name) ? 'h1' : ':is(h1, h2, h3, h4, h5, h6)';
  let firstTitle = !hasTitle && !isFragment && [...main.querySelectorAll(`.c-largeheadline, .c-rich-text-editor ${titleHeadings}`)]
    .find((el) => text(el) && !el.closest('.h1-title'));
  const firstHeadline = firstTitle && firstTitle.matches('.c-largeheadline') ? firstTitle : null;
  if (firstTitle && !firstHeadline) firstTitle = titleFromHeading(firstTitle, doc);
  main.querySelectorAll('.c-rich-text-editor h1').forEach((h) => {
    if (h === firstTitle) return;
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
    const tag = [statement ? 'text-3-5' : 'text-2', serif ? 'serif' : ''].filter(Boolean).join(',');
    if (statement) big.forEach((span) => span.classList.remove('fontsize-1-75em'));
    sizeTagged(renameTo(h, statement ? 'p' : 'h2', doc), tag, doc);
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
  const helpers = {
    cellNodes, richText, text, tagCopy,
  };
  if (isFragment) buildingBlockRows(main, doc);
  convertBeforeRows(main, doc, helpers);
  markRowEnds(main);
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
  });
  formsWithAside(element);
  // the local navigation: a section of its own above the page
  if (nav) element.prepend(nav, doc.createElement('hr'));
}
