/* eslint-disable */
/* global WebImporter */

// PARSER IMPORTS
import heroImageSlideParser from './parsers/hero-image-slide.js';
import cardsCorpTeaserParser from './parsers/cards-corp-teaser.js';
import cardsCorpResourcesParser from './parsers/cards-corp-resources.js';
import videoParser from './parsers/video.js';
import marketoFormParser from './parsers/news-detail/marketo-form.js';

// TRANSFORMER IMPORTS
import representativeNormaliseTransformer from './transformers/news-representative-normalise.js';
import newsDetailSectionsTransformer from './transformers/news-detail-sections.js';
import cleanupTransformer from './transformers/patients-stryker-cleanup.js';
import corpTextMarkersTransformer, { STD_DRAFT_IMPORT } from './transformers/corp-text-markers.js';
import dmImagesTransformer from './transformers/patients-stryker-dm-images.js';
import pageCorrectionsTransformer from './transformers/corp-page-corrections.js';

// PAGE TEMPLATE CONFIGURATION - Embedded from page-templates.json
const PAGE_TEMPLATE = {
  name: 'news-detail',
  description: 'www.stryker.com news feature articles (/us/en/about/news/YEAR/features/). Title section (H1 only when the source has one, H5 publish date); lead media: single-slide autocarousel as Hero Corp (image-slide) with the source headline position/size as variant options, or a standalone image; article sections (rich text, images, Video block) in the 66.66% centred column (template CSS); centred rich text + gold curated CTA as a `center` section; references and document code as a small-print `disclaimer` section; `published` metadata drives the corp Last Updated line.',
  urls: [
    'https://www.stryker.com/us/en/about/news/2022/features/this-surgical-icu-team-is-bound-by-unspeakable-trauma-and-miracu.html',
    'https://www.stryker.com/us/en/about/news/2026/features/stryker-releases-2025-comprehensive-report.html',
    'https://www.stryker.com/us/en/smart-care/news/building-a-connected-smart-hospital.html',
    'https://www.stryker.com/us/en/about/news/2026/avs-now-part-of-stryker-enrolls-first-patient-in-first-in-human-coronary-intravascular-lithotripsy-study.html',
    'https://www.stryker.com/us/en/about/news/2026/stryker-introduces-first-of-its-kind-fda-authorized-surgical-application-for-apple-vision-pro-with-hip-arthroscopy-case.html',
    'https://www.stryker.com/us/en/about/news/2026/stryker-signs-definitive-agreement-to-acquire-zurimed-to-enhance.html',
    'https://www.stryker.com/us/en/about/news/2026/stryker-expands-mako-robotics-portfolio.html',
    'https://www.stryker.com/us/en/about/news/2026/stryker-introduces-mako-handheld-robotics-mako-rps.html',
    'https://www.stryker.com/us/en/about/news/2026/stryker-showcases-prophecy-surgical-planning-for-incompass-at-aofas.html',
    'https://www.stryker.com/us/en/about/news/2022/stryker-launches-the-connected-power-pro-2-powered-ambulance-cot.html',
    'https://www.stryker.com/us/en/about/news/2022/stryker-strengthens-its-r-d-capabilities-with-advanced-global-te.html',
    'https://www.stryker.com/us/en/about/news/2025/stryker-names-spencer-stiles-president-and-chief-operating-officer.html',
    'https://www.stryker.com/us/en/about/news/2026/stryker-cmr-surgical-announce-strategic-alliance-advance-robotic-assisted-surgery.html',
    'https://www.stryker.com/us/en/about/news/2026/stryker-partners-professional-golfer-shane-lowry-caregiver-journey.html',
    'https://www.stryker.com/us/en/about/news/2022/stryker-launches-new-gamma4-hip-fracture-nailing-system.html',
    'https://www.stryker.com/us/en/about/news/2022/stryker-launches-q-guidance-system-with-spine-guidance-software.html',
    'https://www.stryker.com/us/en/about/news/2025/stryker-launches-steri-shield-8-personal-protection-system.html',
    'https://www.stryker.com/us/en/about/news/2020/stryker-launches-industry-s-first-completely-wireless-hospital-b.html',
    'https://www.stryker.com/us/en/about/news/2023/a-clearer-vision-of-surgery-stryker-releases-its-next-generation-of-advanced-surgical-cameras.html',
    'https://www.stryker.com/us/en/about/news/2025/stryker-receives-fda-clearance-for-optablate-bvn-ablation-system.html',
    'https://www.stryker.com/us/en/about/news/2020/stryker-s-neuroform-atlas--stent-system-granted-an-expanded-indi.html',
    'https://www.stryker.com/us/en/about/news/2023/stryker-launches-prostep--mis-lapidus--a-new-minimally-invasive-.html',
    'https://www.stryker.com/us/en/about/news/2024/features/how-augmented-reality-can-help-care-teams-plan--design-and-const.html',
    'https://www.stryker.com/us/en/sage/news/2022/sage-launches-new-multi-position-mats-to-help-or-nurses-safely-t.html',
    'https://www.stryker.com/us/en/sage/news/2022/sea-promotes-social-responsibility-with-tree-planting-event-.html',
    'https://www.stryker.com/us/en/sage/news/2022/the-journey-to-zero-program-supports-nurse-safety.html',
    'https://www.stryker.com/us/en/sage/news/2023/study-validates-the-value-of-mobilty-for-older-patients.html',
    'https://www.stryker.com/us/en/sage/news/2024/2-percent-chlorhexidine-gluconate-cloth-ssi-prevention.html',
    'https://www.stryker.com/us/en/emergency-care/news/2024/aeds-role-in-athletics.html',
  ],
  blocks: [
    { name: 'hero-image-slide', instances: ['.c-autocarousel'] },
    { name: 'video', instances: ['.c-standalone-video'] },
    { name: 'cards-corp-teaser', instances: ['.c-customizeable', '.c-latestnews'] },
    { name: 'cards-corp-resources', instances: ['.c-resourcesanddownload'] },
    { name: 'marketo-form', instances: ['.c-marketo-form'] },
  ],
};

