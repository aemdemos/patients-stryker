/* global WebImporter */
// import-corp-pages: the import of www.stryker.com pages — long-page-detail pages (template
// long-page-detail-corp, #469) and, in the review build (STD_DRAFT), product and procedure pages
// (templates product-detail and procedure-detail-corp: transformers/corp-text-markers.js
// stdProductPage). Their fragments: import-corp-fragments.js.
// www.stryker.com long-page-detail pages → template long-page-detail-corp (#469).
// Plan: .migration/plans/long-page-detail.md. All 5 groups: Virtual Learning Center
// videos, video detail pages, text articles, medical-education pages, landing pages.

// PARSER IMPORTS
import CATEGORIES from '../../templates/product-detail/categories.js';
import videoParser from './parsers/video.js';
import cardsCorpResourcesParser from './parsers/cards-corp-resources.js';
import cardsCorpTeaserParser from './parsers/cards-corp-teaser.js';
// (the hero parsers: the review build only; other builds make the heroes in the sections
// transformer, as main's long-page-detail import)
import heroFullWidthImageParser from './parsers/hero-full-width-image.js';
import heroImageSlideParser from './parsers/hero-image-slide.js';
// TRANSFORMER IMPORTS
import longPageDetailSectionsTransformer, {
  keepHeadlineBlankLines, blankLineSpacers, edsLinkPaths, markBlankBeforeButtons, markCentredRows,
  slideFragments, dropEmptySections, markBandGaps, markPlainBoldCells, markHairlineBoxes,
  setFragmentPathRule,
} from './transformers/long-page-detail-corp-sections.js';
import cleanupTransformer from './transformers/patients-stryker-cleanup.js';
import corpTextMarkersTransformer, {
  STD_DRAFT_IMPORT, STD_REVIEW_IMPORT, STD_PAGES_IMPORT, stdProductPage,
} from './transformers/corp-text-markers.js';
import REVIEW_XFS from './review-pages-xf.js';
import {
  stdPageEntry, stdFragmentPath, setStdPage, stdTemplate,
} from './std-pages.js';
import { procareUnit } from './procare-tile.js';
import {
  markStripes, markButtonTops, fullWidthHeroSlides, longTextHeroes,
} from './hero-corp-std-import.js';
import dmImagesTransformer from './transformers/patients-stryker-dm-images.js';
import semanticTransformer from './transformers/long-page-detail-corp-semantic.js';
import pageCorrectionsTransformer from './transformers/corp-page-corrections.js';
import assertCorpSource from './corp-source.js';

// PAGE TEMPLATE CONFIGURATION - Embedded from page-templates.json
const PAGE_TEMPLATE = {
  name: 'long-page-detail-corp',
  description: 'www.stryker.com long-page-detail pages (#469): H1 title; Virtual Learning Center video section (underlined H2 title, Video block, H3 description, Cards Corp (resources) downloads) or a shared Experience Fragment as a Fragment block; video detail pages (Video + caption); text articles; medical-education and landing pages (source column rows as Columns, local navigation as Local Nav Corp, single-slide carousel as Hero Corp (the slide), .pDiv / full-width image hero as Hero Corp (banner), their layout as Section Metadata properties, Marketo Form with the contact-aside Fragment); small print and document code as a `disclaimer` section; `published` with `last-updated: false` (the corp Last Updated line is not shown for now).',
  urls: [
    'https://www.stryker.com/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/clinical-corner-series--dr--brent-morris.html',
    'https://www.stryker.com/us/en/training-and-education/medical-and-surgical-equipment--/emergency-care/emergency-care/video/lifepak-cr2-aed.html',
    'https://www.stryker.com/us/en/training-and-education/medical-and-surgical-equipment--/surgical/learn/smoke-evacuation--a-review-of-the-standards131.html',
  ],
  blocks: [
    { name: 'video', instances: ['.c-standalone-video'] },
    { name: 'cards-corp-resources', instances: ['.c-resourcesanddownload'] },
    { name: 'cards-corp-teaser', instances: ['.c-customizeable'] },
    // review build: the heroes by their parsers
    ...(STD_DRAFT_IMPORT ? [
      { name: 'hero-full-width-image', instances: ['.fullWidthImageHero', '.fullWidthImage[data-std-fw-hero]'] },
      { name: 'hero-image-slide', instances: ['.c-autocarousel'] },
    ] : []),
  ],
};

