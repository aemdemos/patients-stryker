import { createOptimizedPicture, loadCSS } from '../../scripts/aem.js';
import decorateDMAssets, { isDMSrc } from '../../scripts/dm-support.js';
import {
  fetchPlaceholders, fetchQueryIndex, getLocalePrefix, toIndexPath,
} from '../../scripts/utils.js';
import {
  isVideoUrl,
  resetVideoPlayback,
  setupHoverVideoPlayback,
  videoPlayerFor,
} from '../video/video.js';
import { rememberCardClick } from '../../scripts/corp.js';

const HOME_VARIANTS = [
  'home-categories',
  'home-innovation',
  'home-brands',
  'home-news',
  'home-careers',
];
const HOME_COLOUR_VARIANTS = ['home-categories', 'home-news', 'home-careers'];
const HOME_CARD_COLOURS = new Set(['blue', 'purple', 'teal', 'orange']);

/**
 * video variant: the player for a cell that holds only a video — a Dynamic Media player
 * (rendered by decorateDMAssets) or a single YouTube/DM link. Null for any other cell.
 * @param {Element} cell a card cell
 * @returns {HTMLElement|null}
 */
function videoIn(cell) {
  const text = cell.textContent.trim();
  const dm = cell.querySelectorAll('.dm-video-wrapper');
  if (dm.length === 1 && text === dm[0].textContent.trim()) return dm[0];
  const links = cell.querySelectorAll('a[href]');
  if (links.length !== 1 || cell.querySelector('picture, img')) return null;
  if (text !== links[0].textContent.trim()) return null;
  return videoPlayerFor(links[0]);
}

function buildCardCells(entry, href, ctaLabel) {
  const imageCell = document.createElement('div');
  // the page's share image, not a card thumbnail: shown in the card frame (cards-corp.css)
  imageCell.dataset.fromIndex = '';
  if (entry.image && isDMSrc(entry.image)) {
    // authored DM images are bare links; decorateDMAssets renders them (URL text → empty alt)
    const dmLink = document.createElement('a');
    dmLink.href = entry.image;
    dmLink.textContent = entry.image;
    imageCell.append(dmLink);
  } else if (entry.image) {
    const picture = document.createElement('picture');
    const img = document.createElement('img');
    img.src = entry.image;
    // the title right below names the card; the image link is hidden from AT
    img.alt = '';
    img.loading = 'lazy';
    picture.append(img);
    imageCell.append(picture);
  }

  const body = document.createElement('div');
  const h3 = document.createElement('h3');
  const titleLink = document.createElement('a');
  titleLink.href = href;
  titleLink.textContent = entry.title;
  h3.append(titleLink);
  body.append(h3);
  if (entry.description) {
    const p = document.createElement('p');
    p.textContent = entry.description;
    body.append(p);
  }
  const ctaP = document.createElement('p');
  const cta = document.createElement('a');
  cta.href = href;
  cta.className = 'link-strong';
  cta.textContent = ctaLabel;
  ctaP.append(cta);
  body.append(ctaP);

  return [imageCell, body];
}

/* Rows authored as a single page link are filled from the query index;
   links to pages not (yet) published are dropped. In the video variant a lone
   video link is a video tile, not a page. */
async function hydrateLinkRows(block) {
  const linkRows = [...block.children].filter((row) => {
    const links = row.querySelectorAll('a[href]');
    return links.length === 1 && !row.querySelector('picture, img, h1, h2, h3, h4, h5, h6')
      && row.textContent.trim() === links[0].textContent.trim()
      && !isVideoUrl(links[0].getAttribute('href'));
  });
  if (!linkRows.length) return;

  const prefix = getLocalePrefix();
  const [index, placeholders] = await Promise.all([
    fetchQueryIndex(prefix),
    fetchPlaceholders(prefix),
  ]);
  // the `read-more` option: "Read More", as stryker.com's article teasers (e.g. The history
  // of cutting blades); otherwise "Learn more"
  const ctaLabel = block.classList.contains('read-more')
    ? placeholders.readMore || 'Read More'
    : placeholders.learnMore || 'Learn more';
  linkRows.forEach((row) => {
    const path = toIndexPath(row.querySelector('a').getAttribute('href'));
    const entry = index.get(path);
    if (!entry?.title) {
      row.remove();
      return;
    }
    row.replaceChildren(...buildCardCells(entry, path, ctaLabel));
  });
}

