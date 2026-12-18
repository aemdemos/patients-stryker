import { loadCSS } from '../../scripts/aem.js';
import decorateDMAssets from '../../scripts/dm-support.js';
import decorateMapLinks from '../../scripts/map-embed.js';
import { setupHoverVideoPlayback } from '../video/video.js';

// YouTube link signatures (watch, short youtu.be and nocookie embeds)
const YOUTUBE = /(?:youtube(?:-nocookie)?\.com|youtu\.be)/i;

/**
 * Extracts the 11-character video id from a YouTube URL (watch?v=, youtu.be/ID,
 * /embed/ID, /shorts/ID).
 * @param {string} href the authored YouTube URL
 * @returns {string} the id, or '' when there is none
 */
function youTubeId(href) {
  try {
    const url = new URL(href, window.location.href);
    if (url.searchParams.get('v')) return url.searchParams.get('v');
    const m = url.pathname.match(/\/(?:embed|shorts|v)\/([\w-]{11})|^\/([\w-]{11})$/);
    return (m && (m[1] || m[2])) || '';
  } catch {
    return '';
  }
}

/**
 * Renders a YouTube link that stands alone in its paragraph as a 16:9 nocookie player,
 * the embed the video block uses (blocks cannot nest, so columns renders its own).
 * Descriptive link text becomes the player title.
 * @param {Element} block The columns block
 */
function decorateYouTube(block) {
  block.querySelectorAll('p > a[href]').forEach((a) => {
    const p = a.parentElement;
    const text = a.textContent.trim();
    if (!YOUTUBE.test(a.href) || p.textContent.trim() !== text) return;
    // in `media-pair`, a link alone right under an image is that image's link (an image that
    // opens the video on YouTube, stryker.com SKILL Assist MAX), not a player
    const prev = p.previousElementSibling;
    if (block.classList.contains('media-pair') && prev?.matches('p') && prev.querySelector(':scope > picture')) return;
    const id = youTubeId(a.href);
    if (!id) return;

    const wrapper = document.createElement('div');
    wrapper.className = 'columns-youtube';
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
    iframe.title = /^https?:\/\//i.test(text) ? 'YouTube video player' : text;
    iframe.loading = 'lazy';
    iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen');
    iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    wrapper.append(iframe);
    p.replaceWith(wrapper);
  });
}

// the box variants (columns-corp.css): which cells hold a coloured text box, and whether the
// box is the cell's text (`-last`, `-2`, `-all`) or only its first line (`-lead`)
const BOX_VARIANT = /\b(?:(?:gray|purple)-last|gray-2|(?:gray|boxed|blue)-all|(?:gold|dark|blue|white)-lead)\b/;
// variants that include a box variant (their CSS groups with it, columns-corp.css): jr45
// faculty and MIS product details (grey last cell), CLOUT grey cards (every cell), SKILL
// NeuroElite gold lead bar
const BOX_BUNDLES = {
  faculty: 'gray-last',
  'product-details': 'gray-last',
  'gray-cards': 'gray-all',
  'gold-lead-copy': 'gold-lead',
};
// the standard choices (Block options panel): a box colour, in the last cell unless box-first /
// box-all says otherwise
const BOX_COLOUR = /\bbox-(?:white|gray|gold|blue|purple|teal|dark|dark-blue-gradient|dark-purple-gradient)\b/;
const MEDIA = '.columns-img-col, .columns-youtube, .dm-video-wrapper';
const HOME_DIGITAL_STAT_COLOURS = new Set(['blue', 'purple', 'teal', 'orange', 'gray']);
const HOME_DIGITAL_DEFAULT_STAT_COLOURS = ['teal', 'purple', 'gray'];
const HOME_DIGITAL_STAT_CONFIG = /^(blue|purple|teal|orange|gray|grey)\s*\|\s*(\d+(?:\.\d+)?)%$/i;

/**
 * Box variants: the boxed part of a cell, its text below any image or video it opens with
 * (or, for `-lead`, its first line of text), goes in a div.columns-box, as the source's
 * coloured text box. Cells without text are left as they are. The standard choices
 * (box-white … box-dark-purple-gradient, with box-first / box-all) box the cell's text the same
 * way; the older combined names (gray-last, boxed-all …) keep working.
 * @param {Element} block The columns block
 */
