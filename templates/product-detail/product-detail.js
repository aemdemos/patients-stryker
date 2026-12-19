/*
 * product-detail — www.stryker.com product pages (`template: product-detail`); called with the
 * document by scripts/corp.js loadTemplate. Product pages use the standard blocks, section
 * styles and Text style (product-detail.css holds the rest; the review pages' icon rows are
 * decorated with the sections, scripts/corp.js productIconRows, so fragments get them too).
 *
 * In review (draft pages): a news article's date line (`first-published` metadata, the news
 * template's), and the ProCare tile, a template part. Page metadata `procare: <unit>`
 * (e.g. acute-care) shows that business unit's shared ProCare tile fragment
 * (stryker/<unit>/en/procare-tile, tools/importer/import-procare-tile.js) after the page
 * content, before the small print, as on stryker.com: the fragment's first section is the
 * tile image (with a gold round arrow on it), the rest opens in a pop-up from it.
 *
 * Standardised product pages: the product summary row under the hero (productSummary): the
 * Contact button and the Related categories beside the short description, built from the page
 * metadata (`Contact`, `tags`, `Related categories: off`), as stryker.com's page template does.
 */
import { getMetadata, toClassName } from '../../scripts/aem.js';
import { loadFragment } from '../../blocks/fragment/fragment.js';
import { decorateFirstPublished } from '../news-detail/news-detail.js';
import CATEGORIES from './categories.js';

/**
 * The folder of the shared fragments: for a draft page the review pages' one —
 * /us/en/drafts/fragments/ for any page under /us/en/drafts/ (also in a subfolder, e.g.
 * /us/en/drafts/standardisation/), the folder next to the page under /drafts/ (e.g.
 * /drafts/astha/pages/fragments/) — else the site's /us/en/fragments/.
 */
function fragmentsFolder() {
  const { pathname } = window.location;
  if (pathname.startsWith('/us/en/drafts/')) return '/us/en/drafts/fragments/';
  if (pathname.startsWith('/drafts/')) return `${pathname.replace(/\/[^/]*$/, '')}/fragments/`;
  return '/us/en/fragments/';
}

function button(className, label) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = className;
  el.setAttribute('aria-label', label);
  return el;
}

/**
 * The pop-up: the fragment's sections after the tile, a close button in its corner; it closes
 * with the button, Escape (the dialog's own) or a click on the dimmed page around it.
 */
function buildDialog(sections) {
  const dialog = document.createElement('dialog');
  dialog.className = 'procare-dialog';
  const body = document.createElement('div');
  body.className = 'procare-dialog-body';
  body.append(...sections);
  const heading = body.querySelector('h1, h2, h3');
  if (heading && heading.id) dialog.setAttribute('aria-labelledby', heading.id);
  const close = button('procare-dialog-close', 'Close');
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.append(close, body);
  return dialog;
}

async function procareTile(main) {
  const unit = toClassName(getMetadata('procare'));
  if (!unit) return;
  const fragment = await loadFragment(`${fragmentsFolder()}stryker/${unit}/en/procare-tile`);
  if (!fragment) return;
  const [first, ...rest] = [...fragment.children].filter((el) => el.classList.contains('section'));
  const media = first && (first.querySelector('picture') || first.querySelector('img'));
  if (!media) return;
  const img = media.tagName === 'IMG' ? media : media.querySelector('img');

  const section = document.createElement('div');
  section.className = 'section procare';
  section.dataset.sectionStatus = 'loaded';
  const tile = document.createElement('div');
  tile.className = 'procare-tile';
  const open = button('procare-open', (img && img.alt) || 'ProCare');
  const arrow = document.createElement('span');
  arrow.className = 'procare-arrow';
  open.append(media, arrow);
  tile.append(open);
  section.append(tile);
  if (rest.length) {
    const dialog = buildDialog(rest);
    open.setAttribute('aria-haspopup', 'dialog');
    open.addEventListener('click', () => dialog.showModal());
    section.append(dialog);
  }
  // after the page content, before the small print (stryker.com: the tiles above the
  // disclaimers)
  const disclaimer = main.querySelector(':scope > .section.disclaimer');
  main.insertBefore(section, disclaimer);
}

/** The page's `Related categories` values (comma-separated: `off`, `tag order`). */
const categoryFlags = () => getMetadata('related-categories').toLowerCase().split(',')
  .map((v) => v.trim());

/**
 * The page's Related categories: the portfolio pages of its category tags (page metadata
 * `tags`, categories.js), the broader ones first (portfolio, capability, specialty), then in the
 * page's tag order, each once (as stryker.com lists them). A page whose `Related categories` has
 * `tag order` (its tags written in the order stryker.com lists them: Vitoss's Biologics before
 * Trauma) lists them in its tag order only.
 * @returns {{name: string, link: string}[]} The categories
 */
