/*
 * www.stryker.com (corp) runtime. scripts.js imports this module only on pages whose
 * `site` metadata is `corp` (set once on `**` in the corp bulk metadata sheet), so
 * patients-stryker pages never load it and keep the patients code path unchanged.
 *
 * scripts.js calls in:
 *   loadEager(doc)          before decorateMain: body.corp (+ hcp-banner), styles/styles-corp.css
 *                           and the <block>-corp.css overlays of reused patients blocks
 *   decorateMain(main)      after the DM assets are rendered, before auto blocking
 *   decorateSections(main)  after the section metadata is applied, before the blocks are
 *                           decorated: builds blocks from section styles (accordion-panel)
 *   decorateLayout(main)    after the blocks are decorated: side-by-side columns (draft pages)
 *   loadTemplate(name)      template CSS + JS (+ <name>-themes.css when `theme` is set)
 *   loadFirstSections(main) instead of loading the first section eagerly
 *   loadHeader(doc) / loadFooter(doc) / loadLazy(doc) / decorateLastModified(main)
 */
import {
  buildBlock,
  decorateBlock,
  getMetadata,
  loadBlock,
  loadCSS,
  loadSection,
  waitForFirstImage,
} from './aem.js';
import { fitVideoFrame, previewDMLinkEditors } from './dm-support.js';
import decorateMapLinks from './map-embed.js';
import decorateSpanMarkers from './span-markers.js';
import previewTextMarkers from './span-markers-canvas.js';

/**
 * patients blocks reused on corp pages with a `blocks/<name>/<name>-corp.css` overlay.
 * Add a name here in the same PR that adds its overlay file.
 */
const CORP_BLOCK_STYLES = ['accordion', 'columns', 'marketo-form', 'panel', 'video', 'statistics', 'table', 'tabs', 'sticky-nav'];

/**
 * The pages that show the standardised look without the `standardised` metadata: the review
 * pages the customer reviews (the review folder and five product pages next to it), their
 * fragments, and the authoring panels' previews. Other drafts render as before. The authoring
 * panels' note reads the same list (tools/review-pages.js).
 */
const STANDARDISED_PATHS = /^\/(tools\/|us\/en\/drafts\/(standardisation\/|fragments\/|(mako-smartrobotics-overview|connected-or-operating-system|tpx-hd|pangea|lifepak-35)$))/;

/**
 * Marks the page as corp and loads the corp global styles before the page appears.
 * @param {Document} doc The document
 */
export async function loadEager(doc) {
  doc.body.classList.add('corp');
  // the standardised blocks and styles (body.standardised): on pages whose metadata says
  // `standardised: true` (pages imported with the standardised build, at their real address),
  // and always on the review pages, their fragments and the authoring panels' previews
  // (STANDARDISED_PATHS). Every other page, other drafts included, renders as before.
  const standardisedPage = getMetadata('standardised').trim().toLowerCase() === 'true';
  if (standardisedPage || STANDARDISED_PATHS.test(window.location.pathname)) {
    doc.body.classList.add('standardised');
  }
  // stryker.com procedure pages (template: procedure-detail-corp, e.g. Complex Instability) are
  // laid out as the product pages: they share the product template's rules (body.product-detail,
  // templates/procedure-detail-corp)
  // …and so are the standardised news articles (template: news-detail-std)
  const template = (getMetadata('template') || '').trim().toLowerCase();
  if (['procedure-detail-corp', 'news-detail-std'].includes(template)) {
    doc.body.classList.add('product-detail');
  }
  // HCP notice band: `hcp-banner: true` metadata adds the band to the header-corp and
  // extends the header height reservation (styles-corp.css --nav-height)
  if ((getMetadata('hcp-banner') || '').trim().toLowerCase() === 'true') {
    doc.body.classList.add('hcp-banner');
  }
  const base = window.hlx.codeBasePath;
  await Promise.all([
    loadCSS(`${base}/styles/styles-corp.css`),
    // the section styles in review (Block options → Section): draft pages only
    ...(doc.body.classList.contains('standardised') ? [loadCSS(`${base}/styles/sections-std.css`)] : []),
    // all overlays up front, so blocks that arrive later (fragments, auto-blocks) are styled too
    ...CORP_BLOCK_STYLES.map((name) => loadCSS(`${base}/blocks/${name}/${name}-corp.css`)),
  ]);
}

/* brand spellings for icon names that title-casing gets wrong */
const ICON_LINK_LABELS = {
  linkedin: 'LinkedIn',
  youtube: 'YouTube',
  x: 'X',
};

/**
 * Gives links that hold only `:icon:` images an accessible name (e.g. the Sage contact
 * LinkedIn / Facebook links): the icon images are decorative (empty alt), so the link is
 * labelled from its authored title, else from the icon name (`:linkedin:` → "LinkedIn",
 * `:facebook-logo:` → "Facebook"). Runs before scripts.js decorateLinkTargets(), which
 * appends "(opens in a new tab)" to the label.
 * @param {Element} main The container element
 */
function decorateIconLinks(main) {
  main.querySelectorAll('a:not([aria-label]):has(> .icon)').forEach((a) => {
    if (a.textContent.trim()) return;
    const icon = [...a.querySelector(':scope > .icon').classList]
      .find((c) => c.startsWith('icon-'))?.substring(5);
    const name = icon && icon.replace(/-logo$/, '');
    const label = a.title.trim() || ICON_LINK_LABELS[name]
      || (name && name.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()));
    if (label) a.setAttribute('aria-label', label);
  });
}

