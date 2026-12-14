/* global WebImporter */
// import-corp-fragments: the Experience Fragments of the pages import-corp-pages.js imports.
// www.stryker.com shared Experience Fragments of the long-page-detail pages (#469) →
// fragment documents at /us/en/fragments/<XF path> (xf-fragment-path.js). The shared XFs
// are the ones on 2 or more pages in the export (long-page-detail-corp-xf.js): the
// Virtual Learning Center videos, and the "Connect with us" band / contact aside of the
// endoscopy and communications pages. Each is imported from its XF master page.
//   - Connect with us band (contact_information/header): H2 + copy, `connect-band`
//   - contact aside (contact_information/contact): links (stryker.com "standalone links"
//     underlined), a group label as a Heading 4, buttons as bold links, `contact-aside`
//     (the same structure as the news-detail shared fragments, import-news-shared-fragments.js)
//   - any other XF (the Virtual Learning Center video item): the long-page-detail-corp
//     sections transformer and parsers, as on the pages
// Usage: urls-corp-fragments.txt (XF master .html URLs).

import videoParser from './parsers/video.js';
import cardsCorpResourcesParser from './parsers/cards-corp-resources.js';
import longPageDetailSectionsTransformer, {
  keepHeadlineBlankLines, edsLinkPaths, reviewFragmentPath, markCentredRows, setFragmentPathRule,
} from './transformers/long-page-detail-corp-sections.js';
import cleanupTransformer from './transformers/patients-stryker-cleanup.js';
import corpTextMarkersTransformer, {
  STD_DRAFT_IMPORT, STD_REVIEW_IMPORT, STD_PAGES_IMPORT,
} from './transformers/corp-text-markers.js';
import { stdFragmentPath, stdFragmentPaths } from './std-pages.js';
import PRODUCT_XFS from './product-detail-xf.js';
import SLIDE_XFS from './product-detail-slide-xf.js';
import REVIEW_XFS from './review-pages-xf.js';
import dmImagesTransformer from './transformers/patients-stryker-dm-images.js';
import semanticTransformer from './transformers/long-page-detail-corp-semantic.js';
import { xfToFragmentPath, xfKey } from './xf-fragment-path.js';
import assertCorpSource from './corp-source.js';

const PAGE_TEMPLATE = {
  name: 'long-page-detail-corp-fragments',
  description: 'Shared Experience Fragments of the long-page-detail pages, imported as fragment documents (#469).',
  urls: [],
  blocks: [
    { name: 'video', instances: ['.c-standalone-video'] },
    { name: 'cards-corp-resources', instances: ['.c-resourcesanddownload'] },
  ],
};

const parsers = {
  video: videoParser,
  'cards-corp-resources': cardsCorpResourcesParser,
};

// last: the bracket text tags → Text style markers
// the semantic transformer last: no bracket syntax in the output (the review build: the Text style
// markers instead, the bracket tags → `:start-x:` … `:end:`)
const transformers = [
  longPageDetailSectionsTransformer, cleanupTransformer, dmImagesTransformer,
  STD_DRAFT_IMPORT ? corpTextMarkersTransformer : semanticTransformer,
];

function executeTransformers(hookName, element, payload) {
  const enhancedPayload = { ...payload, template: PAGE_TEMPLATE };
  transformers.forEach((fn) => {
    try {
      fn.call(null, hookName, element, enhancedPayload);
    } catch (e) {
      console.error(`Transformer failed at ${hookName}:`, e);
    }
  });
}

const text = (el) => (el ? el.textContent.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim() : '');

