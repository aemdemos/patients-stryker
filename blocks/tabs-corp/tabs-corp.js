/*
 * Tabs Corp block (www.stryker.com)
 *
 * Variant `filtered`: a tabbed list of pages read from the site's query index, as on the
 * stryker.com news landing pages (.c-newsandannouncements). Each tab lists the pages under
 * one folder (plus any page tagged with one of the `Also tagged` tags) that carry its tags,
 * newest first, as tiles: image, title, subtitle, short description and a "Read More" link,
 * a page of N tiles at a time with a "Load More" button.
 *
 * Authored rows (first cell = name, second = value):
 *   | Pages       | /us/en/…/folder/            |  the folder whose pages are listed
 *   | Also tagged | <tag> <tag> …               |  pages elsewhere with one of these tags
 *   | Items       | 20                          |  tiles per page (8, 20 or 40)
 *   | Show        | image, description          |  the page image / description on tiles
 *   | Showing     | Showing {count} of {total}  |  the count line above the tiles
 *   | Read More   | Read More                   |  the tile link label
 *   | Load More   | Load More                   |  the button label
 *   | <label>     | <tag> <tag> …               |  one row per tab; no tag = every page
 *
 * Tile fields come from the index columns: title, subtitle, teaser (the short description;
 * else the page description with `Show: description`), teaser-image (else the page image
 * with `Show: image`), tags and first-published (the sort date; a page without one sorts by
 * the index lastModified). A missing column leaves its part of the tile out; without either
 * date the pages keep the index order.
 */

import { createOptimizedPicture, toClassName } from '../../scripts/aem.js';

const SETTINGS = ['pages', 'also-tagged', 'items', 'show', 'showing', 'read-more', 'load-more'];
// the index image of a page without its own share image: no tile image
const DEFAULT_IMAGE = /\/default-meta-image\.[a-z]+(?:\?|$)/;
const DEFAULT_ITEMS = 20;
const INDEX_PAGE_SIZE = 500;

const indexes = new Map();

/**
 * Fetches every row of a query index (once per page view), in pages of INDEX_PAGE_SIZE.
 * @param {string} url The index URL
 * @returns {Promise<Object[]>} The index rows
 */
function loadIndex(url) {
  if (!indexes.has(url)) {
    const fetchPage = async (offset) => {
      const resp = await fetch(`${url}?offset=${offset}&limit=${INDEX_PAGE_SIZE}`);
      if (!resp.ok) throw new Error(`${url}: ${resp.status}`);
      return resp.json();
    };
    indexes.set(url, (async () => {
      const first = await fetchPage(0);
      const offsets = [];
      for (let o = first.data.length; o < first.total; o += INDEX_PAGE_SIZE) offsets.push(o);
      const rest = await Promise.all(offsets.map(fetchPage));
      return [first, ...rest].flatMap((json) => json.data);
    })());
  }
  return indexes.get(url);
}

/** A cell's words: tags may be authored on separate lines, or with commas or spaces */
const words = (cell) => [...(cell?.querySelectorAll('p, li') || [])]
  .map((el) => el.textContent)
  .concat(cell && !cell.querySelector('p, li') ? cell.textContent : [])
  .join(' ')
  .split(/[\s,]+/)
  .filter(Boolean);

function readConfig(block) {
  const config = { tabs: [] };
  [...block.children].forEach((row) => {
    const [nameCell, valueCell] = row.children;
    const name = nameCell?.textContent.trim() || '';
    const key = toClassName(name);
    if (key === 'also-tagged') config[key] = words(valueCell).map((t) => t.toLowerCase());
    else if (key === 'show') config[key] = words(valueCell).map((t) => t.toLowerCase());
    else if (SETTINGS.includes(key)) config[key] = valueCell?.textContent.trim() || '';
    else if (name) {
      config.tabs.push({ label: name, tags: words(valueCell).map((t) => t.toLowerCase()) });
    }
  });
  return config;
}

/** The index of the folder's locale: /us/en/… → /us/en/query-index.json */
function indexUrl(folder) {
  const locale = (folder || window.location.pathname).split('/').filter(Boolean).slice(0, 2);
  return `/${locale.join('/')}/query-index.json`;
}

function rowTags(row) {
  const value = row.tags;
  let tags = value;
  if (typeof value === 'string') tags = value.trim().startsWith('[') ? JSON.parse(value) : value.split(',');
  return (Array.isArray(tags) ? tags : [])
    .map((t) => String(t).trim().toLowerCase())
    .filter(Boolean);
}

/**
 * The page's sort date as a time: first-published (an ISO date, or a spreadsheet day number);
 * a page without one (stryker.com pages whose date widget is empty, e.g. the Hygh-Tec fecal
 * management article) sorts by the index lastModified (seconds) instead
 */
function publishedTime(row) {
  const value = row['first-published'];
  if (!value) return (Number(row.lastModified) || 0) * 1000;
  const days = Number(value);
  if (!Number.isNaN(days)) return (days - 25569) * 86400000;
  return Date.parse(value) || 0;
}

function fill(template, values) {
  return template.replace(/\{(\w+)\}/g, (match, key) => (key in values ? values[key] : match));
}

/**
 * One tile: its image, title, subtitle, short description and Read More link.
 * @param {Object} row The page's index row
 * @param {string} readMore The link label
 * @param {string[]} show The page fields the tiles show (`image`, `description`)
 */