// a footnote reference: digits, commas, ranges, asterisks, daggers
const FOOTNOTE = /^[\d,–\-*†‡§\s]*[\d*†‡§][\d,–\-*†‡§\s]*$/;

/**
 * A footnote superscript in a list item touches the word before it, as on stryker.com
 * ("drops<sup>3</sup>"): the document conversion puts a space on both sides of the <sup> in
 * list items ("drops <sup>3</sup> "), which showed as a gap (customer review, LIFEPAK 35:
 * "Extra space in front of all footnote superscripts").
 * @param {Element} main
 */
function tightenListFootnotes(main) {
  main.querySelectorAll('li sup').forEach((sup) => {
    if (!FOOTNOTE.test(sup.textContent)) return;
    const prev = sup.previousSibling;
    if (prev && prev.nodeType === Node.TEXT_NODE && /\S\s+$/.test(prev.nodeValue)) {
      prev.nodeValue = prev.nodeValue.replace(/\s+$/, '');
    }
  });
}

/**
 * A heading may break after a slash between two words ("monitor/<wbr>defibrillator"): browsers
 * keep "monitor/defibrillator" as one word, which in a narrow column ran past it (customer review
 * check, LIFEPAK 35 at 600–750px: the 37px Heading 2 "A monitor/defibrillator built for your
 * needs", 396px in a 300px column). Where the word fits nothing changes.
 * @param {Element} main
 */
function slashBreaks(main) {
  main.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((heading) => {
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    const nodes = [];
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      if (/[A-Za-z]\/[A-Za-z]/.test(t.nodeValue)) nodes.push(t);
    }
    nodes.forEach((t) => {
      const parts = t.nodeValue.split(/(?<=[A-Za-z]\/)(?=[A-Za-z])/);
      const frag = document.createDocumentFragment();
      parts.forEach((part, i) => {
        if (i) frag.append(document.createElement('wbr'));
        frag.append(part);
      });
      t.replaceWith(frag);
    });
  });
}

/**
 * Corp decoration of <main> (and of fragments, which run decorateMain too).
 */
export function decorateMain(main) {
  previewDMLinkEditors();
  // Text style markers (:start-…: text :end:, the Text style panel) → styled spans; before
  // decorateIcons, which would otherwise request /icons/start-….svg and /icons/end.svg.
  // Draft pages only while in review (body.standardised, loadEager)
  if (document.body.classList.contains('standardised')) {
    previewTextMarkers();
    decorateSpanMarkers(main);
  }
  // a lone Google Maps link in default content becomes an embedded map (columns.js does cells)
  decorateMapLinks(main, ':scope > div > p');
  main.querySelectorAll('.hero.image-slide, .hero-corp.image-slide').forEach((block) => {
    block.classList.replace('hero', 'hero-corp');
    block.closest('.section')?.classList.add('hero-container');
  });
  decorateIconLinks(main);
  tightenListFootnotes(main);
  slashBreaks(main);
}

// section styles of a tab-panel section that lay out its own panel (they stay on the panel, as
// for `tabbed` sections, scripts.js)
const TAB_PANEL_LAYOUT = ['side-by-side'];

/**
 * In review (draft pages, docs/standardisation/tabs.md): turns each run of consecutive
 * `tab-panel` sections into one `tabs` block, as accordion panels are (buildAccordionSections).
 * Each section is one tab: the heading at its top is the tab label, the rest of the section
 * (text, blocks) is the tab's panel, handed to the tabs block as an inline section with the
 * section's panel layout style (side-by-side). The other section
 * styles stay on the tabs' section. A single tab-panel section is a one-tab tabs block.
 * @param {Element} main The container element
 */
function buildTabPanelSections(main) {
  const runs = [];
  main.querySelectorAll(':scope > .section.tab-panel').forEach((section) => {
    const run = runs[runs.length - 1];
    if (run && run[run.length - 1].nextElementSibling === section) run.push(section);
    else runs.push([section]);
  });
  runs.forEach((run) => {
    const rows = run.map((section, i) => {
      const nodes = [...section.children].flatMap((wrapper) => [...wrapper.children]);
      const heading = /^H[1-6]$/.test(nodes[0]?.tagName) ? nodes.shift() : null;
      const label = document.createElement('p');
      label.textContent = heading ? heading.textContent.trim() : `Tab ${i + 1}`;
      const panel = document.createElement('div');
      panel.dataset.tabsSection = '';
      panel.classList.add(...TAB_PANEL_LAYOUT.filter((cls) => section.classList.contains(cls)));
      panel.append(...nodes);
      return [{ elems: [label] }, { elems: [panel] }];
    });
    const block = buildBlock('tabs', rows);
    const wrapper = document.createElement('div');
    wrapper.append(block);
    const [host, ...rest] = run;
    rest.forEach((section) => {
      host.classList.add(...section.classList);
      section.remove();
    });
    host.classList.remove('tab-panel', ...TAB_PANEL_LAYOUT);
    host.replaceChildren(wrapper);
  });
}