function decorateBoxes(block) {
  const bundle = Object.keys(BOX_BUNDLES).find((name) => block.classList.contains(name));
  const match = block.className.match(BOX_VARIANT);
  let variant = match ? match[0] : BOX_BUNDLES[bundle];
  const standard = !variant && BOX_COLOUR.test(block.className);
  if (standard) {
    variant = ['box-all', 'box-first'].find((c) => block.classList.contains(c)) || 'box-last';
  }
  if (!variant) return;
  const boxEnd = block.classList.contains('box-end');
  const boxStart = block.classList.contains('box-start');
  [...block.children].forEach((row) => {
    const cells = [...row.children];
    let targets = cells;
    if (variant.endsWith('-last')) targets = cells.slice(-1);
    else if (variant === 'box-first') targets = cells.slice(0, 1);
    else if (variant.endsWith('-2')) targets = cells.slice(1, 2);
    targets.filter((cell) => cell.textContent.trim()).forEach((cell) => {
      // a cell's content, with the standard choices its loose text included: a cell with one
      // paragraph holds its text without the <p> (EDS unwraps it), which is boxed the same way
      // (the older names keep boxing elements only, as on the pages that use them today)
      const content = (standard ? [...cell.childNodes] : [...cell.children])
        .filter((n) => n.nodeType === Node.ELEMENT_NODE || n.textContent.trim());
      const isElement = (n) => n.nodeType === Node.ELEMENT_NODE;
      const isText = (n) => !(isElement(n) && n.matches(MEDIA)) && n.textContent.trim();
      let start = content.findIndex(isText);
      if (start < 0) return;
      // `box-start`: the box starts at the line (a horizontal rule) the author puts in the cell;
      // the text above it sits over the box (stryker.com third-annual DE&I Summit: an intro
      // line, then the quote in a dimensional box, then the article text). The line itself
      // isn't shown; with `box-end` the next line ends the box.
      if (boxStart) {
        const open = content.findIndex((el, i) => i >= start && isElement(el) && el.tagName === 'HR');
        if (open >= 0) {
          content[open].remove();
          start = content.findIndex((n, i) => i > open && isText(n));
          if (start < 0) return;
        }
      }
      // the box ends at the next image or video (jr45: the "Watch …" box above the episode video)
      const isMedia = (n) => isElement(n) && (n.matches(MEDIA) || !!n.querySelector(MEDIA));
      let end = content.findIndex((el, i) => i > start && isMedia(el));
      // `box-end`: the box ends at the line (a horizontal rule) the author puts in the cell; the
      // text after it sits below the box (stryker.com Complex Instability: the quote, name and
      // place boxed, the consultant note under it). The line itself isn't shown.
      const rule = boxEnd ? content.findIndex((el, i) => i > start && isElement(el) && el.tagName === 'HR') : -1;
      if (rule > 0 && (end < 0 || rule < end)) {
        end = rule;
        content[rule].remove();
      }
      const nodes = variant.endsWith('-lead') && rule < 0 ? [content[start]] : content.slice(start, end < 0 ? undefined : end);
      const box = document.createElement('div');
      box.className = 'columns-box';
      nodes[0].before(box);
      box.append(...nodes);
    });
  });
}

/**
 * boxed-items: each heading and the text under it, up to the next heading, image or video, go
 * in their own div.columns-box, as stryker.com's one dimensional box per item (Mako
 * SmartRobotics overview Q Guidance features); a heading right above an image is a title box
 * on its own ("Mako Spine with Copilot's automatic depth stop*").
 * @param {Element} block The columns block
 */
function decorateItemBoxes(block) {
  if (!block.classList.contains('boxed-items')) return;
  const isMedia = (el) => el.matches(MEDIA) || !!el.querySelector(MEDIA);
  block.querySelectorAll(':scope > div > div').forEach((cell) => {
    let box = null;
    [...cell.children].forEach((el) => {
      if (el.matches('h1, h2, h3, h4, h5, h6')) {
        box = document.createElement('div');
        box.className = 'columns-box';
        el.before(box);
      } else if (isMedia(el)) {
        box = null;
      }
      if (box) box.append(el);
    });
  });
}

/**
 * white-lead: the white first-line boxes of one row are as tall as the tallest of them while
 * the cells sit side by side, so the images and text under them line up (customer review,
 * Mako "More integrated technologies": "Mako Spine with Copilot's automatic depth stop*" two
 * lines, "MICS 3" one). The height goes in --columns-lead-height on the row (columns-corp.css);
 * stacked cells (phones) keep their own height.
 * @param {Element} block The columns block
 */
