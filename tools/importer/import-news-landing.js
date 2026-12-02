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
    'https://www.stryker.com/us/en/acute-care/news.html',
    'https://www.stryker.com/us/en/ent/news.html',
    'https://www.stryker.com/us/en/orthopaedic-instruments/news.html',
    'https://www.stryker.com/us/en/sustainability/news.html',
    'https://www.stryker.com/us/en/endoscopy/news.html',
    'https://www.stryker.com/us/en/communications/news.html',
    'https://www.stryker.com/us/en/emergency-care/news.html',
    'https://www.stryker.com/us/en/sage/news.html',
    'https://www.stryker.com/us/en/smart-care/news.html',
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

// pages a landing page lists from outside its own folder, by tag: the Acute Care newsroom
// still lists the articles that moved to /us/en/smart-care/news/ (their stryker.com
// /us/en/acute-care/news/ links redirect there), all tagged as acute care news
const ALSO_TAGGED = {
  '/us/en/acute-care/news': [
    'stryker:business-unit/acute-care/news',
    'stryker:business-unit/acute-care/news/articles',
    'stryker:custom/acute-care/acute-care-bu-news',
  ],
  // the Communications newsroom lists two features that now live in /us/en/about/news/2024/
  // features/ (their /us/en/communications/news/ links redirect there), tagged innovation and
  // research as the tab on the page
  '/us/en/communications/news': [
    'stryker:content-type/news/communications/innovation-and-research',
  ],
};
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

/** the hero title (an H1, Bold + Italic when the source sets it gold) and its intro line */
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
  const cell = [h1];
  const intro = clean(hero.querySelector('p.content')?.textContent);
  if (intro) {
    const p = document.createElement('p');
    p.textContent = intro;
    cell.push(p);
  }
  return [WebImporter.Blocks.createBlock(document, { name: 'Columns (page-title)', cells: [[cell]] })];
}