/**
 * Turns each run of consecutive `accordion-panel` sections into one
 * `accordion with-nested-blocks` block, so panels can hold blocks (columns, cards,
 * tabs, fragments). Each section is one panel: a heading at the top of the section is
 * the panel label, the rest of the section (text, blocks) is the panel body, handed to
 * the accordion as an inline section. The other section styles of the panels stay on
 * the accordion's section. `accordion-continue` sections right after a panel are more
 * of that panel: each becomes another inline section of its body, keeping its own
 * section styles (e.g. p-1-25, disclaimer), so a panel can mix copy styles.
 * @param {Element} main The container element
 */
function buildAccordionSections(main) {
  const continued = new Map();
  main.querySelectorAll(':scope > .section.accordion-panel').forEach((section) => {
    const parts = [];
    while (section.nextElementSibling?.classList.contains('accordion-continue')) {
      const next = section.nextElementSibling;
      const part = document.createElement('div');
      part.dataset.accordionSection = '';
      part.classList.add(...[...next.classList].filter((cls) => !['section', 'accordion-continue'].includes(cls)));
      part.append(...[...next.children].flatMap((wrapper) => [...wrapper.children]));
      parts.push(part);
      next.remove();
    }
    continued.set(section, parts);
  });

  const runs = [];
  main.querySelectorAll(':scope > .section.accordion-panel').forEach((section) => {
    const run = runs[runs.length - 1];
    // a Block Library variant (tools/da-library-preview) is always its own accordion
    const joins = run && run[run.length - 1].nextElementSibling === section
      && !section.classList.contains('library-variant-start');
    if (joins) run.push(section);
    else runs.push([section]);
  });

  runs.forEach((run) => {
    const rows = run.map((section) => {
      // unwrap default content and (still undecorated) blocks, in authored order
      const nodes = [...section.children].flatMap((wrapper) => [...wrapper.children]);
      const label = /^H[1-6]$/.test(nodes[0]?.tagName) ? nodes.shift() : null;
      const panel = document.createElement('div');
      panel.dataset.accordionSection = '';
      panel.append(...nodes);
      const parts = continued.get(section);
      // a label alone (its panel text all in `accordion-continue` sections) adds no section
      const body = nodes.length || !parts.length ? [panel, ...parts] : parts;
      return [{ elems: label ? [label] : [] }, { elems: body }];
    });

    const block = buildBlock('accordion', rows);
    block.classList.add('with-nested-blocks');
    // in review (draft pages, docs/standardisation/accordion.md): `accordion-open` on the panel
    // sections starts every panel open, as the Accordion's `open`
    if (document.body.classList.contains('standardised') && run.some((s) => s.classList.contains('accordion-open'))) {
      block.classList.add('open');
      run.forEach((s) => s.classList.remove('accordion-open'));
    }
    const wrapper = document.createElement('div');
    wrapper.append(block);

    const [host, ...rest] = run;
    rest.forEach((section) => {
      host.classList.add(...section.classList);
      section.remove();
    });
    host.classList.remove('accordion-panel');
    host.replaceChildren(wrapper);
  });
}

/**
 * `image-link` section style: a plain link alone on the line right after an image makes
 * the image clickable (a DM image link can't also carry the target address; the same rule
 * as the Columns media-pair variant). The link text becomes the image link's name and the
 * link line goes. Runs before decorateLinkTargets(), so a `#_blank` link still opens in a
 * new tab.
 * @param {Element} main The container element
 */
function linkImage(p) {
  const picture = p.querySelector(':scope > picture');
  if (!picture || p.children.length !== 1 || p.textContent.trim()) return;
  const next = p.nextElementSibling;
  const link = next && next.matches('p') && next.querySelector(':scope > a[href]:only-child');
  if (!link || next.textContent.trim() !== link.textContent.trim()) return;
  const a = document.createElement('a');
  a.href = link.getAttribute('href');
  if (link.target) a.target = link.target;
  if (link.rel) a.rel = link.rel;
  // in review (draft pages): a label the link already has (e.g. "… (opens in a new tab)") is kept
  const kept = document.body.classList.contains('standardised') && link.getAttribute('aria-label');
  a.setAttribute('aria-label', kept || link.textContent.trim());
  a.append(picture);
  p.append(a);
  next.remove();
}

function decorateImageLinks(main) {
  main.querySelectorAll(':scope > .section.image-link > .default-content-wrapper > p').forEach(linkImage);
}

const isLinkedImage = (el) => el?.matches('p') && el.children.length === 1
  && el.firstElementChild.matches('a[href]') && el.firstElementChild.querySelector(':scope > picture')
  && !el.textContent.trim();

/**
 * In review (product pages, docs/standardisation): linked icons in a row. The migration writes
 * a social icon as an image line then its link line (a Dynamic Media image link can't also
 * carry the target); the pair becomes one linked image (the `image-link` rule) and two or more
 * linked images in a row stand side by side as an icon row (the standard icon-row size and
 * gap, product-detail.css). Runs on <main> and on fragments (the contact aside is one).
 * @param {Element} main The container element
 */
