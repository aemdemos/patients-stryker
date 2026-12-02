/* global WebImporter */
// www.stryker.com news landing pages → template news-landing: the page hero title as a
// Columns (page-title) block, then the news list (.c-newsandannouncements) as a Tabs Corp
// (filtered) block that lists the pages under the landing page's folder from the query
// index. The source's "Last Updated" line comes from the `published` + `last-updated`
// metadata.

// TRANSFORMER IMPORTS
import cleanupTransformer from './transformers/patients-stryker-cleanup.js';

// PAGE TEMPLATE CONFIGURATION - Embedded from page-templates.json
const PAGE_TEMPLATE = {
  name: 'news-landing',
  description: 'www.stryker.com news landing pages: Columns (page-title) with the H1, then Tabs Corp (filtered) — Pages (the landing folder), Items (source data-list-size), Showing / Read More / Load More labels and one row per tab (label | tags; no tag = every page). `published` + `last-updated: show` for the Last Updated line.',
  urls: [
    'https://www.stryker.com/us/en/about/governance/cyber-security/product-security.html',
  ],
  blocks: [],
};

const transformers = [cleanupTransformer];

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

const clean = (s) => (s || '').replace(/\s+/g, ' ').trim();
const GOLD = /(?:#ffb500|rgb\(\s*255\s*,\s*181\s*,\s*0\s*\))/i;

/** the page date as `published` (YYYY-MM-DD) from the source's #hiddenPublishedDate */
function publishedDate(document) {
  const value = document.querySelector('#hiddenPublishedDate')?.getAttribute('value') || '';
  const m = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return m ? `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}` : '';
}

/** an AEM tag path (/etc/tags/stryker/a/b) as the page tag (stryker:a/b) */
function tagName(path) {
  const m = path.match(/^\/etc\/tags\/([^/]+)\/(.+)$/);
  return m ? `${m[1]}:${m[2]}` : '';
}

/** the hero title: an H1, Bold + Italic when the source sets it gold */
function pageTitle(document, hero) {
  const src = hero?.querySelector('h1');
  if (!src) return [];
  const h1 = document.createElement('h1');
  const title = clean(src.textContent);
  const gold = GOLD.test(src.getAttribute('style') || '')
    || [...src.querySelectorAll('[style]')].some((el) => GOLD.test(el.getAttribute('style')));
  if (gold) {
    const strong = document.createElement('strong');
    const em = document.createElement('em');
    em.textContent = title;
    strong.append(em);
    h1.append(strong);
  } else {
    h1.textContent = title;
  }
  return [WebImporter.Blocks.createBlock(document, { name: 'Columns (page-title)', cells: [[h1]] })];
}

/** the news list as a Tabs Corp (filtered) block */
function newsList(document, widget, folder) {
  const rows = [['Pages', folder]];
  const size = widget.getAttribute('data-list-size');
  if (size) rows.push(['Items', size]);
  const countText = widget.querySelector('.news-count-indicator')?.getAttribute('data-text');
  if (countText) rows.push(['Showing', countText.replace(/\$\{(\w+)\}/g, '{$1}')]);
  const readMore = clean(widget.querySelector('a.action-link')?.textContent);
  if (readMore) rows.push(['Read More', readMore]);
  const loadMore = [...widget.querySelectorAll('button')].find((b) => /load more/i.test(b.textContent));
  if (loadMore) rows.push(['Load More', clean(loadMore.textContent)]);
  widget.querySelectorAll('.tab-link').forEach((tab) => {
    const tags = (tab.getAttribute('data-tags') || '').split(/\s+/)
      .filter((t) => t && t !== 'show-all-news')
      .map(tagName)
      .filter(Boolean);
    rows.push([clean(tab.textContent), tags.join(', ')]);
  });
  return WebImporter.Blocks.createBlock(document, { name: 'Tabs Corp (filtered)', cells: rows });
}

export default {
  transform: (payload) => {
    const { document, url, params } = payload;
    const source = new URL(params.originalURL || url);
    const rawPath = source.pathname.replace(/\/$/, '').replace(/\.html?$/, '');
    const path = WebImporter.FileUtils.sanitizePath(rawPath === '' ? '/index' : rawPath);
    const published = publishedDate(document);
    const dateLine = document.querySelector('#publishedDate');
    const showDate = !!dateLine && !dateLine.classList.contains('hidden');
    const meta = WebImporter.Blocks.getMetadata(document);

    const main = document.createElement('div');
    main.append(...pageTitle(document, document.querySelector('.c-page-hero')));
    const widget = document.querySelector('.c-newsandannouncements[data-widget="stryker-news"]');
    if (widget) {
      main.append(document.createElement('hr'), newsList(document, widget, `${path}/`));
    }
    document.body.replaceChildren(main);

    executeTransformers('afterTransform', main, payload);

    // `site: corp` and the " | Stryker" title suffix come from the corp bulk metadata;
    // site is repeated on the page so it renders the same anywhere
    if (meta.Title) meta.Title = meta.Title.replace(/\s*\|\s*Stryker\s*$/i, '');
    meta.site = 'corp';
    if (published) meta.published = published;
    if (published && showDate) meta['last-updated'] = 'show';
    main.append(WebImporter.Blocks.getMetadataBlock(document, meta));

    return [{
      element: main,
      path,
      report: {
        title: meta.Title || document.title,
        template: PAGE_TEMPLATE.name,
        tabs: widget ? widget.querySelectorAll('.tab-link').length : 0,
        'list-size': widget?.getAttribute('data-list-size') || '',
        'last-updated': published && showDate ? 'show' : '',
      },
    }];
  },
};