// PARSER REGISTRY
const parsers = {
  video: videoParser,
  'cards-corp-resources': cardsCorpResourcesParser,
  'cards-corp-teaser': cardsCorpTeaserParser,
  ...(STD_DRAFT_IMPORT ? {
    'hero-full-width-image': heroFullWidthImageParser,
    'hero-image-slide': heroImageSlideParser,
  } : {}),
};

// TRANSFORMER REGISTRY — the sections transformer rebuilds the body first; the shared
// cleanup (link rewrite) and DM image rewrite run after it; the semantic transformer last
// turns the structure transformers' intermediate size / font / colour tags into semantic
// markup (no bracket syntax in the output); the page corrections (each page as reviewed in DA)
// run after everything else. The review build instead ends with the Text style markers (the
// bracket tags → `:start-x:` … `:end:`), on its draft pages (no page corrections).
const correctionTransformers = [pageCorrectionsTransformer];

// slide XFs whose own URL stryker.com no longer serves (404, checked December 17, 2026): Copilot's
// "Introducing Copilot" carousel, NPseal's "Portable healing" carousel
const GONE_SLIDE_XFS = [
  '/content/experience-fragments/stryker/neurosurgical/en/products/copilot/copilot-carousel/master',
  '/content/experience-fragments/stryker/orthopaedic-instruments/en/products/npseal/portable-healing-carousel/master',
];
// standardised pages build: share images that aren't on Dynamic Media, as a web copy in the
// document (stryker.com page path → the copy, in the page's media folder in DA, where it is
// uploaded with the page; the local copy is content/<that path>)
const SHARE_IMAGE_COPIES = {
  '/us/en/spine/products/cranial-guidance-software.html': 'https://content.da.live/strykerenterprise/stryker-com/us/en/spine/products/media/cranial-guidance-software-share.jpg',
  '/us/en/nse/products/qosmic-led-headlight.html': 'https://content.da.live/strykerenterprise/stryker-com/us/en/nse/products/media/qosmic-led-headlight-share.jpg',
  '/us/en/communications/products/connected-or-ip.html': 'https://content.da.live/strykerenterprise/stryker-com/us/en/communications/products/media/connected-or-ip-share.jpg',
  '/us/en/ent/products/reinforced-anesthesia-needle.html': 'https://content.da.live/strykerenterprise/stryker-com/us/en/ent/products/media/reinforced-anesthesia-needle-share.jpg',
  '/us/en/neurovascular/products/axs-lift.html': 'https://content.da.live/strykerenterprise/stryker-com/us/en/neurovascular/products/media/axs-lift-share.jpg',
  '/us/en/trauma-and-extremities/products/swanson.html': 'https://content.da.live/strykerenterprise/stryker-com/us/en/trauma-and-extremities/products/media/swanson-share.jpg',
};
// standardised pages build: fragment documents at their real place (std-pages.js)
if (STD_PAGES_IMPORT) setFragmentPathRule(stdFragmentPath);