function productIconRows(main) {
  if (!document.body.matches('.product-detail.standardised')) return;
  main.querySelectorAll(':scope > .section > .default-content-wrapper').forEach((wrapper) => {
    // only the migration's pairs: the link line repeats the image's text (its alt), so an
    // image followed by a call to action keeps both
    [...wrapper.querySelectorAll(':scope > p')].forEach((p) => {
      const alt = p.querySelector(':scope > picture img')?.alt.trim();
      const next = p.nextElementSibling;
      // (a fragment is decorated before it joins the page: a paired line has left its parent)
      if (p.parentElement && alt && next?.textContent.trim() === alt) linkImage(p);
    });
    let run = [];
    const flush = () => {
      if (run.length > 1) {
        // one paragraph holding the linked icons (a div here would be read as a block)
        const row = document.createElement('p');
        row.className = 'product-detail-icon-row';
        run[0].before(row);
        run.forEach((line) => { row.append(...line.childNodes); line.remove(); });
      }
      run = [];
    };
    [...wrapper.children].forEach((el) => {
      if (isLinkedImage(el)) run.push(el);
      else flush();
    });
    flush();
  });
}

/**
 * Section style `flex-corp`: the section's text (paragraphs and blocks such as a Panel) with
 * an image beside it, as the stryker.com 75/25 text + image row (e.g. the Naomi Murray photo
 * of "How Stryker is accelerating innovation in additive manufacturing"). The section's last
 * image paragraph moves into a wrapper of its own (.flex-corp-media) at the end of the
 * section; styles-corp.css sets it beside the text from 600px, after the text below. The
 * paragraph is moved, not rebuilt; --flex-corp-rows is the number of text wrappers the
 * image spans.
 * @param {Element} main The container element
 */
function decorateFlexSections(main) {
  main.querySelectorAll(':scope > .section.flex-corp').forEach((section) => {
    const media = [...section.querySelectorAll(':scope > .default-content-wrapper > p')]
      .filter((p) => p.querySelector(':scope > picture') && p.children.length === 1 && !p.textContent.trim())
      .pop();
    if (!media) return;
    const from = media.parentElement;
    const holder = document.createElement('div');
    holder.className = 'default-content-wrapper flex-corp-media';
    holder.append(media);
    section.append(holder);
    if (!from.children.length) from.remove();
    const rows = [...section.children]
      .filter((child) => child !== holder && child.childNodes.length);
    section.style.setProperty('--flex-corp-rows', rows.length);
  });
}

/**
 * Columns (product-tiles, challenge-cards, any Columns in an `image-link` section): a link
 * alone on the line right after an image makes the image clickable, as with the
 * `image-link` section style; each image paragraph is a .columns-img-col (columns.js tags
 * only a cell's first one). Runs on each block once
 * it is loaded (aem.js data-block-status="loaded"): columns.js rebuilds the image
 * paragraphs while it decorates, so a link added before that would be lost. Blocks of a
 * Fragment block arrive later (the fragment inserts its sections once they are loaded), so
 * main is watched for them too.
 * @param {Element} main The container element
 */
function decorateColumnsImageLinks(main) {
  // also any Columns block of an `image-link` section (e.g. the "Keep reading" teaser of
  // "A winning spirit": the image a third wide in a columns-33-67 row)
  const selector = '.columns:is(.product-tiles, .challenge-cards), .section.image-link .columns';
  const link = (block) => block.querySelectorAll(':scope > div > div > p').forEach((p) => {
    if (!p.querySelector(':scope > picture') || p.children.length !== 1 || p.textContent.trim()) return;
    p.classList.add('columns-img-col');
    linkImage(p);
  });
  const watch = (block) => {
    if (block.dataset.imageLinks) return;
    block.dataset.imageLinks = 'true';
    if (block.dataset.blockStatus === 'loaded') {
      link(block);
      return;
    }
    const observer = new MutationObserver(() => {
      if (block.dataset.blockStatus !== 'loaded') return;
      observer.disconnect();
      link(block);
    });
    observer.observe(block, { attributes: true, attributeFilter: ['data-block-status'] });
  };
  main.querySelectorAll(selector).forEach(watch);
  const added = (node) => {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (node.matches(selector)) watch(node);
    node.querySelectorAll(selector).forEach(watch);
  };
  new MutationObserver((records) => records.forEach((record) => record.addedNodes.forEach(added)))
    .observe(main, { childList: true, subtree: true });
}

/**
 * An underlined heading that DA stores with its underline split around a line break or
 * bold words (`<u>Improving safety</u><br><u>Spreading truth…</u>`) gets one `<u>` around
 * the whole heading again, so scripts.js decorateUnderlinedHeadings (which wants a single
 * `<u>`, and runs after decorateSections) still draws the heading rule.
 * @param {Element} main The container element
 */
function joinSplitHeadingUnderlines(main) {
  const squash = (value) => value.replace(/\s+/g, '');
  main.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((heading) => {
    const us = [...heading.querySelectorAll('u')].filter((u) => !u.parentElement.closest('u'));
    if (us.length < 2) return;
    const text = squash(heading.textContent);
    if (!text || squash(us.map((u) => u.textContent).join('')) !== text) return;
    us.forEach((u) => u.replaceWith(...u.childNodes));
    const u = document.createElement('u');
    u.append(...heading.childNodes);
    heading.append(u);
  });
}