// PARSER REGISTRY
const parsers = {
  'hero-image-slide': heroImageSlideParser,
  video: videoParser,
  // related cards as page links, filled from the query index (cards-corp-teaser.js)
  'cards-corp-teaser': (element, options) => cardsCorpTeaserParser(element, { ...options, linkOnly: true }),
  'cards-corp-resources': cardsCorpResourcesParser,
  'marketo-form': marketoFormParser,
};

/**
 * A Columns block holding an image the source frames in grey (img.bor-gray, 1px #b2b4ae,
 * e.g. the vertebral body of the OptaBlate BVN release; news-detail-sections.js marks it
 * data-bor-gray) gets the `image-border-gray` variant. Runs in afterTransform right after
 * the sections transformer (which builds the Columns tables), before the DM image rewrite.
 */
function greyBorderColumns(hookName, element) {
  if (hookName !== 'afterTransform') return;
  element.querySelectorAll('table').forEach((table) => {
    const head = table.querySelector('tr > :is(th, td)');
    const m = head && head.textContent.trim().match(/^Columns(?:\s*\((.*)\))?$/i);
    if (!m || !table.querySelector('img:is(.bor-gray, [data-bor-gray])')) return;
    const variants = (m[1] || '').split(',').map((v) => v.trim()).filter(Boolean);
    if (!variants.includes('image-border-gray')) variants.push('image-border-gray');
    head.textContent = `Columns (${variants.join(', ')})`;
  });
  element.querySelectorAll('img[data-bor-gray]').forEach((img) => img.removeAttribute('data-bor-gray'));
}