const transformers = STD_DRAFT_IMPORT ? [
  longPageDetailSectionsTransformer,
  cleanupTransformer,
  dmImagesTransformer,
  corpTextMarkersTransformer,
] : [
  longPageDetailSectionsTransformer,
  cleanupTransformer,
  dmImagesTransformer,
  semanticTransformer,
  ...correctionTransformers,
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

/**
 * The page date as `published` (YYYY-MM-DD): the source's hidden published date
 * (#hiddenPublishedDate, MM/DD/YYYY), which also drives its "Last Updated" line;
 * otherwise the month of the "Last Updated" line (YYYY-MM).
 */
function publishedDate(document) {
  const value = document.querySelector('#hiddenPublishedDate')?.getAttribute('value') || '';
  const m = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`;
  const updated = document.body.textContent.match(/Last Updated\s+([A-Za-z]+)\/(\d{4})/);
  if (!updated) return '';
  const month = new Date(`${updated[1]} 1, 2000`).getMonth() + 1;
  return `${updated[2]}-${String(month).padStart(2, '0')}`;
}

export default {
  // before the importer's own cleanup, which drops empty paragraphs
  preprocess: ({ document, params }) => {
    // www.stryker.com pages only, never the patients site's (corp-source.js)
    assertCorpSource(params.originalURL);
    // review run (STD_REVIEW_PAGES): the chosen pages (review-pages-xf.js) are product pages,
    // whatever stryker.com's template for them, so they import as the product pages do; the
    // standardised pages build (STD_PAGES, std-pages.js) imports every page with the same
    // standardised rules, with the page's XFs and slide XFs from the export, but keeps its own
    // kind of page: stryker.com's template name (std-pages.js stdTemplate: `-corp` where the
    // patients site uses the name, news articles news-detail-std)
    const sourcePath = new URL(params.originalURL).pathname;
    if (STD_PAGES_IMPORT) {
      const entry = stdPageEntry(sourcePath);
      const sourceTemplate = (entry && entry.template) || document.body.getAttribute('data-template');
      document.documentElement.setAttribute('data-std-source-template', sourceTemplate || '');
      // a news article links its fragments in the std folder, every other page at their real place
      setStdPage(sourceTemplate);
      if (entry) {
        document.documentElement.setAttribute('data-std-page-xfs', JSON.stringify(entry.xfs));
        // (not the slide XFs stryker.com no longer serves: their URL answers 404, the content
        // lives only in the page, whose carousel then imports as it is)
        const slides = (entry.slides || []).filter((pair) => !pair || !GONE_SLIDE_XFS.includes(pair[0]));
        document.documentElement.setAttribute('data-std-page-slides', JSON.stringify(slides));
      }
    }
    if (STD_PAGES_IMPORT || (STD_REVIEW_IMPORT && REVIEW_XFS[sourcePath])) {
      // …a stryker.com procedure page gets the corp procedure template (Complex Instability:
      // procedure-detail on stryker.com → procedure-detail-corp, laid out as the product pages)
      if (document.body.getAttribute('data-template') === 'procedure-detail') {
        document.documentElement.setAttribute('data-std-template', 'procedure-detail-corp');
      }
      // …a stryker.com news article keeps its date line ("26-Aug-2021", .c-publish-date): the
      // `first-published` metadata (YYYY-MM-DD) as the news import writes it, shown by the
      // product template on review pages (product-detail.js)
      const date = document.body.getAttribute('data-template') === 'news-detail'
        && (document.querySelector('.c-publish-date h5')?.textContent || '').trim();
      const m = date && date.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
      const month = m ? 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[2].toLowerCase()) / 3 + 1 : 0;
      if (month >= 1 && Number.isInteger(month)) {
        document.documentElement.setAttribute('data-std-first-published', `${m[3]}-${String(month).padStart(2, '0')}-${m[1].padStart(2, '0')}`);
        // …shown or hidden as on stryker.com (`publish-date`: its date widget's h5.hide, e.g.
        // the interventional spine APP blogs, templates/news-detail/news-detail.js)
        const hidden = document.querySelector('.c-publish-date h5').classList.contains('hide');
        document.documentElement.setAttribute('data-std-publish-date', hidden ? 'false' : 'true');
      }
      // …and the standardised news template (its reading width; templates/news-detail-std), not
      // the news-detail template the existing news pages use
      if (document.body.getAttribute('data-template') === 'news-detail') {
        document.documentElement.setAttribute('data-std-template', 'news-detail-std');
        // …at the reading width (the template's default), or the page width (`full-width`
        // theme) when stryker.com lays the article out across the page (A humbling exchange, the
        // DE&I summit article: 1410px); its centred 8/12 and 10/12 articles keep the reading width
        // (where its text and images are drawn: a centred heading's component spans the page)
        const parts = [];
        [...document.querySelectorAll('.c-rich-text-editor, .c-largeheadline, .c-standalone-image, .c-curatedcta')]
          .filter((el) => !el.closest('.c-autocarousel, .c-full-bleed-panel, header, footer, .g-header, .g-footer, .c-disclaimer'))
          .forEach((el) => {
            el.querySelectorAll('img').forEach((img) => parts.push(img.getBoundingClientRect()));
            const walker = document.createTreeWalker(el, 4);
            for (let t = walker.nextNode(); t; t = walker.nextNode()) {
              if (t.nodeValue.trim()) {
                const range = document.createRange();
                range.selectNodeContents(t);
                parts.push(range.getBoundingClientRect());
              }
            }
          });
        const shown = parts.filter((r) => r.width > 0 && r.width < 1430);
        const view = document.documentElement.clientWidth || 1440;
        const span = shown.length
          ? Math.max(...shown.map((r) => r.right)) - Math.min(...shown.map((r) => r.left)) : 0;
        // (full width only for an article across the whole page, 1300px or more of its 1410px;
        // a 10/12 one, A winning spirit, keeps the reading width: its photos 283px, 322px on
        // stryker.com, would be 440px)
        if (span >= Math.min(view, 1410) * 0.92) {
          document.documentElement.setAttribute('data-std-theme', 'full-width');
        }
      }
      // the standardised pages build: the page's own template (written as `template`)
      if (STD_PAGES_IMPORT) {
        document.documentElement.setAttribute('data-std-template', stdTemplate(document.documentElement.getAttribute('data-std-source-template'), sourcePath));
      }
      // the standardised rules (blocks, options, Text styles) are read off this mark, for every
      // kind of page; the template written is data-std-template's
      document.body.setAttribute('data-template', 'product-detail');
    }
    // standardised pages build: a full-width image hero is a one-slide carousel's slide
    if (STD_PAGES_IMPORT && stdProductPage(document)) fullWidthHeroSlides(document);
    // …and a long-text hero a two-column row
    if (STD_PAGES_IMPORT && stdProductPage(document)) longTextHeroes(document);
    // in review, product pages: the stripe band under a carousel, read by the hero parser
    if (stdProductPage(document)) markStripes(document);
    // …and where a slide's lone button sits
    if (stdProductPage(document)) markButtonTops(document);
    // …and the bands stryker.com draws inside the page container, not across the window (MOLLI's
    // light grey panels in a full-width column row): a box at the content width
    if (stdProductPage(document)) {
      document.querySelectorAll('.c-full-bleed-panel').forEach((panel) => {
        if (panel.parentElement.closest('.container')) panel.setAttribute('data-std-contained', '');
      });
    }
    // in review, product pages: rows with their text centred to the image (Columns valign-middle)
    if (stdProductPage(document)) markCentredRows(document);
    // …and the space below each band, as a spacer step
    if (stdProductPage(document)) markBandGaps(document);
    // …and a cell's plain-bold paragraph (a caption) keeps the body font
    if (stdProductPage(document)) markPlainBoldCells(document);
    // …and an empty grey box drawn as a hairline (ProCuity "Product highlights") is a separator
    if (stdProductPage(document)) markHairlineBoxes(document);
    keepHeadlineBlankLines(document);
    // (the button marker first: the blank-line spacers rebuild the texts it reads; not in the
    // review build)
    if (!STD_DRAFT_IMPORT) markBlankBeforeButtons(document);
    blankLineSpacers(document, params.originalURL);
  },

  transform: (payload) => {
    const { document, url, params } = payload;
    const main = document.body;
    // read before the cleanup removes the header: the "Information for healthcare
    // professionals" band (.g-hcpbanner) and the page date
    const hcp = !!document.querySelector('.g-hcpbanner');
    // in review, product pages: the template's ProCare tile is page metadata (`procare: <unit>`,
    // procare-tile.js); the tile itself is the unit's shared fragment (import-procare-tile.js)
    // (standardised pages build: product pages only, the tile is the product template's)
    const productPage = !STD_PAGES_IMPORT || document.documentElement.getAttribute('data-std-source-template') === 'product-detail';
    const procare = stdProductPage(document) && productPage ? procareUnit(document, params.originalURL) : '';
    const published = publishedDate(document);

    // 1. beforeTransform: rebuild the page content, strip chrome
    executeTransformers('beforeTransform', main, payload);

    // 2. block parsers
    const pageBlocks = findBlocksOnPage(document, PAGE_TEMPLATE);
    pageBlocks.forEach((block) => {
      if (!block.element.parentNode) return;
      const parser = parsers[block.name];
      if (!parser) return;
      try {
        parser(block.element, { document, url, params });
      } catch (e) {
        console.error(`Failed to parse ${block.name} (${block.selector}):`, e);
      }
    });

    // 3. afterTransform: links, DM images, final cleanup
    executeTransformers('afterTransform', main, payload);
    // in review, product pages: the slides' media as links to their XF fragments
    const slideReport = STD_DRAFT_IMPORT && stdProductPage(document)
      ? slideFragments(main, document, new URL(params.originalURL).pathname) : '';
    // in review, product pages: no empty sections (two section breaks in a row are one)
    if (stdProductPage(document)) dropEmptySections(main);
    // links to site pages: their EDS paths (after the cleanup's .html rewrite)
    edsLinkPaths(main);

    // 4. metadata. `site: corp` and the " | Stryker" title suffix come from the corp bulk
    // metadata; site + template are repeated on the page so it renders the same anywhere.
    // a page theme the semantic transformer chose (e.g. `thank-you-large`)
    const semanticTheme = main.getAttribute('data-semantic-theme');
    main.removeAttribute('data-semantic-theme');
    main.appendChild(document.createElement('hr'));
    const meta = WebImporter.Blocks.getMetadata(document);
    if (meta.Title) meta.Title = meta.Title.replace(/\s*\|\s*Stryker\s*$/i, '');
    // standardised pages build: the share image (og:image, a stryker.com DAM thumbnail) as its
    // Dynamic Media address, the same file name in the stryker Scene7 catalogue
    // (…/images/Thumbnail_IsolibriumSurface.jpg → media-assets.stryker.com/is/image/stryker/
    // Thumbnail_IsolibriumSurface), so every image of the page is a Dynamic Media link and the
    // document holds no copied image
    if (STD_PAGES_IMPORT) {
      const og = document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '';
      // (a Photoshop or TIFF original too: Dynamic Media serves it as an image, XeroGel)
      const dam = og.match(/^https?:\/\/www\.stryker\.com\/content\/dam\/.*\/([^/?#]+)\.(?:jpe?g|png|gif|webp|psd|tiff?)$/i);
      if (dam) meta.Image = `https://media-assets.stryker.com/is/image/stryker/${dam[1]}`;
      // a share image that isn't on Dynamic Media (the user chose, 2026-12-16): a web copy of
      // stryker.com's file in the document (Cranial Guidance Software's is a 6.4 MB CMYK .psd;
      // the copy is a 1200px JPEG converted from it, in the page's media folder)
      const copy = SHARE_IMAGE_COPIES[new URL(params.originalURL).pathname];
      if (copy) {
        const img = document.createElement('img');
        img.setAttribute('src', copy);
        img.setAttribute('alt', meta.Title || '');
        meta.Image = img;
      }
    }
    const keywords = document.querySelector('meta[name="keywords" i]')?.getAttribute('content')?.trim();
    if (keywords) meta.Keywords = keywords;
    meta.site = 'corp';
    // review build: a stryker.com product page is a product-detail page; the standardised pages
    // build: the page's own EDS template (preprocess)
    meta.template = stdProductPage(document)
      ? document.documentElement.getAttribute('data-std-template') || 'product-detail'
      : PAGE_TEMPLATE.name;
    // (other builds) no source description: EDS writes one from the first paragraph of 10+
    // words; when that is a link alone (a video / asset link named after its file, e.g.
    // endoscopy plastic surgery "Dr_David_Weintritt_The_Ergonomics_and_Utility_of_SPY-PHI"),
    // the description is the first text paragraph of 10+ words instead, as EDS gives the
    // sibling pages
    // (other builds, main #575) an empty (or missing) stryker.com description stays empty: an
    // empty Description row publishes <meta name="description" content="">, as stryker.com's
    // <meta name="description"/>, instead of the one EDS writes from the first paragraph
    // (the standardised pages build too: the page's real description, empty when stryker.com's is)
    if (!meta.Description && (!STD_DRAFT_IMPORT || STD_PAGES_IMPORT)) {
      const { Title, ...rest } = meta;
      Object.keys(meta).forEach((key) => delete meta[key]);
      Object.assign(meta, Title === undefined ? {} : { Title }, { Description: '' }, rest);
    }
    if (semanticTheme) meta.theme = semanticTheme;
    if (hcp) meta['hcp-banner'] = 'true';
    if (procare) meta.procare = procare;
    // review run, news articles: the page width theme (preprocess)
    const stdTheme = document.documentElement.getAttribute('data-std-theme');
    if (stdTheme) meta.theme = stdTheme;
    // review run, news articles: their date line (preprocess)
    const firstPublished = document.documentElement.getAttribute('data-std-first-published');
    if (firstPublished) meta['first-published'] = firstPublished;
    const publishDate = document.documentElement.getAttribute('data-std-publish-date');
    if (publishDate) meta['publish-date'] = publishDate;
    // standardised pages build: the page switches on the standardised look (scripts/corp.js)
    if (STD_PAGES_IMPORT) meta.standardised = 'true';
    // standardised pages build: the page's tags as the customer's AEM export has them (cq:tags,
    // std-pages-xf.js), comma-separated as the news pages' `tags` row; the stryker.com grids find
    // pages by them (query index)
    if (STD_PAGES_IMPORT) {
      const entry = stdPageEntry(new URL(params.originalURL).pathname);
      if (entry && entry.tags && entry.tags.length) {
        // the category tags in the order stryker.com lists the page's Related categories
        // (productSummary: data-std-category-order); the other tags keep their places
        const order = (document.documentElement.getAttribute('data-std-category-order') || '').split('|').filter(Boolean);
        const rank = (tag) => (CATEGORIES[tag] ? order.indexOf(CATEGORIES[tag].link) : -1);
        const ranked = entry.tags.filter((tag) => rank(tag) >= 0).sort((x, y) => rank(x) - rank(y));
        const queue = [...ranked];
        const tags = entry.tags.map((tag) => (rank(tag) >= 0 ? queue.shift() : tag));
        meta.tags = tags.join(', ');
        // (the template then lists them in that order, not the broader ones first)
        if (ranked.length) meta['Related categories'] = 'tag order';
      }
      // the product summary row's right half (long-page-detail-corp-sections.js productSummary,
      // templates/product-detail): the Contact button's link, and `off` when stryker.com shows
      // no Related categories on the page
      const contact = document.documentElement.getAttribute('data-std-contact');
      if (contact) meta.Contact = contact;
      if (document.documentElement.getAttribute('data-std-categories') === 'off') {
        meta['Related categories'] = meta['Related categories'] ? 'off, tag order' : 'off';
      }
    }
    // the Last Updated line is not shown for now (`show` turns it on, scripts/corp.js)
    if (published) {
      meta.published = published;
      meta['last-updated'] = 'false';
    }
    const unresolvedXfs = main.getAttribute('data-xf-unresolved');
    main.removeAttribute('data-xf-unresolved');
    const semanticWarnings = main.getAttribute('data-semantic-warn');
    main.removeAttribute('data-semantic-warn');
    main.append(WebImporter.Blocks.getMetadataBlock(document, meta));
    WebImporter.rules.transformBackgroundImages(main, document);
    WebImporter.rules.adjustImageUrls(main, url, params.originalURL);

    const rawPath = new URL(params.originalURL).pathname
      .replace(/\/$/, '')
      .replace(/\.html?$/, '');
    const path = WebImporter.FileUtils.sanitizePath(rawPath === '' ? '/index' : rawPath);

    return [{
      element: main,
      path,
      report: {
        title: document.title,
        template: PAGE_TEMPLATE.name,
        blocks: pageBlocks.map((b) => b.name),
        ...(unresolvedXfs ? { 'xf-unresolved': unresolvedXfs } : {}),
        ...(semanticWarnings ? { 'semantic-warnings': semanticWarnings } : {}),
        ...(slideReport ? { 'slide-xfs': slideReport } : {}),
      },
    }];
  },
};
