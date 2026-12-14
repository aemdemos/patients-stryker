/* eslint-disable */
/* global WebImporter */
import { stdProductPage } from '../transformers/corp-text-markers.js';

/**
 * Parser: www.stryker.com `.c-customizeable` related-content grid → `Cards Corp (teaser)`
 * (Block Library: "Cards Corp (teaser) – Related products"). The grid's "Related"
 * heading is kept as default content by news-detail-sections.js.
 *
 * Source shape (4 per row; 3 or 2 per row → three-up / two-up):
 *   .item
 *     .img-cont a > img
 *     .desc-container h3 > a, p, a.action-link "Learn more"
 * or a Latest News card (.c-latestnews): .item > img, h3, p.description, a.action-link
 *
 * Block table: 2 columns, one row per card —
 *   | <image> | <h3><a>title</a></h3> <p>description</p> <p><strong><a><u>Learn more</u></a></strong></p> |
 * The image is left unlinked (cards-corp links it to the card's CTA); the DM transformer
 * turns it into a Dynamic Media link with the alt text as link text. The CTA is a
 * bold + underline link (authoring convention → uppercase teal link with an arrow).
 *
 * With `linkOnly` (the news importers): a card that links to a stryker.com page is one row
 * holding only that page's link (its path as the link text); cards-corp builds the card from
 * the page's query-index entry (title, description, image), as the newsroom lists, and drops
 * it while the page is not published. A card without a page link, or linking to another site
 * or a file, keeps its image and text.
 */

const SOURCE_HOST = 'www.stryker.com';

/** The card's page: its title link, else its CTA — a stryker.com page path, or null. */
function pagePath(item) {
  const a = item.querySelector('h3 a[href]') || item.querySelector('a.action-link[href]');
  if (!a) return null;
  let url;
  try {
    url = new URL(a.getAttribute('href'), `https://${SOURCE_HOST}/`);
  } catch (e) {
    return null;
  }
  if (url.hostname !== SOURCE_HOST || !url.pathname.startsWith('/us/')) return null;
  if (/^\/content\/dam\//.test(url.pathname) || /\.(pdf|jpe?g|png|gif|zip|docx?|xlsx?|pptx?|mp4)$/i.test(url.pathname)) return null;
  // EDS page paths, as the cleanup transformer writes page links (rewriteSourceLink): no
  // .html, each segment lower case with every run of other characters one hyphen (e.g.
  // "celebrating-hispanic-heritage---driving…" → "celebrating-hispanic-heritage-driving…"),
  // an index page as its folder
  const path = url.pathname.replace(/\.html?$/i, '').split('/')
    .map((seg) => seg.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, ''))
    .join('/');
  return path.replace(/(^|\/)index$/, '$1');
}

function clean(text) {
  return (text || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}

function link(document, source, text) {
  const a = document.createElement('a');
  a.setAttribute('href', source.getAttribute('href'));
  a.textContent = text;
  return a;
}

function imageCell(item, document) {
  const source = item.querySelector('.img-cont img, img');
  // a card without a picture (e.g. "Incontinence care" in the related products of the
  // incontinence prevalence article) keeps an empty image cell
  if (!source) return '';
  const img = document.createElement('img');
  img.setAttribute('src', source.getAttribute('src'));
  img.setAttribute('alt', source.getAttribute('alt') || '');
  return [img];
}

function textCell(item, document) {
  const body = [];
  const title = item.querySelector('h3');
  if (title && clean(title.textContent)) {
    const h3 = document.createElement('h3');
    const titleLink = title.querySelector('a[href]');
    // in review (product pages): a title the source sets in Futura bold (h3.futura-bold,
    // TPX HD's related products) keeps it as Text style (`sans`): the teaser title is serif
    const sans = stdProductPage(document) && title.classList.contains('futura-bold');
    // (not bold: a bold link alone on its line is a button by the conventions)
    const words = (t) => (sans ? `[[futura-bold]${t}]` : t);
    if (titleLink) h3.append(link(document, titleLink, words(clean(titleLink.textContent))));
    else h3.textContent = words(clean(title.textContent));
    body.push(h3);
  }
  // the description (a Latest News card's p.description, e.g. the DE&I Summit's "Related
  // stories"; an empty one is skipped)
  item.querySelectorAll('.desc-container > p, :scope > p.description').forEach((source) => {
    if (!clean(source.textContent)) return;
    const p = document.createElement('p');
    p.textContent = clean(source.textContent);
    body.push(p);
  });
  const cta = item.querySelector('a.action-link[href]');
  if (cta && clean(cta.textContent)) {
    const a = link(document, cta, '');
    const u = document.createElement('u');
    u.textContent = clean(cta.textContent);
    a.append(u);
    const strong = document.createElement('strong');
    strong.append(a);
    const p = document.createElement('p');
    p.append(strong);
    body.push(p);
  }
  return body;
}

export default function parse(element, { document, linkOnly = false }) {
  const items = [...element.querySelectorAll('.item')].filter((item) => item.querySelector('img, h3'));
  if (!items.length) return;
  const cells = items.map((item) => {
    const path = linkOnly && pagePath(item);
    if (path) {
      const a = document.createElement('a');
      a.setAttribute('href', path);
      a.textContent = path;
      return [a];
    }
    return [imageCell(item, document), textCell(item, document)];
  });
  // the source grid's column width: 3 per row (col-sm-4, e.g. the pediatric virtual nursing
  // pilot's "Related") → three-up, 2 per row (col-sm-6) → two-up; otherwise 4 per row
  const cols = items[0].className;
  let variant = '';
  if (/\bcol-sm-4\b/.test(cols)) variant = ', three-up';
  else if (/\bcol-sm-6\b/.test(cols)) variant = ', two-up';
  element.replaceWith(WebImporter.Blocks.createBlock(document, { name: `Cards Corp (teaser${variant})`, cells }));
}