/**
 * A Bold + Italic link alone on its line is the gold button even when its text ends in
 * "!" (stryker.com "Nominate a hero for our Caregiver Stories series!"); scripts.js
 * decorateButtons leaves links ending in punctuation as text links (sentences), so the
 * button is built here, before it runs, the same way it builds the accent button.
 * @param {Element} main The container element
 */
function decorateExclaimButtons(main) {
  main.querySelectorAll('p > em > strong > a[href]:only-child, p > strong > em > a[href]:only-child').forEach((a) => {
    const p = a.parentElement.parentElement.parentElement;
    const text = a.textContent.trim();
    const outer = a.parentElement.parentElement;
    if (!text.endsWith('!') || p.children.length !== 1 || p.textContent.trim() !== text) return;
    if (outer.childNodes.length !== 1 || a.parentElement.childNodes.length !== 1) return;
    a.title = a.title || text;
    p.className = 'button-wrapper';
    a.className = 'button accent';
    outer.replaceWith(a);
  });
}

/**
 * A side-by-side section in two widths (`flex` with `flex-67-33` / `flex-33-67`) holding more
 * than two parts (stryker.com governance: a text and the accordion under it, beside a box)
 * keeps two columns: the narrow one is the last part (wide + narrow) or the first (narrow +
 * wide); the other parts stack in the wide column, in their order. In review: draft pages only
 * (docs/standardisation/section-layout.md).
 * @param {Element} main The container element
 */
function groupFlexColumns(main) {
  // consecutive Panel blocks are one part, stacked (stryker.com: a gold heading box over a
  // white shadow box in one column, the photo beside them, Isolibrium)
  main.querySelectorAll(':scope > .section.flex').forEach((section) => {
    let run = [];
    const stack = () => {
      if (run.length > 1) {
        const column = document.createElement('div');
        column.className = 'flex-column';
        run[0].before(column);
        column.append(...run);
      }
      run = [];
    };
    [...section.children].forEach((part) => {
      if (part.matches('.panel-wrapper')) run.push(part);
      else stack();
    });
    stack();
  });
  main.querySelectorAll(':scope > .section.flex:is(.flex-67-33, .flex-33-67)').forEach((section) => {
    const parts = [...section.children].filter((div) => div.matches('div') && div.childElementCount);
    if (parts.length < 3) return;
    const wide = section.classList.contains('flex-33-67') ? parts.slice(1) : parts.slice(0, -1);
    const column = document.createElement('div');
    column.className = 'flex-column';
    wide[0].before(column);
    column.append(...wide);
  });
}

// section styles of a carousel's slides: what they become on the carousel (the rest stay on
// the carousel's section); stryker.com speeds (autoplay-2500 …) read as autoplay
const CAROUSEL_STYLES = /^(carousel|autoplay(-\d+)?|fade|split|banner)$/;
const CAROUSEL_BANDS = {
  'box-purple-gradient': 'box-purple-gradient',
  'box-blue-gradient': 'box-blue-gradient',
  'box-dark': 'box-dark',
  'bg-dark-purple-gradient': 'box-purple-gradient',
  'bg-dark-blue-gradient': 'box-blue-gradient',
  'bg-dark-gray': 'box-dark',
};

/**
 * In review (draft pages, docs/standardisation/carousel-corp.md): turns each run of
 * consecutive `carousel` sections into one `carousel-corp` block, a slide per section. Each
 * slide keeps its decorated blocks (a Hero (corp) image slide, a Columns row) and default
 * content. Slide styles `autoplay` (or a stryker.com `autoplay-N`), `fade` and `split` (or a
 * band colour) become the carousel's options; a split slide's band colour stays on its slide.
 * Runs after the blocks are decorated, so the slides' blocks load in place.
 * @param {Element} main The container element
 */
function buildCarousels(main) {
  const runs = [];
  main.querySelectorAll(':scope > .section.carousel').forEach((section) => {
    const run = runs[runs.length - 1];
    if (run && run[run.length - 1].nextElementSibling === section) run.push(section);
    else runs.push([section]);
  });
  runs.forEach((run) => {
    const block = document.createElement('div');
    block.className = 'carousel-corp';
    const options = new Set();
    const keep = new Set();
    run.forEach((section) => {
      const slide = document.createElement('div');
      [...section.classList].forEach((cls) => {
        if (/^autoplay/.test(cls)) options.add('autoplay');
        else if (cls === 'fade') options.add('fade');
        else if (cls === 'split' || cls === 'banner') options.add('split');
        else if (CAROUSEL_BANDS[cls]) {
          options.add('split');
          slide.classList.add(CAROUSEL_BANDS[cls]);
        } else if (!CAROUSEL_STYLES.test(cls) && cls !== 'section') keep.add(cls);
      });
      slide.append(...[...section.children].filter((child) => child.childElementCount));
      block.append(slide);
    });
    block.classList.add(...options, 'block');
    block.dataset.blockName = 'carousel-corp';
    block.dataset.blockStatus = 'initialized';
    const wrapper = document.createElement('div');
    wrapper.className = 'carousel-corp-wrapper';
    wrapper.append(block);
    const [host, ...rest] = run;
    rest.forEach((section) => section.remove());
    host.className = 'section';
    host.classList.add(...keep, 'carousel-corp-container');
    host.replaceChildren(wrapper);
  });
}

