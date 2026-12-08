/* global WebImporter */
// import-corp-pages: the import of www.stryker.com pages — long-page-detail pages (template
// long-page-detail-corp, #469) and, in the review build (STD_DRAFT), product and procedure pages
// (templates product-detail and procedure-detail-corp: transformers/corp-text-markers.js
// stdProductPage). Their fragments: import-corp-fragments.js.
// www.stryker.com long-page-detail pages → template long-page-detail-corp (#469).
// Plan: .migration/plans/long-page-detail.md. All 5 groups: Virtual Learning Center
// videos, video detail pages, text articles, medical-education pages, landing pages.

// PARSER IMPORTS
import videoParser from './parsers/video.js';
import cardsCorpResourcesParser from './parsers/cards-corp-resources.js';
import cardsCorpTeaserParser from './parsers/cards-corp-teaser.js';
import heroFullWidthImageParser from './parsers/hero-full-width-image.js';
import heroImageSlideParser from './parsers/hero-image-slide.js';
// TRANSFORMER IMPORTS
import longPageDetailSectionsTransformer, {
  keepHeadlineBlankLines, blankLineSpacers, edsLinkPaths, markCentredRows, slideFragments,
  dropEmptySections, markBandGaps, markPlainBoldCells,
} from './transformers/long-page-detail-corp-sections.js';
import cleanupTransformer from './transformers/patients-stryker-cleanup.js';
import corpTextMarkersTransformer, { STD_DRAFT_IMPORT, STD_REVIEW_IMPORT, stdProductPage } from './transformers/corp-text-markers.js';
import REVIEW_XFS from './review-pages-xf.js';
import { procareUnit } from './procare-tile.js';
import dmImagesTransformer from './transformers/patients-stryker-dm-images.js';
import { writeGoldPageHeroesBoldItalic } from './transformers/long-page-detail-corp-components.js';
import assertCorpSource from './corp-source.js';

// gold page-hero titles as Bold + Italic, as this import has written them since #550
writeGoldPageHeroesBoldItalic();

// PAGE TEMPLATE CONFIGURATION - Embedded from page-templates.json
const PAGE_TEMPLATE = {
  name: 'long-page-detail-corp',
  description: 'www.stryker.com long-page-detail pages (#469): H1 title; Virtual Learning Center video section (underlined H2 title, Video block, H3 description, Cards Corp (resources) downloads) or a shared Experience Fragment as a Fragment block; video detail pages (Video + caption); text articles; medical-education and landing pages (source column rows as Columns, local navigation as Local Nav, full-width image hero / carousel as Hero Corp (image-slide), Marketo Form with the contact-aside Fragment); small print and document code as a `disclaimer` section; `published` with `last-updated: false` (the corp Last Updated line is not shown for now).',
  urls: [
    'https://www.stryker.com/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/clinical-corner-series--dr--brent-morris.html',
    'https://www.stryker.com/us/en/training-and-education/medical-and-surgical-equipment--/emergency-care/emergency-care/video/lifepak-cr2-aed.html',
    'https://www.stryker.com/us/en/training-and-education/medical-and-surgical-equipment--/surgical/learn/smoke-evacuation--a-review-of-the-standards131.html',
  ],
  blocks: [
    { name: 'video', instances: ['.c-standalone-video'] },
    { name: 'cards-corp-resources', instances: ['.c-resourcesanddownload'] },
    { name: 'cards-corp-teaser', instances: ['.c-customizeable'] },
    { name: 'hero-full-width-image', instances: ['.fullWidthImageHero'] },
    { name: 'hero-image-slide', instances: ['.c-autocarousel'] },
  ],
};

// PARSER REGISTRY
const parsers = {
  video: videoParser,
  'cards-corp-resources': cardsCorpResourcesParser,
  'cards-corp-teaser': cardsCorpTeaserParser,
  'hero-full-width-image': heroFullWidthImageParser,
  'hero-image-slide': heroImageSlideParser,
};

// TRANSFORMER REGISTRY — the sections transformer rebuilds the body first; the shared
// cleanup (link rewrite) and DM image rewrite run after it.
const transformers = [
  longPageDetailSectionsTransformer,
  cleanupTransformer,
  dmImagesTransformer,
  // last: the bracket text tags → Text style markers
  corpTextMarkersTransformer,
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
    // whatever stryker.com's template for them, so they import as the product pages do
    if (STD_REVIEW_IMPORT && REVIEW_XFS[new URL(params.originalURL).pathname]) {
      // …a stryker.com procedure page gets the corp procedure template (Complex Instability:
      // procedure-detail on stryker.com → procedure-detail-corp, laid out as the product pages)
      if (document.body.getAttribute('data-template') === 'procedure-detail') {
        document.documentElement.setAttribute('data-std-template', 'procedure-detail-corp');
      }
      document.body.setAttribute('data-template', 'product-detail');
    }
    // in review, product pages: rows with their text centred to the image (Columns valign-middle)
    if (stdProductPage(document)) markCentredRows(document);
    // …and the space below each band, as a spacer step
    if (stdProductPage(document)) markBandGaps(document);
    // …and a cell's plain-bold paragraph (a caption) keeps the body font
    if (stdProductPage(document)) markPlainBoldCells(document);
    keepHeadlineBlankLines(document);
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
    const procare = stdProductPage(document) ? procareUnit(document) : '';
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
    main.appendChild(document.createElement('hr'));
    const meta = WebImporter.Blocks.getMetadata(document);
    if (meta.Title) meta.Title = meta.Title.replace(/\s*\|\s*Stryker\s*$/i, '');
    const keywords = document.querySelector('meta[name="keywords" i]')?.getAttribute('content')?.trim();
    if (keywords) meta.Keywords = keywords;
    meta.site = 'corp';
    // review build: a stryker.com product page is a product-detail page
    meta.template = stdProductPage(document)
      ? document.documentElement.getAttribute('data-std-template') || 'product-detail'
      : PAGE_TEMPLATE.name;
    if (hcp) meta['hcp-banner'] = 'true';
    if (procare) meta.procare = procare;
    // the Last Updated line is not shown for now (`show` turns it on, scripts/corp.js)
    if (published) {
      meta.published = published;
      meta['last-updated'] = 'false';
    }
    const unresolvedXfs = main.getAttribute('data-xf-unresolved');
    main.removeAttribute('data-xf-unresolved');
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
        ...(slideReport ? { 'slide-xfs': slideReport } : {}),
      },
    }];
  },
};