function relatedCategories() {
  // (EDS writes the `tags` row as one article:tag meta per tag)
  const tags = getMetadata('article:tag').split(',').map((t) => t.trim()).filter(Boolean);
  const tagOrder = categoryFlags().includes('tag order');
  const seen = new Set();
  return tags.map((tag, i) => [CATEGORIES[tag], i])
    .filter(([category]) => category)
    .sort((a, b) => (tagOrder ? 0 : a[0].depth - b[0].depth) || a[1] - b[1])
    .map(([category]) => category)
    .filter(({ link }) => !seen.has(link) && seen.add(link));
}

/** The categories as a list of links (one per line). */
function categoryList(categories) {
  const list = document.createElement('ul');
  list.className = 'product-summary-categories';
  categories.forEach(({ name, link }) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = link;
    a.textContent = name;
    li.append(a);
    list.append(li);
  });
  return list;
}

/**
 * The product summary row (stryker.com #product-detail-container): Columns two equal right after
 * the hero (the first block of the section after the hero's and its desktop-only / mobile-only
 * image sections, a hero fragment's included; of the
 * first section when the page has no hero), the short description in its first cell, the right
 * half's own content (if any) in the second. The template adds the Contact button at the top of
 * the second cell (page metadata `Contact`, its link) and the Related categories at its end
 * (relatedCategories; none with `Related categories: off`).
 * @param {Element} main The main element
 */
function productSummary(main) {
  const contact = getMetadata('contact');
  const off = categoryFlags().includes('off');
  const categories = off ? [] : relatedCategories();
  if (!contact && !categories.length) return;
  const sections = [...main.querySelectorAll(':scope > .section')].filter((s) => s.children.length);
  // (a hero from a fragment, not loaded yet: the page's first section is that fragment)
  let hero = sections.findIndex((s) => s.querySelector('.hero-corp'));
  if (hero < 0 && sections[0] && sections[0].querySelector('.block')?.matches('.fragment')) hero = 0;
  // (no hero block: the page title and its image as text, Target Tetra; the summary row is the
  // first section holding a block)
  // (a carousel's slides, Malis's split slides under its title, come before the summary row)
  const firstBlock = sections.findIndex((s) => s.querySelector('.block') && !s.matches('.carousel, .carousel-corp-container'));
  if (hero < 0 && firstBlock > 0) hero = firstBlock - 1;
  // (the hero's image as its own desktop-only / mobile-only sections, under a hero without
  // one: Trevo NXT, Reprocessed HARMONIC; the summary row is the next section after them)
  const after = sections.slice(hero + 1).filter((s) => !s.matches('.desktop-only, .mobile-only, .carousel, .carousel-corp-container'));
  // (a banner fragment between the hero and the summary row, Niagara's "Now sold by VB Spine":
  // stryker.com sets it in the hero area, so the summary row is the section after it)
  const only = (s) => s.querySelectorAll('.block').length === 1 && s.querySelector('.block').matches('.fragment');
  const banner = after[0] && after[1] && only(after[0]) && sections[hero]?.querySelector('.hero-corp')
    && after[1].querySelector('.block')?.matches('.columns.columns-50-50');
  const section = banner ? after[1] : after[0];
  const block = section && section.querySelector('.block');
  const cells = block && block.matches('.columns.columns-50-50') && block.children.length === 1
    ? [...block.firstElementChild.children] : [];
  if (cells.length !== 2) return;
  block.classList.add('product-summary');
  const cell = cells[1];
  if (contact) {
    const p = document.createElement('p');
    p.className = 'button-wrapper product-summary-contact';
    const a = document.createElement('a');
    a.className = 'button primary';
    a.href = contact;
    a.textContent = 'Contact';
    p.append(a);
    cell.prepend(p);
  }
  if (categories.length) {
    const title = document.createElement('h2');
    title.className = 'product-summary-categories-title';
    title.textContent = 'Related categories';
    cell.append(title, categoryList(categories));
  }
}

/**
 * A Related categories component authored in the page (an h3 "Related categories", 3D Systems:
 * stryker.com's .tagcrumb in a column): the page's categories under it, as in the summary row.
 * @param {Element} main The main element
 */
function authoredCategories(main) {
  const titles = [...main.querySelectorAll('h3')]
    .filter((h) => h.textContent.trim() === 'Related categories' && !h.closest('.product-summary'));
  if (!titles.length) return;
  const categories = relatedCategories();
  titles.forEach((h) => {
    if (!categories.length) {
      h.remove();
      return;
    }
    h.classList.add('product-summary-categories-title');
    h.after(categoryList(categories));
  });
}

export default function decorate(doc) {
  if (!doc.body.classList.contains('standardised')) return;
  productSummary(doc.querySelector('main'));
  authoredCategories(doc.querySelector('main'));
  // a stryker.com news article reviewed as the standard pages: its date line at the top
  // (`first-published`, as on the news pages; stryker.com .c-publish-date "26-Aug-2021")
  if (getMetadata('first-published')) decorateFirstPublished(doc);
  if (!getMetadata('procare')) return;
  const main = doc.querySelector('main');
  // below the fold: once the page has loaded
  const start = () => procareTile(main);
  if (doc.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}