/**
 * An Italic + Underline link alone on its line (not Bold) is the purple button (authoring
 * conventions; stryker.com a.btn.btn-purple, e.g. "Learn more about Zip Skin Closure" of
 * "Life after leukemia - Jesse's Zip skin closure story"). Built here, before scripts.js
 * decorateButtons, which would make an Italic link the secondary button. Either nesting
 * works: the formatting around the link or inside it.
 * @param {Element} main The container element
 */
function decoratePurpleButtons(main) {
  main.querySelectorAll('p a[href]').forEach((a) => {
    const p = a.closest('p');
    const text = a.textContent.trim();
    if (!text || a.querySelector('img') || p.textContent.trim() !== text) return;
    const has = (tag) => !!(a.closest(tag) && p.contains(a.closest(tag))) || !!a.querySelector(tag);
    if (!has('em') || !has('u') || has('strong')) return;
    a.querySelectorAll('em, u').forEach((el) => el.replaceWith(...el.childNodes));
    let outer = a;
    while (outer.parentElement !== p) outer = outer.parentElement;
    if (outer !== a) outer.replaceWith(a);
    a.title = a.title || text;
    p.className = 'button-wrapper';
    a.className = 'button primary purple';
  });
}

/**
 * Corp layout of the decorated sections. Runs on <main> and on fragments, after the blocks
 * are decorated (their wrappers exist, so moving them keeps every block found).
 * @param {Element} main The container element
 */
export function decorateLayout(main) {
  if (document.body.classList.contains('standardised')) {
    groupFlexColumns(main);
    buildCarousels(main);
    // Dynamic Media videos (in Columns cells, cards …) in their own shape, not 16:9; a hero's
    // background video fills its slide
    main.querySelectorAll('video.dm-video').forEach((video) => {
      if (!video.closest('.hero-corp')) fitVideoFrame(video);
    });
  }
}

/**
 * In review (draft pages): buttons one after another share one width. Two or more button
 * paragraphs in a row (a formatted link alone on each line, scripts.js decorateButtons) go into
 * a `.button-group`, whose one grid column is as wide as the widest button, so every button
 * of the group is as wide as the longest (stryker.com's button group: the five Red Cross
 * buttons of How Stryker supports the Red Cross' lifesaving mission, 317px each). Sections
 * that lay out their own buttons keep them (contact asides: side by side at their set widths;
 * the talent banner). Runs on <main> and on fragments, after decorateButtons.
 * @param {Element} main The container element
 */
export function decorateButtonGroups(main) {
  if (!document.body.classList.contains('standardised')) return;
  const isButton = (el) => el?.matches('p.button-wrapper')
    && el.querySelectorAll('a.button').length === 1;
  const wrappers = '.section:not(.contact-aside, .talent-banner) > .default-content-wrapper';
  main.querySelectorAll(wrappers).forEach((wrapper) => {
    [...wrapper.children].forEach((p) => {
      // the first button of a run (not yet grouped): the paragraph before it is not a button
      if (p.parentElement !== wrapper || !isButton(p) || isButton(p.previousElementSibling)) return;
      const run = [p];
      while (isButton(run[run.length - 1].nextElementSibling)) {
        run.push(run[run.length - 1].nextElementSibling);
      }
      if (run.length < 2) return;
      const group = document.createElement('div');
      group.className = 'button-group';
      p.before(group);
      group.append(...run);
    });
  });
}

/**
 * In review (draft pages): bold inside a sentence keeps the font around it. A Bold run alone on
 * its line (the whole paragraph or list item, or a line of it between line breaks) stays
 * Futura bold, the authoring convention; a Bold run that shares its line with other text gets
 * `bold-inline` and is bold in the paragraph's own font (stryker.com <b> in body copy, e.g.
 * "Immediately:" of When to use an AED: Humanist bold). Links and headings keep their own
 * rules. Runs on <main> and on fragments, after decorateButtons.
 * @param {Element} main The container element
 */
export function decorateInlineBold(main) {
  if (!document.body.classList.contains('standardised')) return;
  // compared without spaces: two bold runs with only a space between them fill their line
  const clean = (text) => text.replace(/\s+/g, '');
  main.querySelectorAll('p, li').forEach((block) => {
    if (!block.querySelector('strong')) return;
    // the block's lines (split at <br>): their text, the part of it in bold and its bold runs
    const newLine = () => ({ text: '', boldText: '', bolds: new Set() });
    const lines = [newLine()];
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_ALL);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.matches('br')) lines.push(newLine());
      } else {
        const line = lines[lines.length - 1];
        line.text += node.textContent;
        const bold = node.parentElement.closest('strong');
        // only the block's own bold: a tab panel waits in a <p> cell of its tabs block until the
        // block decorates it (buildTabPanelSections), and its headings' bold isn't inline
        if (bold && block.contains(bold) && bold.closest('p, li, div, h1, h2, h3, h4, h5, h6, td, th') === block) {
          line.boldText += node.textContent;
          line.bolds.add(bold);
        }
      }
    }
    // a line with bold and other text: its bold runs are inline
    lines.forEach(({ text, boldText, bolds }) => {
      if (!clean(boldText) || clean(text) === clean(boldText)) return;
      bolds.forEach((bold) => {
        if (!bold.querySelector('a') && !bold.closest('a')) bold.classList.add('bold-inline');
      });
    });
  });
}