/**
 * Cards Corp: one row per card — an image cell and a body cell (H3, text, CTA).
 * The image links to the card's last link ("Learn more", else the H3 link), like the
 * source Related Products teasers.
 * text variant: the first cell holds the title (gold band) instead of an image.
 * video variant: a cell holding only a YouTube/Dynamic Media link is an inline player.
 * A row holding only a page link is built from that page's query-index entry.
 * Options (docs/standardisation/cards-corp.md; styled in review on draft pages): `title-above`
 * puts each card's title above its image; `no-text` shows only the images, each linked to the
 * card's link (then the image link is the card's only visible link, so it stays focusable).
 * Clicking a card's link to a page on this site gives that page a back link here (corp.js).
 * @param {Element} block The block element
 */
// in review (draft pages): a card's own box colour — a card row may start with a cell holding
// one colour name (e.g. "Gold gradient", "box-teal-gradient"); the card's text box takes it over
// the row's Card box (stryker.com's coloured cards: one colour per card)
const CARD_COLOURS = new Set(['white', 'gray', 'gold', 'blue', 'teal', 'purple', 'dark',
  'gold-gradient', 'blue-gradient', 'purple-gradient', 'black', 'pale-gray', 'mid-gray',
  'dark-gold', 'gray-gradient', 'teal-gradient', 'orange-gradient']);
const COLOUR_WORDS = {
  'light-gray': 'gray',
  'dark-gray': 'dark',
  'dark-blue-gradient': 'blue-gradient',
  'dark-purple-gradient': 'purple-gradient',
  'dark-teal-gradient': 'teal-gradient',
  'dark-orange-gradient': 'orange-gradient',
  'golden-gradient': 'gold-gradient',
};

/**
 * The colour class of a card row's optional leading colour cell, or ''.
 * @param {Element} cell The row's first cell
 * @param {number} cells The number of cells in the row
 * @param {Element} block The cards block
 * @returns {string} The box class (box-…), or ''
 */
function cardColour(cell, cells, block) {
  const homeColour = HOME_COLOUR_VARIANTS.some((name) => block.classList.contains(name));
  if ((!homeColour && !document.body.classList.contains('standardised')) || cells < 2 || !cell) {
    return '';
  }
  if (cell.querySelector('picture, img, a, iframe, video')) return '';
  const word = cell.textContent.trim().toLowerCase().replace(/\s+/g, '-').replace(/grey/g, 'gray')
    .replace(/^box-/, '');
  const name = COLOUR_WORDS[word] || word;
  const colours = homeColour ? HOME_CARD_COLOURS : CARD_COLOURS;
  if (!colours.has(name)) return '';
  return homeColour ? `cards-corp-label-${name}` : `box-${name}`;
}

let carouselId = 0;

function readCarouselVisible(block) {
  const desktop = [
    ['one-up', 1],
    ['two-up', 2],
    ['three-up', 3],
    ['four-up', 4],
    ['five-up', 5],
    ['six-up', 6],
  ].find(([name]) => block.classList.contains(name))?.[1] || 4;
  if (window.matchMedia('(width >= 1200px)').matches) return desktop;
  if (window.matchMedia('(width >= 900px)').matches) return Math.min(desktop, 3);
  if (window.matchMedia('(width >= 600px)').matches) return Math.min(desktop, 2);
  return 1;
}

function cardCarouselButton(className, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.setAttribute('aria-label', label);
  return button;
}

