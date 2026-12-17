/* global WebImporter */
// www.stryker.com campaign and product landing, clinical evidence, resources, corporate and
// news-list pages (#522-#526), built like the form pages (long-page-detail-corp builder).
import { preprocess } from './legal.js';
import cardsCorpResourcesParser from '../parsers/cards-corp-resources.js';
import cardsCorpTeaserParser from '../parsers/cards-corp-teaser.js';
import { transformEventPage } from './events.js';
import {
  prepareForms, heroSlides, headlineOutOfHero, copyOutOfHero, placeholder,
} from './forms.js';

const DM = 'https://media-assets.stryker.com/is/image/';

// Dynamic Media image/media sets of the pages that use them (from `<set>?req=set,json`).
const SETS = {
  'stryker/safe': ['pic_4', 'pic_1', 'pic_2', 'pic_3'],
  'stryker/saan_2018': ['JVB_2031', '39847828304_ec62829212_k', 'SVA-SAAN%20Event', 'Howard%20Event%2027-Feb-2018', 'JVB_2030'],
};

function sectionMetadata(document, style) {
  return WebImporter.Blocks.createBlock(document, { name: 'Section Metadata', cells: { style } });
}

const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();

function holderOf(document, ...nodes) {
  const holder = document.createElement('div');
  holder.className = 'c-rich-text-editor';
  holder.append(...nodes);
  return holder;
}

// Dynamic Media gallery → Media Gallery (spin-set for a spin set): one row with a link per image
// of the set (the sets listed in SETS), or the set's own link when the set is not listed (the
// block reads the set when the page shows).
function galleries(document) {
  document.querySelectorAll('.mixedmediagallery').forEach((el) => {
    const viewer = el.querySelector('[data-asset-path]');
    const path = viewer?.getAttribute('data-asset-path') || '';
    if (!path) {
      el.remove();
      return;
    }
    const spin = (viewer.getAttribute('data-asset-type') || '').toLowerCase() === 'spinset';
    const names = SETS[path] || [path.replace(/^stryker\//, '')];
    const rows = names.map((name) => {
      const a = document.createElement('a');
      a.href = `${DM}stryker/${name}`;
      a.textContent = a.href;
      return [a];
    });
    el.replaceWith(holderOf(document, WebImporter.Blocks.createBlock(document, {
      name: spin ? 'Media Gallery (spin-set)' : 'Media Gallery',
      cells: rows,
    })));
  });
}

const hexOf = (rgba) => {
  const m = String(rgba).match(/(\d+)\D+(\d+)\D+(\d+)/);
  return m ? `#${m.slice(1, 4).map((c) => Number(c).toString(16).padStart(2, '0')).join('')}` : '';
};

// Animated bar chart and pie chart → Chart (column | pie): the chart title, then a row per bar
// or slice (label | value | its source colour).
function chartBlock(document, el, pie) {
  const rows = [];
  const title = [...el.querySelectorAll('.defaultTitle, .defaultSubtitle, .defaultTitle p')]
    .map((t) => textOf(t)).filter(Boolean);
  [...new Set(title)].forEach((t) => {
    const p = document.createElement('p');
    p.textContent = t;
    rows.push([p]);
  });
  const options = el.querySelectorAll(pie ? 'select.chartData option' : 'select.hdnChartSeries option');
  options.forEach((o) => {
    const raw = o.textContent.trim();
    const parts = pie ? raw.split(/\s*\+\s*/) : raw.split('|');
    const label = pie ? parts[0] : parts[1];
    if (label === undefined) return;
    rows.push([label.trim(), o.getAttribute('value') || '', hexOf(pie ? parts[2] : parts[0])]);
  });
  if (!options.length) return;
  el.replaceWith(holderOf(document, WebImporter.Blocks.createBlock(document, {
    name: pie ? 'Chart (pie)' : 'Chart (column)',
    cells: rows,
  })));
}

function charts(document) {
  document.querySelectorAll('.animatedbarchart').forEach((el) => chartBlock(document, el, false));
}

function pieCharts(document) {
  document.querySelectorAll('.pieChart').forEach((el) => chartBlock(document, el, true));
}

// News widget: the few server-rendered items become static items (image, H2, Read More link);
// the filtered, paged about/news list is not migrated (placeholder line).
function newsWidgets(document) {
  document.querySelectorAll('.newsandannouncements').forEach((el) => {
    const items = [...el.querySelectorAll('.content-news .news')];
    if (items.length > 50 || !items.length) {
      el.replaceWith(placeholder(document, 'News list widget', '', ''));
      return;
    }
    const nodes = [];
    items.forEach((item) => {
      const src = item.querySelector('img')?.getAttribute('src');
      if (src) {
        const img = document.createElement('img');
        img.src = src;
        img.alt = item.querySelector('img').getAttribute('alt') || '';
        const p = document.createElement('p');
        p.append(img);
        nodes.push(p);
      }
      const h2 = document.createElement('h2');
      h2.textContent = textOf(item.querySelector('h2'));
      nodes.push(h2);
      const sub = textOf(item.querySelector('h3'));
      if (sub) {
        const p = document.createElement('p');
        p.textContent = sub;
        nodes.push(p);
      }
      const link = item.querySelector('a[href]');
      if (link) {
        const a = document.createElement('a');
        a.href = link.getAttribute('href');
        const u = document.createElement('u');
        u.textContent = textOf(link);
        a.append(u);
        const strong = document.createElement('strong');
        strong.append(a);
        const p = document.createElement('p');
        p.append(strong);
        nodes.push(p);
      }
    });
    el.replaceWith(holderOf(document, ...nodes));
  });
}

// Downloads stay on www.stryker.com (never copied to DA): site-relative links become absolute.
function downloads(document) {
  // a PDF link without target="_blank" opens in the same tab, as on the source
  document.querySelectorAll('a[href]').forEach((a) => {
    const blank = (a.getAttribute('target') || '').toLowerCase() === '_blank';
    if (!blank && /\.pdf(\?|$)/i.test(a.getAttribute('href'))) a.setAttribute('data-same-tab', '');
  });
  document.querySelectorAll('a[href^="/content/dam/"]').forEach((a) => {
    a.setAttribute('href', `https://www.stryker.com${a.getAttribute('href').replace(/ /g, '%20')}`);
  });
}

// The jump bar items go to the source's own targets (`data-linking`): each target's section
// title carries its id, empty or not (an empty one becomes the id of a spacer section). Ordinary
// in-page links (`href="#id"`) keep their targets the same way.
function jumpBars(document) {
  const ids = new Set();
  document.querySelectorAll('.c-navigation-bar').forEach((bar) => {
    bar.setAttribute('data-use-linking', '');
    bar.querySelectorAll('.nav-wrap a.anchor[data-linking]').forEach((a) => ids.add(a.getAttribute('data-linking')));
  });
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    let id = a.getAttribute('href').slice(1);
    try {
      id = decodeURIComponent(id);
    } catch (e) {
      return;
    }
    if (id) ids.add(id);
  });
  document.querySelectorAll('.c-section-title[id]').forEach((title) => {
    if (ids.has(title.id)) title.setAttribute('data-section-id', title.id);
  });
}