/**
 * In review (standardised pages): a section's `anchor` (Section Metadata, `data-anchor`) is also
 * its id, so an in-page link to it (#contact: "Contact an expert", the Contact button) scrolls
 * there as on stryker.com, not only the jump bar (sticky-nav.js); an id already on the page wins.
 * @param {Element} main The container element
 */
function anchorIds(main) {
  const taken = (id) => document.getElementById(id) || main.querySelector(`[id="${CSS.escape(id)}"]`);
  main.querySelectorAll('.section[data-anchor]').forEach((section) => {
    // (merged spacers give one section several anchors, comma-separated: sticky-nav.js)
    const anchors = [...new Set(section.dataset.anchor.split(',').map((a) => a.trim()).filter(Boolean))];
    anchors.filter((anchor) => !taken(anchor)).forEach((anchor) => {
      if (!section.id) {
        section.id = anchor;
        return;
      }
      const target = document.createElement('span');
      target.id = anchor;
      target.className = 'section-anchor';
      section.prepend(target);
    });
  });
}

/**
 * Corp blocks built from section styles. Runs on <main> and on fragments, after the
 * section metadata is applied and before the blocks are decorated.
 * @param {Element} main The container element
 */
export function decorateSections(main) {
  if (document.body.classList.contains('standardised')) {
    buildTabPanelSections(main);
    anchorIds(main);
  }
  // a fragment's sections (decorated before the Fragment block shows them, outside the page):
  // `fragment-section`, so a page theme can leave a shared fragment's text in its own sizes
  if (!main.isConnected) {
    main.querySelectorAll(':scope > .section').forEach((s) => s.classList.add('fragment-section'));
  }
  buildAccordionSections(main);
  decorateImageLinks(main);
  decorateFlexSections(main);
  productIconRows(main);
  joinSplitHeadingUnderlines(main);
  decorateExclaimButtons(main);
  decoratePurpleButtons(main);
}

/**
 * Loads a corp template (`template` metadata): `templates/<name>/<name>.css` and
 * `<name>.js` (its default export, if any, is called with the document). Themes of a
 * corp template live in the same folder (`<name>-themes.css`, scoped `body.<theme>`) and
 * load only on pages that set `theme` metadata.
 * @param {string} templateName The template name
 */
export async function loadTemplate(templateName) {
  const dir = `${window.hlx.codeBasePath}/templates/${templateName}`;
  const files = [`${dir}/${templateName}.css`];
  if (getMetadata('theme')) files.push(`${dir}/${templateName}-themes.css`);
  const styles = files.map(async (href) => {
    try {
      await loadCSS(href);
    } catch {
      // a missing stylesheet: the page renders with styles-corp.css alone
    }
  });
  const decoration = (async () => {
    try {
      const mod = await import(`../templates/${templateName}/${templateName}.js`);
      if (mod.default) await mod.default(document);
    } catch {
      // no template script: the template is CSS-only
    }
  })();
  await Promise.all([...styles, decoration]);
}

/**
 * DA pages often open with an empty `<div></div>` section. It stays in the DOM
 * (main > .section:first-child rules are tuned around it), but the LCP section is the
 * first one with content: load the leading empties, then that one eagerly. Loading only
 * the first (empty) section left the hero waiting for loadLazy (PSI mobile LCP 6.6 s on
 * product-detail).
 * @param {Element} main The main element
 */
export async function loadFirstSections(main) {
  const sections = [...main.querySelectorAll(':scope > .section')];
  if (!sections.length) return;
  const lcpIndex = Math.max(sections.findIndex((section) => section.children.length), 0);
  await sections.slice(0, lcpIndex)
    .reduce((ready, section) => ready.then(() => loadSection(section)), Promise.resolve());
  await loadSection(sections[lcpIndex], waitForFirstImage);
}

/**
 * Builds, decorates and loads a chrome block (header-corp / footer-corp) into its
 * landmark, in place of aem.js loadHeader / loadFooter. The blocks read the `nav` /
 * `footer` metadata themselves (defaults /nav, /footer). Like aem.js loadHeader /
 * loadFooter, a block already in the landmark is replaced, not added to: the EW canvas
 * loads the chrome again, which showed the header and footer twice.
 * @param {Element} parent The <header> or <footer> landmark
 * @param {string} name The block name
 */
async function loadChrome(parent, name) {
  if (!parent) return null;
  const block = buildBlock(name, '');
  const existing = parent.querySelector(`:scope > .${name}`);
  if (existing) existing.replaceWith(block);
  else parent.append(block);
  decorateBlock(block);
  return loadBlock(block);
}

/**
 * @param {Document} doc The document
 */
export function loadHeader(doc) {
  return loadChrome(doc.querySelector('header'), 'header-corp');
}

// Back-to-top control, as stryker.com's c-back-to-top widget: shown only more than half a
// viewport down the page, after scrolling up at least 50px; hidden again after scrolling down
// at least 300px; never on a page with the jump bar (Sticky Nav, stryker.com .c-navigation-bar)
const BACK_TO_TOP_SHOW_UP = 50;
const BACK_TO_TOP_HIDE_DOWN = 300;

/**
 * Back-to-top control: a fixed round button (shown as on stryker.com, see above).
 * Built outside <main>, so it is never page content.
 * @param {Document} doc The document
 */