function equaliseLeadBoxes(block) {
  if (!block.classList.contains('white-lead') || !window.ResizeObserver) return;
  [...block.children].forEach((row) => {
    const boxes = [...row.querySelectorAll(':scope > div > .columns-box')];
    if (boxes.length < 2) return;
    const fit = () => {
      row.style.removeProperty('--columns-lead-height');
      const tops = boxes.map((box) => Math.round(box.getBoundingClientRect().top));
      if (tops.some((top) => top !== tops[0])) return;
      const height = Math.max(...boxes.map((box) => box.getBoundingClientRect().height));
      row.style.setProperty('--columns-lead-height', `${height}px`);
    };
    new ResizeObserver(fit).observe(row);
  });
}

/**
 * Consumes the optional italic "Color | 83%" line after each home-digital stat.
 * Without a valid line, the stat keeps the legacy positional colour and a 100% fill.
 * @param {Element} block The columns block
 */
function decorateHomeDigitalStats(block) {
  if (!block.classList.contains('home-digital')) return;
  const copy = block.querySelector(':scope > div > div:first-child');
  if (!copy) return;
  const stats = [...copy.children].filter((element) => {
    const strong = element.matches('p') && element.querySelector(':scope > strong:first-child');
    return strong && element.textContent.trim() !== strong.textContent.trim();
  });

  stats.forEach((stat, index) => {
    const config = stat.nextElementSibling;
    const italic = config?.matches('p') && config.querySelector(':scope > em:only-child');
    const match = italic && italic.textContent.trim().match(HOME_DIGITAL_STAT_CONFIG);
    let colour = HOME_DIGITAL_DEFAULT_STAT_COLOURS[index] || 'gray';
    let fill = 100;

    if (match) {
      const authoredColour = match[1].toLowerCase().replace('grey', 'gray');
      const authoredFill = Number.parseFloat(match[2]);
      if (HOME_DIGITAL_STAT_COLOURS.has(authoredColour)
        && Number.isFinite(authoredFill) && authoredFill >= 0 && authoredFill <= 100) {
        colour = authoredColour;
        fill = authoredFill;
        config.remove();
      }
    }

    stat.classList.add('columns-home-stat', `columns-home-stat-${colour}`);
    stat.style.setProperty('--columns-home-stat-fill', `${fill}%`);
  });
}

let accordionCount = 0;

/**
 * accordions: in each cell, a heading and the content under it (up to the next heading, image or
 * video) are an accordion item, open to start with, as stryker.com's c-accordion panels in a
 * column grid (Pangea plate groups: "Humerus", "PeriPRO femur" …, each under its plate image).
 * The heading keeps its place in the page outline, with the toggle button inside it (the
 * WAI-ARIA accordion pattern); a click folds or opens its panel (columns-corp.css draws the
 * "-" / "+" marker and the line under the item).
 * @param {Element} block The columns block
 */
function decorateAccordions(block) {
  if (!block.classList.contains('accordions')) return;
  const isMedia = (el) => el.matches(MEDIA) || !!el.querySelector(MEDIA);
  block.querySelectorAll(':scope > div > div').forEach((cell) => {
    let panel = null;
    [...cell.children].forEach((el) => {
      if (el.matches('h2, h3, h4, h5, h6')) {
        accordionCount += 1;
        const item = document.createElement('div');
        item.className = 'columns-accordion';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'columns-accordion-toggle';
        button.setAttribute('aria-expanded', 'true');
        panel = document.createElement('div');
        panel.className = 'columns-accordion-panel';
        panel.id = `columns-accordion-${accordionCount}`;
        button.setAttribute('aria-controls', panel.id);
        button.append(...el.childNodes);
        el.append(button);
        el.classList.add('columns-accordion-heading');
        el.before(item);
        item.append(el, panel);
        const itemPanel = panel;
        button.addEventListener('click', () => {
          const open = button.getAttribute('aria-expanded') !== 'true';
          button.setAttribute('aria-expanded', String(open));
          itemPanel.hidden = !open;
        });
      } else if (isMedia(el)) {
        panel = null;
      } else if (panel) {
        panel.append(el);
      }
    });
  });
}

