/* global WebImporter */
// www.stryker.com campaign and product landing, clinical evidence, resources, corporate and
// news-list pages (#522-#526), built like the form pages (long-page-detail-corp builder).
import { preprocess } from './legal.js';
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
        a.textContent = textOf(link);
        const p = document.createElement('p');
        p.append(a);
        nodes.push(p);
      }
    });
    el.replaceWith(holderOf(document, ...nodes));
  });
}

// Downloads stay on www.stryker.com (never copied to DA): site-relative links become absolute.
function downloads(document) {
  document.querySelectorAll('a[href^="/content/dam/"]').forEach((a) => {
    a.setAttribute('href', `https://www.stryker.com${a.getAttribute('href').replace(/ /g, '%20')}`);
  });
}

function prepareLanding(document) {
  downloads(document);
  galleries(document);
  charts(document);
  newsWidgets(document);
  prepareForms(document);
}

export default {
  preprocess,
  transform: (payload) => {
    const result = transformEventPage(payload, 'landing', prepareLanding, heroSlides);
    headlineOutOfHero(result[0].element);
    return result;
  },
};