// Translation helper copies the source keeps off screen (left: -10000px) are not content; the
// location button becomes a button set, a standalone bold link like the other hero buttons.
function sourceHelpers(document) {
  document.querySelectorAll('[style*="left: -10000px"], [style*="left:-10000px"]').forEach((el) => el.remove());
  document.querySelectorAll('.geolocation').forEach((el) => el.classList.add('buttonset'));
}

function prepareLanding(document) {
  sourceHelpers(document);
  jumpBars(document);
  document.querySelectorAll('.c-latestnews').forEach((el) => {
    if (el.querySelector('.item img[src]')) el.setAttribute('data-keep', '');
  });
  downloads(document);
  galleries(document);
  charts(document);
  pieCharts(document);
  newsWidgets(document);
  prepareForms(document);
}

// The page is built: the hero slides, the downloads (Cards Corp resources) and the image
// cards of the latest news (Cards Corp teaser) become their blocks.
function built(main, document) {
  heroSlides(main, document);
  main.querySelectorAll('.c-resourcesanddownload').forEach((el) => cardsCorpResourcesParser(el, { document }));
  main.querySelectorAll('.c-latestnews').forEach((el) => {
    // the "view all" button follows the cards, as a bold link
    const all = el.querySelector('.c-latestnews-btn a[href]');
    let last = el;
    if (all && textOf(all)) {
      const a = document.createElement('a');
      a.href = all.getAttribute('href');
      a.textContent = textOf(all);
      const strong = document.createElement('strong');
      strong.append(a);
      const p = document.createElement('p');
      p.append(strong);
      el.after(p);
      last = p;
    }
    // the row's title (an underlined H2, with the gold line of the source) opens the row; a
    // standard `divider` section follows each row
    const title = textOf(el.querySelector('.c-latestnews-content > h2'));
    if (title) {
      const h2 = document.createElement('h2');
      const u = document.createElement('u');
      u.textContent = title;
      h2.append(u);
      el.before(h2);
    }
    last.after(document.createElement('hr'), sectionMetadata(document, 'divider'));
    cardsCorpTeaserParser(el, { document });
  });
}

export default {
  preprocess,
  transform: (payload) => {
    const result = transformEventPage(payload, 'landing', prepareLanding, built);
    headlineOutOfHero(result[0].element);
    copyOutOfHero(result[0].element);
    return result;
  },
};