/** the news list as a Tabs Corp (filtered) block */
function newsList(document, widget, path) {
  const rows = [['Pages', `${path}/`]];
  if (ALSO_TAGGED[path]) rows.push(['Also tagged', ALSO_TAGGED[path].join(', ')]);
  const size = widget.getAttribute('data-list-size');
  if (size) rows.push(['Items', size]);
  // the tiles show the pages' images / descriptions when the source tiles do
  const items = [...widget.querySelectorAll('div.news')];
  const show = [
    items.some((it) => it.querySelector('img')) && 'image',
    items.some((it) => clean(it.querySelector('p')?.textContent)) && 'description',
  ].filter(Boolean);
  if (show.length) rows.push(['Show', show.join(', ')]);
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

/** a copy of a source text node tree: text, links, bold (span.futura-bold) and line breaks */
function copyInline(document, from, to) {
  from.childNodes.forEach((n) => {
    if (n.nodeType === 3) to.append(document.createTextNode(n.textContent.replace(/\u00a0/g, ' ')));
    else if (n.nodeName === 'BR') to.append(document.createElement('br'));
    else if (n.nodeName === 'A') {
      const a = document.createElement('a');
      a.href = n.getAttribute('href');
      // a stryker.com standalone link (span.standalone-link in or around the link: Futura
      // bold, uppercase, teal, trailing arrow) is a Bold + Underline link
      if (n.querySelector('.standalone-link') || n.closest('.standalone-link')) {
        const u = document.createElement('u');
        u.textContent = clean(n.textContent);
        a.append(u);
        const strong = document.createElement('strong');
        strong.append(a);
        to.append(strong);
        return;
      }
      copyInline(document, n, a);
      to.append(a);
    } else if (n.nodeName === 'B' || n.nodeName === 'STRONG' || n.classList?.contains('futura-bold')) {
      // bold around a standalone link, or inside bold: no second Bold
      if (to.closest?.('strong') || n.querySelector('.standalone-link, a')) copyInline(document, n, to);
      else {
        const strong = document.createElement('strong');
        copyInline(document, n, strong);
        to.append(strong);
      }
    } else if (n.nodeType === 1) copyInline(document, n, to);
  });
}

/** the size factor of a source text run: the product of its .fontsize-<n>em spans */
function sizeFactor(el, root) {
  let factor = 1;
  for (let n = el; n && n !== root; n = n.parentElement) {
    const m = (n.className || '').toString().match(/fontsize-(\d+)(?:-(\d+))?em/);
    // fontsize-1-75em = 1.75em; fontsize-8em = 0.8em; fontsize-2em = 2em
    if (m) factor *= m[2] ? Number(`${m[1]}.${m[2]}`) : Number(m[1]) / (Number(m[1]) >= 5 ? 10 : 1);
  }
  return factor;
}

/** a paragraph that is all bold text in a run larger than 1.25em */
function isLargeBoldLabel(p) {
  const text = clean(p.textContent);
  if (!text || p.querySelector('a')) return false;
  const bold = [...p.querySelectorAll('b, strong, .futura-bold')].find((b) => clean(b.textContent) === text);
  if (!bold) return false;
  const inner = [...bold.querySelectorAll('*')].filter((n) => clean(n.textContent) === text).pop() || bold;
  return sizeFactor(inner, p) > 1.25;
}

/** the source's small print (.c-disclaimer, e.g. a document code), not its Last Updated line */
function disclaimerSection(document) {
  const paras = [...document.querySelectorAll('.c-disclaimer p:not(#publishedDate)')]
    .map((src) => {
      const p = document.createElement('p');
      copyInline(document, src, p);
      return clean(p.textContent) ? p : null;
    })
    .filter(Boolean);
  if (!paras.length) return [];
  return [
    document.createElement('hr'),
    ...paras,
    WebImporter.Blocks.createBlock(document, { name: 'Section Metadata', cells: { style: 'disclaimer' } }),
  ];
}

/**
 * The text beside the list (the source's .c-rich-text-editor column): its paragraphs and
 * lists, and whether it is all 1.25em copy (section style p-1-25).
 */
function asideText(document) {
  const rte = [...document.querySelectorAll('.c-rich-text-editor')]
    .find((el) => !el.closest('.c-newsandannouncements') && clean(el.textContent));
  if (!rte) return { nodes: [], large: false, serif: false };
  const nodes = [];
  rte.querySelectorAll('p, ul, ol, h1, h2, h3, h4, h5, h6').forEach((el) => {
    if (el.parentElement.closest('ul, ol')) return;
    if (/^H\d$/.test(el.nodeName)) {
      const h = document.createElement(el.nodeName.toLowerCase());
      copyInline(document, el, h);
      // no leading / trailing spaces (the source's &nbsp; after the label)
      const { firstChild: first, lastChild: last } = h;
      if (first?.nodeType === 3) first.textContent = first.textContent.trimStart();
      if (last?.nodeType === 3) last.textContent = last.textContent.trimEnd();
      if (clean(h.textContent)) nodes.push(h);
      return;
    }
    if (el.nodeName === 'P') {
      // a bold label set larger than 1.25em (e.g. 1.75em x 0.8em "Be in the know", 19.6px
      // Futura bold): a Bold Heading 3 (21px Futura bold), the nearest heading size
      if (isLargeBoldLabel(el)) {
        const h3 = document.createElement('h3');
        const strong = document.createElement('strong');
        strong.textContent = clean(el.textContent);
        h3.append(strong);
        nodes.push(h3);
        return;
      }
      const p = document.createElement('p');
      copyInline(document, el, p);
      if (clean(p.textContent)) nodes.push(p);
      return;
    }
    const list = document.createElement(el.nodeName.toLowerCase());
    el.querySelectorAll(':scope > li').forEach((li) => {
      const item = document.createElement('li');
      copyInline(document, li, item);
      list.append(item);
    });
    nodes.push(list);
  });
  const texts = [...rte.querySelectorAll('p, li')].filter((el) => clean(el.textContent));
  const large = texts.length > 0 && texts.every((el) => {
    const span = el.querySelector('.fontsize-1-25em');
    return span && clean(span.closest('p, li').textContent) === clean(el.textContent)
      && [...el.querySelectorAll('.fontsize-1-25em')].map((x) => clean(x.textContent)).join(' ') === clean(el.textContent);
  });
  // Egyptienne copy (span.urw-egyptienne around all of it): section style `serif`
  const serif = texts.length > 0 && texts.every((el) => [...el.querySelectorAll('.urw-egyptienne')]
    .map((x) => clean(x.textContent)).join(' ') === clean(el.textContent));
  // the source's shadow box (.dimensional-box) around the text: a Panel (left) block
  const boxed = !!rte.querySelector('.dimensional-box');
  const standalone = !!rte.querySelector('.standalone-link');
  const content = boxed
    ? [WebImporter.Blocks.createBlock(document, { name: 'Panel (left)', cells: [[nodes]] })]
    : nodes;
  return {
    nodes: content, large, serif, standalone,
  };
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
      // the list in two thirds of the row, with the source's side column (text or empty)
      const aside = asideText(document);
      main.append(document.createElement('hr'), newsList(document, widget, path), ...aside.nodes);
      const style = ['flex', 'flex-67-33', aside.serif && 'serif', aside.large && 'p-1-25',
        aside.standalone && 'standalone-url'].filter(Boolean).join(', ');
      main.append(WebImporter.Blocks.createBlock(document, { name: 'Section Metadata', cells: { style } }));
    }
    main.append(...disclaimerSection(document));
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