function setupCardCarousel(block, list) {
  if (!block.classList.contains('card-carousel')) return;

  carouselId += 1;
  list.id = `cards-corp-carousel-${carouselId}`;
  const items = [...list.children];
  const viewport = document.createElement('div');
  viewport.className = 'cards-corp-carousel-viewport';
  viewport.tabIndex = 0;
  viewport.append(list);

  const controls = document.createElement('div');
  controls.className = 'cards-corp-carousel-controls';
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Card carousel controls');
  const previous = cardCarouselButton('cards-corp-carousel-prev', 'Previous cards');
  const next = cardCarouselButton('cards-corp-carousel-next', 'Next cards');
  previous.setAttribute('aria-controls', list.id);
  next.setAttribute('aria-controls', list.id);
  controls.append(previous, next);

  const dots = document.createElement('div');
  dots.className = 'cards-corp-carousel-dots';
  dots.setAttribute('role', 'group');
  dots.setAttribute('aria-label', 'Carousel pages');
  const status = document.createElement('p');
  status.className = 'cards-corp-carousel-status';
  status.setAttribute('aria-live', 'polite');
  status.setAttribute('aria-atomic', 'true');

  const sectionTitle = block.closest('.section')?.querySelector('h2')?.textContent.trim();
  block.setAttribute('role', 'region');
  block.setAttribute('aria-roledescription', 'carousel');
  block.setAttribute('aria-label', sectionTitle ? `${sectionTitle} cards` : 'Cards');
  block.replaceChildren(viewport, controls, dots, status);
  if (!items.length) {
    viewport.tabIndex = -1;
    controls.hidden = true;
    dots.hidden = true;
    status.textContent = 'No cards available';
    return;
  }

  let page = 0;
  let starts = [0];
  let visible = Math.min(readCarouselVisible(block), items.length);
  let cardStep = 0;
  let scrollFrame = 0;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const update = () => {
    const lastPage = starts.length - 1;
    page = Math.max(0, Math.min(page, lastPage));
    const start = starts[page] || 0;
    const end = Math.min(start + visible, items.length);
    items.forEach((item, index) => {
      const shown = index >= start && index < end;
      if (!shown && item.contains(document.activeElement)) viewport.focus({ preventScroll: true });
      item.inert = !shown;
      item.setAttribute('aria-hidden', String(!shown));
      item.querySelectorAll('video').forEach((video) => {
        if (!shown) resetVideoPlayback(video);
      });
    });
    previous.disabled = page === 0;
    next.disabled = page === lastPage;
    controls.hidden = lastPage === 0;
    dots.hidden = lastPage === 0;
    viewport.tabIndex = lastPage === 0 ? -1 : 0;
    dots.querySelectorAll('button').forEach((button, index) => {
      button.setAttribute('aria-current', String(index === page));
    });
    status.textContent = `Showing cards ${start + 1} to ${end} of ${items.length}`;
  };

  const goTo = (nextPage, animate = true) => {
    page = Math.max(0, Math.min(nextPage, starts.length - 1));
    update();
    viewport.scrollTo({
      left: (starts[page] || 0) * cardStep,
      behavior: animate && !reducedMotion.matches ? 'smooth' : 'auto',
    });
  };

  const rebuildDots = () => {
    dots.replaceChildren();
    starts.forEach((_, index) => {
      const button = cardCarouselButton('', `Show card group ${index + 1} of ${starts.length}`);
      button.addEventListener('click', () => goTo(index));
      dots.append(button);
    });
  };

  const layout = () => {
    if (!viewport.clientWidth || !items.length) return;
    visible = Math.min(readCarouselVisible(block), items.length);
    const styles = getComputedStyle(list);
    const gap = Number.parseFloat(styles.columnGap) || 0;
    const width = Math.max(0, (viewport.clientWidth - (gap * (visible - 1))) / visible);
    const lastStart = Math.max(0, items.length - visible);
    const count = Math.ceil(items.length / visible);
    starts = Array.from({ length: count }, (_, index) => Math.min(index * visible, lastStart));
    starts = starts.filter((start, index) => index === 0 || start !== starts[index - 1]);
    cardStep = width + gap;
    list.style.setProperty('--cards-corp-carousel-card-width', `${width}px`);
    rebuildDots();
    goTo(page, false);
  };

  previous.addEventListener('click', () => goTo(page - 1));
  next.addEventListener('click', () => goTo(page + 1));
  viewport.addEventListener('keydown', (event) => {
    if (event.target !== viewport) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(page - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(page + 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      goTo(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      goTo(starts.length - 1);
    }
  });
  viewport.addEventListener('scroll', () => {
    if (scrollFrame) cancelAnimationFrame(scrollFrame);
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      if (!cardStep) return;
      const current = starts.reduce((nearest, start, index) => {
        const distance = Math.abs((start * cardStep) - viewport.scrollLeft);
        const nearestDistance = Math.abs((starts[nearest] * cardStep) - viewport.scrollLeft);
        return distance < nearestDistance ? index : nearest;
      }, 0);
      if (current !== page) {
        page = current;
        update();
      }
    });
  }, { passive: true });

  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(layout);
    observer.observe(viewport);
  } else {
    window.addEventListener('resize', layout);
  }
  requestAnimationFrame(layout);
}

function setupCardVideoPlayback(block) {
  if (!block.classList.contains('card-carousel')) return;
  block.querySelectorAll('.cards-corp-card-video').forEach((media) => {
    const card = media.closest('li');
    if (card) setupHoverVideoPlayback(card, media);
  });
}