function decorateBackToTop(doc) {
  if (doc.querySelector('.back-to-top')) return;
  const wrap = doc.createElement('div');
  wrap.className = 'back-to-top';
  const cta = doc.createElement('a');
  cta.href = '#';
  cta.className = 'back-to-top-cta';
  cta.setAttribute('aria-label', 'Back to top');
  cta.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  wrap.append(cta);
  doc.body.append(wrap);
  let lastTrack = window.scrollY;
  let lastY = window.scrollY;
  const update = () => {
    const y = window.scrollY;
    const up = y < lastY;
    lastY = y;
    // checked on every scroll: a jump bar can arrive with a fragment after the footer
    if (doc.querySelector('.sticky-nav') || y <= window.innerHeight * 0.5) {
      wrap.classList.remove('visible');
      lastTrack = y;
    } else if (up && lastTrack - y >= BACK_TO_TOP_SHOW_UP) {
      wrap.classList.add('visible');
      lastTrack = y;
    } else if (!up && y - lastTrack >= BACK_TO_TOP_HIDE_DOWN) {
      wrap.classList.remove('visible');
      lastTrack = y;
    }
  };
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
}

/**
 * @param {Document} doc The document
 */
export function loadFooter(doc) {
  loadChrome(doc.querySelector('footer'), 'footer-corp');
  decorateBackToTop(doc);
}

/**
 * Home JSON-LD: the source home page's only schema is WebSite + SearchAction, emitted here
 * for the home path only. Host-relative via location.origin (repoless-safe).
 */
function emitHomeJsonLd() {
  const current = window.location.pathname.replace(/\/index$/, '').replace(/\/$/, '');
  if (current !== '/us/en' || document.querySelector('script[type="application/ld+json"]')) return;
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    url: `${window.location.origin}/us/en/`,
    name: 'Stryker',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${window.location.origin}/us/en/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  });
  document.head.append(script);
}

/**
 * After LCP: head additions.
 */
export function loadLazy(doc) {
  emitHomeJsonLd();
  decorateColumnsImageLinks(doc.querySelector('main'));
}

/*
 * The authored `published` metadata (e.g. "2026-02", "2026-02-14" or any Date-parsable
 * string) as "<Month>/<Year>"; '' when absent/invalid.
 */
function getPublishedDate() {
  const raw = (getMetadata('published') || '').trim();
  if (!raw) return '';
  const ym = raw.match(/^(\d{4})-(\d{1,2})(?:-\d{1,2})?$/);
  const date = ym
    ? new Date(Date.UTC(Number(ym[1]), Number(ym[2]) - 1, 1))
    : new Date(raw);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', timeZone: 'UTC' }).replace(' ', '/');
}

/* the card click remembered for the page it opens (this browser tab only) */
const CARD_BACK_KEY = 'corp-card-back';

const pathOf = (href) => new URL(href, window.location.href).pathname.replace(/\.html$/, '').replace(/\/+$/, '') || '/';

/**
 * Remembers a click on a card link (Cards Corp) to a page on this site, so the page it opens
 * shows a back link to the page the card was on.
 * @param {string} href The card link's target
 */
export function rememberCardClick(href) {
  const target = new URL(href, window.location.href);
  if (target.origin !== window.location.origin) return;
  try {
    window.sessionStorage.setItem(CARD_BACK_KEY, JSON.stringify({
      from: `${window.location.pathname}${window.location.search}`,
      to: pathOf(target.href),
    }));
  } catch (e) {
    // no session storage (private mode): no back link
  }
}

/**
 * The "‹ BACK" link at the top of a page opened from a card (stryker.com c-back-button: teal,
 * uppercase, above the title, back to the page the card was on). Only when the page was
 * opened by that card click: the remembered target is this page and the referrer is still
 * the card's page (also after a reload); any other way in shows no back link.
 * @param {Element} main The main element
 */
export function decorateCardBack(main) {
  let entry;
  try {
    entry = JSON.parse(window.sessionStorage.getItem(CARD_BACK_KEY) || 'null');
  } catch (e) {
    return;
  }
  if (!entry || entry.to !== pathOf(window.location.href) || !document.referrer) return;
  const previous = new URL(document.referrer);
  if (previous.origin !== window.location.origin) return;
  if (pathOf(previous.href) !== pathOf(entry.from)) return;
  const wrapper = document.createElement('div');
  wrapper.className = 'page-back';
  const link = document.createElement('a');
  link.href = entry.from;
  link.textContent = 'Back';
  wrapper.append(link);
  main.prepend(wrapper);
}

/*
 * The "Last Updated <Month>/<Year>" line, shown when the `last-updated` metadata is `show`
 * and the page has a valid `published` date.
 * @param {Element} main The main element
 */
export function decorateLastModified(main) {
  const setting = (getMetadata('last-updated') || '').trim().toLowerCase();
  if (setting !== 'show') return;

  const formatted = getPublishedDate();
  if (!formatted) return;

  const section = document.createElement('div');
  section.className = 'section last-modified-section';
  const wrapper = document.createElement('div');
  const p = document.createElement('p');
  p.className = 'last-modified';
  p.textContent = `Last Updated ${formatted}`;
  wrapper.append(p);
  section.append(wrapper);
  main.append(section);
}