function buildTile(row, readMore, show) {
  const tile = document.createElement('li');
  tile.className = 'tabs-corp-tile';

  const pageImage = show.includes('image') && !DEFAULT_IMAGE.test(row.image || '') ? row.image : '';
  const image = row['teaser-image'] || pageImage;
  if (image) {
    const media = document.createElement('div');
    media.className = 'tabs-corp-tile-image';
    media.append(createOptimizedPicture(image, '', false, [{ width: '750' }]));
    tile.append(media);
  }

  const body = document.createElement('div');
  body.className = 'tabs-corp-tile-body';
  const title = document.createElement('h2');
  title.textContent = row.title;
  body.append(title);
  if (row.subtitle) {
    const subtitle = document.createElement('p');
    subtitle.className = 'tabs-corp-tile-subtitle';
    subtitle.textContent = row.subtitle;
    body.append(subtitle);
  }
  const description = row.teaser || (show.includes('description') ? row.description : '');
  if (description) {
    const teaser = document.createElement('p');
    teaser.textContent = description;
    body.append(teaser);
  }
  const p = document.createElement('p');
  p.className = 'tabs-corp-tile-link';
  const link = document.createElement('a');
  link.className = 'tabs-corp-read-more';
  link.href = row.path;
  link.textContent = readMore;
  // each link names its page, so the "Read More" links stay distinct for screen readers
  link.setAttribute('aria-label', `${readMore}: ${row.title}`);
  p.append(link);
  body.append(p);
  tile.append(body);
  return tile;
}

async function decorateFiltered(block) {
  const config = readConfig(block);
  const folder = config.pages ? `${config.pages.replace(/\/?$/, '/')}` : '';
  const size = Number.parseInt(config.items, 10) || DEFAULT_ITEMS;
  const readMore = config['read-more'] || 'Read More';
  const showing = config.showing || '';
  const show = config.show || [];
  const alsoTagged = config['also-tagged'] || [];
  const tabs = config.tabs.length ? config.tabs : [{ label: '', tags: [] }];

  const uid = toClassName(folder || 'tabs') || 'tabs';
  const tablist = document.createElement('div');
  tablist.className = 'tabs-corp-tabs';
  tablist.setAttribute('role', 'tablist');

  const panel = document.createElement('div');
  panel.className = 'tabs-corp-panel';
  panel.id = `tabs-corp-${uid}-panel`;
  panel.setAttribute('role', 'tabpanel');

  const count = document.createElement('p');
  count.className = 'tabs-corp-count';
  count.setAttribute('aria-live', 'polite');
  const list = document.createElement('ul');
  list.className = 'tabs-corp-list';
  // list-style: none drops the list role in Safari
  list.setAttribute('role', 'list');
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'tabs-corp-more';
  more.textContent = config['load-more'] || 'Load More';
  more.hidden = true;
  // the button's row keeps its space when every tile is shown, as on stryker.com
  const moreRow = document.createElement('div');
  moreRow.className = 'tabs-corp-more-row';
  moreRow.append(more);
  panel.append(count, list, moreRow);

  const buttons = tabs.map((tab, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tabs-corp-tab';
    button.id = `tabs-corp-${uid}-tab-${i}`;
    button.textContent = tab.label;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', panel.id);
    tablist.append(button);
    return button;
  });

  block.replaceChildren(tablist, panel);
  if (tabs.length === 1 && !tabs[0].label) tablist.hidden = true;

  let rows = [];
  try {
    const inFolder = (row) => !folder || (row.path.startsWith(folder) && row.path !== folder);
    rows = (await loadIndex(indexUrl(folder)))
      .filter((row) => row.path)
      .map((row) => ({ ...row, tagList: rowTags(row) }))
      .filter((row) => inFolder(row) || alsoTagged.some((t) => row.tagList.includes(t)))
      .map((row, i) => ({ row, i, time: publishedTime(row) }))
      .sort((x, y) => (y.time - x.time) || (x.i - y.i))
      .map(({ row }) => row);
  } catch {
    // the index could not be read: the list stays empty and the count shows 0
  }

  let pages = [];
  let shown = 0;

  const showMore = () => {
    const next = pages.slice(shown, shown + size);
    list.append(...next.map((row) => buildTile(row, readMore, show)));
    const first = list.children[shown];
    shown += next.length;
    count.textContent = fill(showing, { count: shown, total: pages.length });
    count.hidden = !showing;
    more.hidden = shown >= pages.length;
    return first;
  };

  const activate = (index) => {
    buttons.forEach((button, i) => {
      const selected = i === index;
      button.setAttribute('aria-selected', selected ? 'true' : 'false');
      button.tabIndex = selected ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby', buttons[index].id);
    const { tags } = tabs[index];
    pages = tags.length ? rows.filter((row) => tags.some((t) => row.tagList.includes(t))) : rows;
    shown = 0;
    list.replaceChildren();
    showMore();
  };

  more.addEventListener('click', () => {
    const first = showMore();
    // move keyboard users to the first tile that was added
    first?.querySelector('a')?.focus();
  });

  buttons.forEach((button, i) => {
    button.addEventListener('click', () => activate(i));
    button.addEventListener('keydown', (e) => {
      const last = buttons.length - 1;
      let next = null;
      if (e.key === 'ArrowRight') next = i === last ? 0 : i + 1;
      else if (e.key === 'ArrowLeft') next = i === 0 ? last : i - 1;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = last;
      if (next === null) return;
      e.preventDefault();
      activate(next);
      buttons[next].focus();
      buttons[next].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  });

  activate(0);
}

/**
 * loads and decorates the block
 * @param {Element} block The block element
 */
export default async function decorate(block) {
  if (block.classList.contains('filtered')) await decorateFiltered(block);
}