// www.stryker.com links to this site's own pages become root-relative EDS paths
function corpLink(href) {
  const m = (href || '').match(/^(?:https?:\/\/www\.stryker\.com)?(\/us\/en\/[^?#]*?)(index)?\.html([?#].*)?$/i);
  if (!m) return href;
  return `${m[1]}${m[3] || ''}`;
}

const isStandalone = (a) => !!(a.closest('.standalone-link') || a.querySelector('.standalone-link'));

function linkPara(document, a, standalone) {
  const p = document.createElement('p');
  const link = document.createElement('a');
  link.href = corpLink(a.getAttribute('href'));
  if (standalone) {
    const u = document.createElement('u');
    u.textContent = text(a);
    link.append(u);
  } else {
    link.textContent = text(a);
  }
  p.append(link);
  return p;
}

function sectionMetadata(document, style) {
  return WebImporter.Blocks.createBlock(document, { name: 'Section Metadata', cells: { style } });
}

/** "Connect with us": the H2, then each paragraph with its links. */
function buildConnect(document, src) {
  const out = [];
  const h2 = document.createElement('h2');
  h2.textContent = text(src.querySelector('h2'));
  out.push(h2);
  src.querySelectorAll('.c-rich-text-editor p').forEach((p) => {
    if (!text(p)) return;
    const np = document.createElement('p');
    p.childNodes.forEach((n) => {
      if (n.nodeName === 'A') {
        const a = document.createElement('a');
        a.href = corpLink(n.getAttribute('href'));
        a.textContent = text(n);
        np.append(a);
      } else {
        np.append(document.createTextNode(n.textContent.replace(/\u00a0/g, ' ')));
      }
    });
    const last = np.lastChild;
    if (last && last.nodeType === 3) last.textContent = last.textContent.replace(/\s+$/, '');
    out.push(np);
  });
  return out;
}

/**
 * Contact aside: the links in source order, a paragraph without a link (a group label,
 * e.g. "Endoscopy") as a Heading 4, the teal buttons as bold links (primary buttons).
 */
function buildContact(document, src) {
  const out = [];
  src.querySelectorAll('.c-rich-text-editor p, .buttonset a.btn').forEach((node) => {
    if (node.matches('a.btn')) {
      const p = document.createElement('p');
      const strong = document.createElement('strong');
      const a = document.createElement('a');
      a.href = corpLink(node.getAttribute('href'));
      a.textContent = text(node);
      strong.append(a);
      p.append(strong);
      out.push(p);
      return;
    }
    const a = node.querySelector('a[href]');
    if (a) out.push(linkPara(document, a, isStandalone(a)));
    else if (text(node)) {
      const h4 = document.createElement('h4');
      h4.textContent = text(node);
      out.push(h4);
    }
  });
  return out;
}

// the width stryker.com's video viewer asks Dynamic Media for a Virtual Learning Center video
// poster (the 10/12 column at 1440px), and the height of the video's own shape:
// `wid=1144&hei=715` for a 1152 x 720 video (measured on the VLC pages, as their posters
// were fixed on 2026-11-24); the shared video parser's fixed 909 x 511 is soft there
const VLC_POSTER_WIDTH = 1144;

/** The size of a Dynamic Media video set (its first rendition), or null. */
function videoSize(asset) {
  try {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', `https://media-assets.stryker.com/is/image/${asset}?req=set,json`, false);
    xhr.send();
    if (xhr.status !== 200) return null;
    const body = xhr.responseText;
    // a JSONP answer: /*jsonp*/s7jsonResponse({…},"");
    const json = body.slice(body.indexOf('(') + 1, body.lastIndexOf(')')).replace(/,\s*"[^"]*"\s*$/, '');
    const { item } = JSON.parse(json).set;
    const first = (Array.isArray(item) ? item : [item])
      .find((i) => i.v && Number(i.v.dx) && Number(i.v.dy));
    return first ? { width: Number(first.v.dx), height: Number(first.v.dy) } : null;
  } catch (e) {
    return null;
  }
}

/** Each video poster at the size stryker.com requests for it in the VLC column. */
function vlcPosters(main) {
  main.querySelectorAll('a[href*="poster="]').forEach((a) => {
    const href = a.getAttribute('href');
    const m = href.match(/poster=https:\/\/media-assets\.stryker\.com\/is\/image\/([^?]+)\?[^&]*&wid=909&hei=511/);
    if (!m) return;
    const size = videoSize(m[1]);
    if (!size) return;
    const height = Math.round((VLC_POSTER_WIDTH * size.height) / size.width);
    a.setAttribute('href', href.replace('&wid=909&hei=511', `&wid=${VLC_POSTER_WIDTH}&hei=${height}`));
  });
}

/* ---- step 3b fragment looks (2026-12-03, approved: reproduce stryker.com): the corporate
   responsibility commitments (F03) and the Mako global statistics (F07), as named variants of
   existing blocks (`Columns (pillars)`, `Statistics (icons)`). Keyed to these two XFs, so no
   other fragment or page changes. ---- */
const F03 = /\/corporate_responsibi\/overview\/our-corporate-responsibility-commitments\/master$/;
const F07 = /\/mako_smartrobotics_o\/global-statistics\/master$/;

const headOf = (table) => table.querySelector('tr');
const blockName = (table) => text(headOf(table)).toLowerCase();
function renameBlock(table, name) {
  headOf(table).firstElementChild.textContent = name;
}

/** the Section Metadata table of the section an element is in (null when it has none) */
function sectionMetadataOf(el) {
  for (let n = el.nextElementSibling; n && n.tagName !== 'HR'; n = n.nextElementSibling) {
    if (n.tagName === 'TABLE' && blockName(n) === 'section metadata') return n;
  }
  return null;
}

/**
 * F03: the photo tiles and the reporting lists (purple / teal / blue cells on stryker.com) as
 * `Columns (pillars)`; "Creating a better, healthier world" (a 3vw gold Futura bold Large
 * Headline, no box) as a bold Heading 3 in a `headline-box, center, gold-titles` section (the
 * page theme `large-headlines` sizes it, as on instruments new accounts)
 */
function correctF03(main, document) {
  [...main.querySelectorAll('table')].forEach((t) => {
    const name = blockName(t);
    if (!/^columns\b/.test(name)) return;
    const pillars = /^(stronger people|healthier planet|good business)/;
    const cells = [...t.querySelectorAll('tr:nth-child(2) > td')];
    if (cells.length === 3 && cells.every((c) => pillars.test(text(c).toLowerCase()) || pillars.test(text(c.querySelector('p:last-child, h2, h3, h4') || c).toLowerCase()))) {
      renameBlock(t, 'Columns (pillars)');
      // a list cell's title bar: Futura bold 17.5px on stryker.com, the corp Heading 4 size (a
      // fully Bold Heading 2 in a cell is the 35px display line)
      cells.forEach((c) => {
        const h2 = c.querySelector(':scope > h2:first-child');
        if (!h2) return;
        const h4 = document.createElement('h4');
        h4.append(...h2.childNodes);
        h2.replaceWith(h4);
      });
    }
  });
  [...main.querySelectorAll('p')].filter((p) => text(p) === 'Creating a better, healthier world').forEach((p) => {
    const h3 = document.createElement('h3');
    const strong = document.createElement('strong');
    strong.textContent = text(p);
    h3.append(strong);
    p.replaceWith(h3);
    const meta = sectionMetadataOf(h3);
    if (meta) {
      const cell = meta.querySelector('tr:nth-child(2) > td:last-child');
      if (cell) cell.textContent = 'headline-box, center, gold-titles';
    } else {
      h3.after(WebImporter.Blocks.createBlock(document, { name: 'Section Metadata', cells: { style: 'headline-box, center, gold-titles' } }));
    }
  });
  // the lead-in lines above the boxes (17.5px Egyptienne light, Bold words Futura bold): Heading 4
  // with its plain words in Italic, the corp 17.5px Egyptienne heading (approved 2026-12-03)
  const LEADS = /^(At Stryker, corporate responsibility is connected|Our corporate responsibility objective|Therefore, our approach to corporate responsibility)/;
  [...main.querySelectorAll('p')].filter((p) => !p.closest('table') && LEADS.test(text(p))).forEach((p) => {
    const h4 = document.createElement('h4');
    h4.append(...p.childNodes);
    [...h4.childNodes].forEach((n) => {
      if (n.nodeType !== 3 || !n.textContent.trim()) return;
      const em = document.createElement('em');
      n.before(em);
      em.append(n);
    });
    p.replaceWith(h4);
  });
}

// the Statistics colour keywords of the figures' colours (stryker.com inline colours)
const STAT_COLOURS = {
  '#4c7d7a': 'teal', '#1c5687': 'navy', '#85458a': 'purple', '#ffb500': 'gold', '#af6d04': 'dark-gold',
};
function hexColour(value) {
  const v = (value || '').trim().toLowerCase();
  const m = v.match(/^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/);
  return m ? `#${m.slice(1).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}` : v;
}

/**
 * F07: each building block with an icon (icon + a rich text: the figure in a 2.5em span, its
 * label in a 1.75em span, the description in an Egyptienne 1.25em span) as a row of
 * `Statistics (icons)`: colour | figure (the label in italic, on its own line when the source
 * breaks the line after the figure) | description | icon (the Dynamic Media image link)
 */
function statisticsF07(document, src) {
  const rows = [];
  src.querySelectorAll('.buildingblock').forEach((b) => {
    const img = b.querySelector('img');
    const p = b.querySelector('.c-rich-text-editor p');
    const figureSpan = p && p.querySelector('.fontsize-2-5em');
    if (!img || !figureSpan || !text(figureSpan)) return;
    const coloured = [...figureSpan.querySelectorAll('[style*="color"]')].filter((el) => text(el)).pop()
      || figureSpan.closest('[style*="color"]');
    const colour = STAT_COLOURS[hexColour(coloured && coloured.style.color)] || 'teal';
    const labelSpan = [...p.querySelectorAll('.fontsize-1-75em')].find((el) => text(el));
    const descSpan = p.querySelector('.urw-egyptienne');
    const value = document.createElement('div');
    const first = document.createElement('p');
    first.textContent = text(figureSpan);
    value.append(first);
    if (labelSpan) {
      const em = document.createElement('em');
      em.textContent = text(labelSpan);
      if (figureSpan.querySelector('br')) {
        const second = document.createElement('p');
        second.append(em);
        value.append(second);
      } else {
        first.append(document.createTextNode(' '), em);
      }
    }
    const desc = document.createElement('p');
    desc.textContent = text(descSpan);
    const a = document.createElement('a');
    a.href = img.getAttribute('src');
    a.textContent = img.getAttribute('alt') || img.getAttribute('src');
    rows.push([colour, value, desc, a]);
  });
  return rows.length ? WebImporter.Blocks.createBlock(document, { name: 'Statistics (icons)', cells: rows }) : null;
}

function findBlocksOnPage(document, template) {
  const pageBlocks = [];
  template.blocks.forEach((blockDef) => {
    blockDef.instances.forEach((selector) => {
      document.querySelectorAll(selector).forEach((element) => {
        pageBlocks.push({ name: blockDef.name, selector, element });
      });
    });
  });
  return pageBlocks;
}

// standardised pages build: fragment documents at their real place, news articles' in the std
// folder (std-pages.js)
if (STD_PAGES_IMPORT) setFragmentPathRule(stdFragmentPath);

// in review (staging build): whether an XF is one of a product page's (or a review page's);
// in the standardised pages build every XF is imported the standardised way
const isProductXf = (key) => STD_DRAFT_IMPORT
  && (STD_PAGES_IMPORT || Object.values(PRODUCT_XFS).some((xfs) => xfs.includes(key))
    || (STD_REVIEW_IMPORT && Object.values(REVIEW_XFS).some((xfs) => xfs.includes(key)))
    // a product page's slide XFs (its image or video, desktop and mobile)
    || Object.values(SLIDE_XFS).some((slides) => slides.some((pair) => pair.includes(key))));

export default {
  // before the importer's own cleanup, which drops empty paragraphs
  preprocess: ({ document, url, params }) => {
    // www.stryker.com pages only, never the patients site's (corp-source.js)
    assertCorpSource((params && params.originalURL) || url);
    keepHeadlineBlankLines(document);
    // in review, product XFs: rows with their text centred to the image (Columns valign-middle)
    if (STD_DRAFT_IMPORT && isProductXf(xfKey((params && params.originalURL) || url))) {
      markCentredRows(document);
    }
  },

  transform: (payload) => {
    const { document, url, params } = payload;
    const main = document.body;
    const key = xfKey(params.originalURL || url);
    // in review (staging build): an XF of a product page is imported with the product pages'
    // standardised rules (they read the source body's data-template) into the review folder
    const productXf = isProductXf(key);
    if (productXf) document.body.setAttribute('data-template', 'product-detail');
    const path = productXf ? reviewFragmentPath(key) : xfToFragmentPath(key);
    if (!path) throw new Error(`Not an Experience Fragment: ${key}`);
    const src = document.querySelector('.xf-content-height') || main;

    if (/\/contact_information\/(header|contact)\/master$/.test(key)) {
      const isHeader = /\/header\/master$/.test(key);
      // review build, product XFs: contact buttons as wide as stryker.com draws them, 3 per row
      // at 130px (Endoscopy, MOLLI; Sports Medicine 117px) rather than 4 at 98px (`buttons-3`):
      // the nearer of the two sizes, measured before the content is rebuilt
      const widths = STD_DRAFT_IMPORT && productXf && !isHeader
        ? [...src.querySelectorAll('a.btn')].map((a) => a.getBoundingClientRect().width).filter((w) => w > 0) : [];
      const wide = widths.length && widths.every((w) => w >= 114);
      const nodes = isHeader ? buildConnect(document, src) : buildContact(document, src);
      main.replaceChildren(...nodes, sectionMetadata(document, isHeader ? 'connect-band' : `contact-aside${wide ? ', buttons-3' : ''}`));
    } else if (!STD_DRAFT_IMPORT && F07.test(key) && statisticsF07(document, src)) {
      // (other builds, main #575: the Mako global statistics as Statistics (icons))
      main.replaceChildren(statisticsF07(document, src));
    } else {
      executeTransformers('beforeTransform', main, payload);
      findBlocksOnPage(document, PAGE_TEMPLATE).forEach((block) => {
        if (!block.element.parentNode) return;
        try {
          parsers[block.name](block.element, { document, url, params });
        } catch (e) {
          console.error(`Failed to parse ${block.name} (${block.selector}):`, e);
        }
      });
      executeTransformers('afterTransform', main, payload);
      // (other builds, main #575: the VLC video posters, the corporate responsibility commitments)
      if (!STD_DRAFT_IMPORT && /\/wright_meded_vlc\//.test(key)) vlcPosters(main);
      if (!STD_DRAFT_IMPORT && F03.test(key)) correctF03(main, document);
    }
    // links to site pages: their EDS paths (after the cleanup's .html rewrite)
    edsLinkPaths(main);
    WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
    // standardised pages build: the document where news articles read it (std folder) and where
    // other pages do (its real place), both for an XF both kinds of page place (std-pages.js)
    const paths = STD_PAGES_IMPORT ? stdFragmentPaths(key) : [path];
    return paths.map((p, i) => ({
      element: i ? main.cloneNode(true) : main,
      path: p,
      report: { title: p, template: PAGE_TEMPLATE.name, xf: key },
    }));
  },
};
