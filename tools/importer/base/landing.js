/* global WebImporter */
// www.stryker.com campaign and product landing, clinical evidence, resources, corporate and
// news-list pages (#522-#526), built like the form pages (long-page-detail-corp builder).
import { preprocess } from './legal.js';
import cardsCorpResourcesParser from '../parsers/cards-corp-resources.js';
import cardsCorpTeaserParser from '../parsers/cards-corp-teaser.js';
import { transformEventPage } from './events.js';
import {
  prepareForms, heroSlides, headlineOutOfHero, placeholder,
} from './forms.js';

const DM = 'https://media-assets.stryker.com/is/image/';

// Dynamic Media image/media sets of the pages that use them (from `<set>?req=set,json`).
const SETS = {
  'stryker/safe': ['pic_4', 'pic_1', 'pic_2', 'pic_3'],
  'stryker/saan_2018': ['JVB_2031', '39847828304_ec62829212_k', 'SVA-SAAN%20Event', 'Howard%20Event%2027-Feb-2018', 'JVB_2030'],
};

const textOf = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();

function holderOf(document, ...nodes) {
  const holder = document.createElement('div');
  holder.className = 'c-rich-text-editor';
  holder.append(...nodes);
  return holder;
}

// Image and media sets → the images stacked; spin sets and unknown sets → placeholder line.
function galleries(document) {
  document.querySelectorAll('.mixedmediagallery').forEach((el) => {
    const viewer = el.querySelector('[data-asset-path]');
    const path = viewer?.getAttribute('data-asset-path') || '';
    const names = SETS[path];
    if (!names) {
      el.replaceWith(placeholder(document, 'Spin or media viewer', path.replace(/^stryker\//, ''), ''));
      return;
    }
    const nodes = names.map((name) => {
      const img = document.createElement('img');
      img.src = `${DM}stryker/${name}?$max_width_720$`;
      img.alt = '';
      const p = document.createElement('p');
      p.append(img);
      return p;
    });
    el.replaceWith(holderOf(document, ...nodes));
  });
}

// Animated bar chart → Table (category | value), the chart title above it.
function charts(document) {
  document.querySelectorAll('.animatedbarchart').forEach((el) => {
    const rows = [...el.querySelectorAll('select.hdnChartSeries option')].map((o) => {
      const label = (o.textContent.split('|')[1] || '').trim();
      return [label, `${o.getAttribute('value')}%`];
    });
    const nodes = [];
    el.querySelectorAll('.defaultTitle p').forEach((p) => {
      if (!textOf(p)) return;
      const out = document.createElement('p');
      out.textContent = textOf(p);
      nodes.push(out);
    });
    if (rows.length) {
      nodes.push(WebImporter.Blocks.createBlock(document, {
        name: 'Table (no-header, striped)',
        cells: rows,
      }));
    }
    el.replaceWith(holderOf(document, ...nodes));
  });
}

// Pie chart → Table (category | value) with the values as authored in the chart, the chart title
// above it. The options read "label + value +colour".
function pieCharts(document) {
  document.querySelectorAll('.pieChart').forEach((el) => {
    const rows = [...el.querySelectorAll('select.chartData option')].map((o) => {
      const label = (o.textContent.split(' + ')[0] || '').trim();
      return [label, o.getAttribute('value')];
    });
    const nodes = [];
    el.querySelectorAll('.defaultTitle, .defaultSubtitle').forEach((t) => {
      if (!textOf(t)) return;
      const out = document.createElement('p');
      out.textContent = textOf(t);
      nodes.push(out);
    });
    if (rows.length) {
      nodes.push(WebImporter.Blocks.createBlock(document, {
        name: 'Table (no-header, striped)',
        cells: rows,
      }));
    }
    el.replaceWith(holderOf(document, ...nodes));
  });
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
    if (all && textOf(all)) {
      const a = document.createElement('a');
      a.href = all.getAttribute('href');
      a.textContent = textOf(all);
      const strong = document.createElement('strong');
      strong.append(a);
      const p = document.createElement('p');
      p.append(strong);
      el.after(p);
    }
    cardsCorpTeaserParser(el, { document });
  });
}

export default {
  preprocess,
  transform: (payload) => {
    const result = transformEventPage(payload, 'landing', prepareLanding, built);
    headlineOutOfHero(result[0].element);
    return result;
  },
};