export default async function decorate(block) {
  if (block.classList.contains('home-digital')) {
    await loadCSS(`${window.hlx.codeBasePath}/blocks/columns/columns-home.css`);
  }
  // convert DM links to <picture>/<video> before restructuring — the canvas
  // re-renders fields from source, so run here (idempotent), not just decorateMain
  decorateDMAssets(block);
  decorateHomeDigitalStats(block);
  if (block.classList.contains('home-digital')) setupHoverVideoPlayback(block);
  decorateYouTube(block);
  // a lone Google Maps link (e.g. contact info | map) becomes an embedded map
  decorateMapLinks(block);

  const cols = [...block.firstElementChild.children];
  block.classList.add(`columns-${cols.length}-cols`);

  // text-only columns (no image, plain section, not 50-50) use smaller mobile
  // type than the image/variant layouts — tag them so the CSS can target a
  // single class instead of a chain of :not()/:has() conditions.
  const variantSection = block.closest('.serif, .light-gray, .dark');
  if (!block.querySelector('picture') && !block.classList.contains('columns-50-50') && !variantSection) {
    block.classList.add('columns-text');
  }

  // Published content sometimes flattens citation superscripts inside compact
  // code callouts (e.g. "...sinusitis4" instead of "...sinusitis<sup>4</sup>").
  // Rebuild the trailing citation as <sup> so footnote linking can run normally.
  if (block.closest('.section.compact')) {
    block.querySelectorAll('p > code').forEach((code) => {
      if (code.querySelector('sup')) return;

      const raw = code.textContent || '';
      const match = raw.match(/^(.*?)(\d+(?:\s*,\s*\d+)*)\s*$/);
      if (!match) return;

      const body = match[1];
      const refs = match[2];
      if (!/[A-Za-z)]\s*$/.test(body)) return;

      const sup = document.createElement('sup');
      sup.textContent = refs.replace(/\s+/g, '');
      code.replaceChildren(document.createTextNode(body), sup);
    });
  }

  [...block.children].forEach((row) => {
    [...row.children].forEach((col) => {
      // The DA/EW canvas wraps each field in an inline editor that re-renders from
      // source, overwriting a converted DM <picture>/<video> with the raw link.
      // Climb out of any wrappers that hold ONLY this media (the editor mount, or
      // the authored <p>) up to the column cell, then drop it into a clean <p> so
      // no editable mount point remains over it and the img-col styling still
      // applies. Only single-media wrappers are unwrapped, so cell text is never
      // touched; harmless on the published site.
      col.querySelectorAll('picture, .dm-video-wrapper').forEach((media) => {
        let node = media;
        while (node.parentElement
          && node.parentElement !== col
          && node.parentElement.childElementCount === 1
          && node.parentElement.textContent.trim() === '') {
          node = node.parentElement;
        }
        if (node !== media && node.parentElement === col) {
          if (col.childElementCount === 1) {
            // image-only cell (e.g. 50-50): drop the media straight into the cell
            // so the tagging below marks the CELL as .columns-img-col — matching
            // the published structure that layout rules target (e.g. the zip theme
            // absolutely-positions .columns-50-50 > div > div.columns-img-col).
            node.replaceWith(media);
          } else {
            // mixed cell (e.g. icon-grid): keep the image as a block-level <p>
            // sibling so it and the text paragraphs stay siblings (img-col ~ p).
            const p = document.createElement('p');
            p.append(media);
            node.replaceWith(p);
          }
        }
      });

      const pic = col.querySelector('picture');
      if (pic) {
        const picWrapper = pic.closest('p') || pic.parentElement;
        if (picWrapper && picWrapper.children.length === 1 && picWrapper.textContent.trim() === '') {
          // picture is the only content of its own wrapper (a <p> or a <div>),
          // whether or not that wrapper has heading/text siblings elsewhere in the column
          picWrapper.classList.add('columns-img-col');
        }
      }

      // media-pair: each image sits in its own paragraph, and a link alone on the line
      // after it makes the image clickable (DM image links can't also carry the page
      // href); the link text becomes the image link's name and the text line goes
      if (block.classList.contains('media-pair')) {
        col.querySelectorAll(':scope > p').forEach((p) => {
          const picture = p.querySelector(':scope > picture');
          if (!picture || p.children.length !== 1 || p.textContent.trim()) return;
          p.classList.add('columns-img-col');
          const next = p.nextElementSibling;
          const link = next && next.matches('p') && next.querySelector(':scope > a[href]:only-child');
          if (!link || next.textContent.trim() !== link.textContent.trim()) return;
          const a = document.createElement('a');
          a.href = link.href;
          if (link.target) a.target = link.target;
          if (link.rel) a.rel = link.rel;
          a.setAttribute('aria-label', link.textContent.trim());
          a.append(picture);
          p.append(a);
          next.remove();
        });
      }

      // fully Bold paragraphs (labels, questions) and Heading 1/2s are tagged so styles can
      // tell them from text that only opens in bold (e.g. "John: …"), which CSS cannot
      col.querySelectorAll('p, h1, h2').forEach((el) => {
        const strong = el.querySelector(':scope > strong:only-child');
        // …or Bold line by line (one Bold per line around the line breaks, as the importer and
        // the DA editor write it: ASC "**Mako SmartRobotics™**<br>**robotic-arm assisted
        // surgery**"), with no plain and no Italic words; not a Heading 1 (a cell title, not
        // a stat number: jr45 "Who, why and how?" over its Bold second line)
        const boldLines = el.tagName !== 'H1' && el.querySelector(':scope > br')
          && [...el.childNodes].every((n) => n.nodeName === 'BR' || (n.nodeType === 3 && !n.textContent.trim())
            || (n.nodeName === 'STRONG' && !n.querySelector('em, i')));
        // a Heading 1 all in gold with no digit is a cell title, not a stat number (jr45 "Who,
        // why and how? Exploring partial knee procedures", 4vw)
        const goldTitle = el.tagName === 'H1' && strong?.querySelector('em, i') && !/\d/.test(el.textContent);
        const wholeBold = strong && strong.textContent.trim() === el.textContent.trim();
        if (!goldTitle && (wholeBold || boldLines)) {
          el.classList.add('columns-bold');
        }
      });

      // fully Italic Heading 2/3s too (Large Headline Egyptienne lines): every word in
      // italic, however the italic is split (the DA editor ends an italic run at each line
      // break)
      col.querySelectorAll('h2, h3').forEach((el) => {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let italic = false;
        let plain = false;
        while (walker.nextNode()) {
          const node = walker.currentNode;
          if (node.textContent.trim()) {
            if (node.parentElement.closest('em, i') && el.contains(node.parentElement.closest('em, i'))) {
              italic = true;
            } else plain = true;
          }
        }
        if (italic && !plain) el.classList.add('columns-italic');
      });

      // a Heading 2 all in Bold with a gold (Bold + Italic) part and no plain words (stryker.com
      // ASC operating room "A. Mako": a Futura bold heading with a gold letter), not the
      // two-tone display heading (gold words + plain serif words)
      col.querySelectorAll('h2').forEach((el) => {
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        const found = { plain: false, bold: false, gold: false };
        while (walker.nextNode()) {
          const node = walker.currentNode;
          if (node.textContent.trim()) {
            const inBold = el.contains(node.parentElement.closest('strong, b'));
            const inItalic = el.contains(node.parentElement.closest('em, i'));
            if (!inBold) found.plain = true;
            else if (inItalic) found.gold = true;
            else found.bold = true;
          }
        }
        if (found.gold && found.bold && !found.plain) el.classList.add('columns-bold-gold');
      });

      // Headings in one font: fully gold (Bold + Italic) Heading 1/2, or a Heading 1 with a
      // gold number alone on its first line (gold part with a digit, then a line break; a gold
      // first line of words is a title line: jr45 "What would you do?") - styles give
      // these their own line spacing and sizing
      col.querySelectorAll('h1, h2').forEach((heading) => {
        const first = heading.firstElementChild;
        const gold = first && first.matches('em, strong')
          && first.querySelector(':scope > :is(em, strong):only-child');
        const text = heading.textContent.trim();
        if (!gold || !text.startsWith(first.textContent.trim())) return;
        if (heading.children.length === 1 && first.textContent.trim() === text) {
          heading.classList.add('columns-gold');
        } else if (heading.tagName === 'H1' && first.nextSibling && first.nextSibling.nodeName === 'BR'
          && /\d/.test(first.textContent)) {
          heading.classList.add('columns-number');
        }
      });
    });
  });

  decorateBoxes(block);
  decorateItemBoxes(block);
  decorateAccordions(block);
  equaliseLeadBoxes(block);

  // large-numbers (corp): the stat numbers count up from 0 when the row scrolls into view, as
  // stryker.com's number counters do (Connected OR "10.8 / 8.3 / 5.9")
  if (block.classList.contains('large-numbers')) {
    import('../statistics/statistics.js').then(({ setupCountUp }) => {
      // count in the innermost Bold/Italic element so the gold Bold + Italic formatting stays
      setupCountUp(block, 'h1.columns-bold', (el) => el.querySelector(':is(em, strong) > :is(em, strong)')
        || el.querySelector('em, strong') || el);
    });
  }
}