// TRANSFORMER REGISTRY — pages normalised to a representative article get its markup
// first (news-representative-normalise.js lists them); the sections transformer then
// rebuilds the body (it runs only for news-detail); the shared cleanup and DM image
// rewrite run after it.
const transformers = [
  representativeNormaliseTransformer,
  newsDetailSectionsTransformer,
  greyBorderColumns,
  cleanupTransformer,
  dmImagesTransformer,
  // the bracket text tags → Text style markers (the review build only)
  corpTextMarkersTransformer,
  // persisted DA edits (excat-persist-content-edit): last, on the final page (not on the review
  // build's draft pages)
  ...(STD_DRAFT_IMPORT ? [] : [pageCorrectionsTransformer]),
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
 * The article date as `published` (YYYY-MM-DD): the source's hidden published date
 * (#hiddenPublishedDate, MM/DD/YYYY), which also drives its "Last Updated" line.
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
  transform: (payload) => {
    const { document, url, params } = payload;
    const main = document.body;
    const published = publishedDate(document);
    // the form values and the after-submit behaviour of each source form, for the import report
    const forms = [...document.querySelectorAll('form.c-mkto-form[data-marketo-form-id]')].filter((form, i, all) => (
      all.findIndex((f) => f.getAttribute('data-marketo-form-id') === form.getAttribute('data-marketo-form-id')) === i
    )).map((form) => {
      const id = form.getAttribute('data-marketo-form-id');
      const alert = document.getElementById(`alert_${id}`);
      return {
        id,
        munchkinId: form.getAttribute('data-marketo-munchkin-id'),
        baseUrl: form.getAttribute('data-marketo-base-url'),
        afterSubmit: form.getAttribute('data-after-submit-action'),
        redirect: form.getAttribute('data-redirect-page'),
        message: alert ? alert.textContent.replace(/\s+/g, ' ').trim() : '',
      };
    });

    // 1. beforeTransform: rebuild the article content, strip chrome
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

    // 4. metadata. The corp bulk sheet sets site + template on /us/en/about/news/**; they
    // are repeated on the page so it renders the same anywhere (drafts, local preview).
    main.appendChild(document.createElement('hr'));
    const meta = WebImporter.Blocks.getMetadata(document);
    // the corp bulk metadata adds `title:suffix` "| Stryker", so drop the source's own
    // " | Stryker" from the title (it would show twice) — every trailing copy of it, as a few
    // source titles carry it twice ("Closing the gap in fecal management | Stryker | Stryker")
    if (meta.Title) meta.Title = meta.Title.replace(/(\s*\|\s*Stryker)+\s*$/i, '');
    // keywords, as on the source page (<meta name="keywords">, e.g. "News, Our impact")
    const keywords = document.querySelector('meta[name="keywords" i]')?.getAttribute('content')?.trim();
    if (keywords) meta.Keywords = keywords;
    // the subtitle the stryker.com news landing tiles show under the title
    // (<meta name="syk-gsa-subtitle">): `subtitle`, shown by the Tabs Corp (filtered) tiles
    const subtitle = document.querySelector('meta[name="syk-gsa-subtitle"]')?.getAttribute('content')?.trim();
    if (subtitle) meta.subtitle = subtitle;
    // the share image is the source's og:image; a page without one (e.g. "The importance of
    // ergonomics with PPE") uses its <meta name="syk-gsa-thumbnail">, the image the stryker.com
    // news landing tiles show (a /content/dam path on the source host)
    if (!meta.Image) {
      const thumbnail = document.querySelector('meta[name="syk-gsa-thumbnail"]')?.getAttribute('content')?.trim();
      if (thumbnail) {
        const img = document.createElement('img');
        img.src = new URL(thumbnail, params.originalURL || url).href;
        meta.Image = img;
      }
    }
    // metadata a page correction sets (corp-page-corrections.js: `data-meta-<name>`
    // on the body, e.g. the `tags` authors added in DA, which the source page does not carry);
    // an empty value removes the row
    const dropMeta = [];
    [...main.attributes].filter((a) => a.name.startsWith('data-meta-')).forEach((a) => {
      const name = a.name.slice('data-meta-'.length);
      if (a.value) meta[name] = a.value;
      else dropMeta.push(name);
      main.removeAttribute(a.name);
    });
    meta.site = 'corp';
    meta.template = 'news-detail';
    // the date below the title (`first-published`, YYYY-MM-DD): shown by the news-detail
    // template, as the bottom "Last Updated" line is rendered from `published`
    const firstPublished = main.getAttribute('data-first-published');
    if (firstPublished) {
      meta['first-published'] = firstPublished;
      main.removeAttribute('data-first-published');
    }
    // the date line shown or hidden as on stryker.com (templates/news-detail/news-detail.js)
    const publishDate = main.getAttribute('data-publish-date');
    if (publishDate) {
      meta['publish-date'] = publishDate;
      main.removeAttribute('data-publish-date');
    }
    if (published) meta.published = published;
    // the share image (og:image) is the original /content/dam file, which can exceed the
    // 20MB preview limit (e.g. a 27MB PNG on the OR of the Future page). When the article
    // shows the same picture from Dynamic Media, the share image uses that rendition.
    const shareImage = meta.Image && (meta.Image.querySelector ? meta.Image.querySelector('img') || meta.Image : meta.Image);
    const shareSrc = shareImage && shareImage.getAttribute && shareImage.getAttribute('src');
    if (shareSrc && /\/content\/dam\//.test(shareSrc)) {
      const fileName = (u) => decodeURIComponent(u.split('?')[0].split('/').pop()).replace(/\.[a-z0-9]+$/i, '').toLowerCase();
      const name = fileName(shareSrc);
      const dm = [...main.querySelectorAll('a[href*="media-assets.stryker.com/is/image/"], img[src*="media-assets.stryker.com/is/image/"]')]
        .map((el) => el.getAttribute('href') || el.getAttribute('src'))
        .find((u) => fileName(u) === name);
      if (dm) shareImage.setAttribute('src', dm);
    }
    // pages the sections transformer marks (a video + Large Headline row) run the title
    // and small print full width: the news-detail `full-width` theme
    const theme = main.getAttribute('data-news-theme');
    if (theme) {
      meta.theme = theme;
      main.removeAttribute('data-news-theme');
    }
    dropMeta.forEach((name) => delete meta[name]);
    const xf = main.getAttribute('data-news-xf');
    if (xf) main.removeAttribute('data-news-xf');
    // a page the source gives no description (no <meta name="description">, e.g. "A humbling
    // exchange") gets an empty Description row, so the page index (title, description, image of
    // the related cards and news lists) does not fill it with the page's first paragraph
    if (!document.querySelector('meta[name="description" i]')?.getAttribute('content')?.trim()) {
      const ordered = {};
      Object.entries(meta).forEach(([k, v]) => {
        ordered[k] = v;
        if (k === 'Title') ordered.Description = '';
      });
      if (!('Description' in ordered)) ordered.Description = '';
      Object.keys(meta).forEach((k) => delete meta[k]);
      Object.assign(meta, ordered);
    }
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
        forms: JSON.stringify(forms),
        fragments: xf || '',
      },
    }];
  },
};