function decorateHomeCardLinks(list) {
  list.querySelectorAll('li').forEach((li) => {
    const cta = li.querySelector('.cards-corp-card-body > p:last-child > a[href]');
    if (!cta || cta.textContent.trim() !== '→') return;
    cta.classList.add('cards-corp-arrow-only');
    const heading = li.querySelector('.cards-corp-card-body :is(h2, h3, h4, h5, h6)');
    if (heading?.textContent.trim()) {
      cta.setAttribute('aria-label', `Learn more about ${heading.textContent.trim()}`);
    }
  });
}

export default async function decorate(block) {
  if (HOME_VARIANTS.some((name) => block.classList.contains(name))) {
    await loadCSS(`${window.hlx.codeBasePath}/blocks/cards-corp/cards-corp-home.css`);
  }
  await hydrateLinkRows(block);

  // convert DM links to <picture>; the canvas re-renders fields from source, so re-run here
  decorateDMAssets(block);

  const isText = block.classList.contains('text');
  const isVideo = block.classList.contains('video');
  const imageOnly = block.classList.contains('no-text');

  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    const colour = cardColour(row.firstElementChild, row.children.length, block);
    if (colour) {
      li.classList.add(colour);
      row.firstElementChild.remove();
    }
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((div, i) => {
      const video = (isVideo || i === 0) && videoIn(div);
      if (video) {
        // lift the player out of the editor wrapper so the canvas can't re-render over it
        div.className = 'cards-corp-card-video';
        div.replaceChildren(video);
      } else if (isText && i === 0 && li.children.length > 1) div.className = 'cards-corp-card-title';
      else if (div.children.length === 1 && div.querySelector('picture')) div.className = 'cards-corp-card-image';
      else div.className = 'cards-corp-card-body';
    });
    ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    // dm-support.js already rendered DM images at native quality
    if (isDMSrc(img.src)) return;
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]));
  });

  ul.querySelectorAll('li').forEach((li) => {
    const cell = li.querySelector('.cards-corp-card-image');
    const picture = cell?.querySelector('picture');
    if (!picture) return;
    let link = picture.closest('a');
    // in review (draft pages): a card whose text opens with a link alone on its line, named as
    // its image (the alt text), links the image there, as Columns' "Linked images" do (stryker.com
    // Complex Instability's anchor products: linked images over an unlinked title)
    let imageLink = null;
    if (!link && document.body.classList.contains('standardised')) {
      const first = li.querySelector('.cards-corp-card-body > p:first-child');
      const a = first && first.querySelector(':scope > a[href]:only-child');
      const alt = (picture.querySelector('img')?.alt || '').trim().toLowerCase();
      if (a && alt && a.textContent.trim().toLowerCase() === alt
        && first.textContent.trim() === a.textContent.trim()) {
        imageLink = a;
        first.remove();
      }
    }
    const cta = imageLink || [...li.querySelectorAll('.cards-corp-card-body a[href]')].pop();
    if (!link && cta && (imageOnly || imageLink)) {
      link = document.createElement('a');
      link.href = cta.getAttribute('href');
      if (cta.target) link.target = cta.target;
      const img = picture.querySelector('img');
      if (!img?.alt) link.setAttribute('aria-label', cta.textContent.trim());
      picture.replaceWith(link);
      link.append(picture);
    } else if (!link && cta) {
      // duplicate of the card's CTA: keep it out of the tab order and the a11y tree
      link = document.createElement('a');
      link.href = cta.getAttribute('href');
      link.tabIndex = -1;
      link.setAttribute('aria-hidden', 'true');
      picture.replaceWith(link);
      link.append(picture);
    }
    // lift the image out of the editor wrapper so the canvas can't re-render over it
    cell.replaceChildren(link || picture);
  });

  if (block.classList.contains('title-above')) {
    ul.querySelectorAll('li').forEach((li) => {
      const image = li.querySelector('.cards-corp-card-image, .cards-corp-card-video');
      const title = li.querySelector('.cards-corp-card-body > :is(h1, h2, h3, h4, h5, h6, p):first-child');
      if (!image || !title) return;
      const above = document.createElement('div');
      above.className = 'cards-corp-card-title-above';
      above.append(title);
      image.before(above);
    });
  }

  if (HOME_VARIANTS.some((name) => block.classList.contains(name))) decorateHomeCardLinks(ul);
  block.replaceChildren(ul);
  setupCardCarousel(block, ul);
  setupCardVideoPlayback(block);

  // a card link to a page on this site: the page it opens shows a back link to this one
  block.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (a) rememberCardClick(a.href);
  });
}
