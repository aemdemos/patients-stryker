/* global WebImporter */
/**
 * long-page-detail-corp: stryker.com components that map to existing blocks and section
 * styles (step 1c, #487). Run by long-page-detail-corp-sections.js after the column rows
 * are built and before the article builder; each component is replaced by a block in a
 * section of its own (`data-keep="section"`) or by its content in a section with a style
 * (`data-keep="nodes"`). The content of a component is built as a Columns cell is
 * (`cellNodes`), so it imports as everywhere else on these pages.
 *
 *   - tabs (.c-tabs): a `tabbed` section; each tab label a heading one level below the
 *     deepest heading of the tab content, the tab content (text, blocks) after it
 *   - accordions (.panel-group): `Accordion`, one row per panel (label, body); panels that
 *     hold a table: an `accordion-panel` section per panel (heading = label)
 *     (an accordion in a column of a row with other content: the row is unwrapped, the
 *     accordion then the other columns' content, as a Columns cell can't hold a block)
 *   - navigation bars (.c-navigation-bar): `Sticky Nav`, one row per link (label, link to
 *     the id of the section title it scrolls to on the source)
 *   - full-bleed panels (.c-full-bleed-panel): their content in a `<colour>, full-bleed`
 *     section
 *   - a rich-text box (dimensional box, coloured box) the width of the page: `Panel`, the
 *     variant from its look (white box: `left`; gold: `gold`; light grey: `gray`)
 *   - group lists (.c-grouplist): their title as a Heading 2, the groups as
 *     `Columns (columns-50-50, link-groups)` (Heading 3 + list of links per cell)
 *   - page heroes (.c-page-hero): their content (H1, subhead, text, image) as text
 *   - engagement CTAs (.c-engagementcta): their description, and each button as a button
 *     link (label: its text or its icon's alt text; the icon is not imported)
 *   - interactive images (.interactivemedia): `Image Hotspots Corp`, the image and one row
 *     per hotspot of its Dynamic Media image map (label | left, top % | link); without a map,
 *     the image alone
 *   - number counters (.numbercounter): the figure in bold and its label, as text
 *   - event calendars (.c-event): dropped (the events load in the browser on stryker.com)
 */

import { STD_DRAFT_IMPORT, stdProductPage, stdReviewPage } from './corp-text-markers.js';
import { eventCalendarBlocks } from '../event-calendar-std-import.js';
import { SECTION_OPTIONS } from '../../block-options/options.js';

const COMPONENT = '[class^="c-"], [class*=" c-"]';
// the components a Columns cell takes (rich text, images, videos, headlines, CTAs, button
// sets, tables) and blocks already built
const UNIT = `[data-keep], ${COMPONENT}, .buttonset, table`;
const PARSED = '.c-resourcesanddownload, .c-customizeable, .c-autocarousel';

/** The section colour style of a stryker.com background class (`bg-…`), or ''. */
// stryker.com's background classes (its base.min.css): in review, a section keeps its exact one
const STD_BACKGROUNDS = new Set(['white', 'gold', 'light-gray', 'lighter-gray', 'gray', 'dark-gray',
  'black', 'blue', 'purple', 'teal', 'orange', 'golden-gradient', 'gray-gradient', 'dark-blue-gradient',
  'dark-purple-gradient', 'dark-teal-gradient', 'dark-orange-gradient']);

function colourStyle(el) {
  const m = (el.className || '').match(/\bbg-([a-z-]+)\b/);
  if (!m) return '';
  const bg = m[1];
  if (STD_DRAFT_IMPORT && STD_BACKGROUNDS.has(bg)) return bg === 'white' ? '' : `bg-${bg}`;
  if (/^(gold|golden-gradient|yellow)$/.test(bg)) return 'gold';
  // the grey-to-light-grey and purple panels (OR staff band titles, Mako refreshers bands,
  // ispies event boxes): template colour styles
  if (bg === 'gray-gradient') return 'gray-gradient';
  if (bg === 'purple') return 'purple';
  if (bg === 'dark-purple-gradient') return 'purple-gradient';
  if (/^(light-gray|gray|grey|light-gray-gradient)$/.test(bg)) return 'light-gray';
  if (/^(blue|navy)$/.test(bg)) return 'blue';
  if (/^(dark|dark-gray|black)$/.test(bg) || /^dark-.*-gradient$/.test(bg)) return 'dark';
  return '';
}

/**
 * The content nodes of a source container, in source order: blocks already built
 * (`data-keep` tables) as they are, every other outermost component as a Columns cell
 * holds it.
 */
function contentUnits(container) {
  const units = [...container.querySelectorAll(UNIT)].filter((el) => {
    const outer = el.parentElement.closest(UNIT);
    return !outer || outer === container || !container.contains(outer);
  });
  // a component holding no other component (e.g. a rich-text box) is its own content
  if (!units.length && container.matches(COMPONENT)) return [container];
  return units;
}

/**
 * The copy of an Accordion panel keeps its source size and font as bracket tags (a panel has
 * no section style; ispies: 17.5px lists `[[text-1-25]…]`).
 */
function tagPanelCopy(nodes, doc, h) {
  // review build, product pages: a heading keeps its own size (its size tag, headingSpanSizes)
  // and font, not the copy style it follows (Mako "Expect more with SmartRobotics™", a 24.5px
  // Futura bold h2 over 21px copy); a serif heading (a plain h2: Egyptienne on stryker.com,
  // Mako "Introducing the latest advancements…") is serif
  const product = stdReviewPage(doc);
  if (product) {
    // …and a heading the source sets in a 1.5em span (h2-1-5: ProCuity's "Driving safety and
    // efficiency" tab heading, 36.75px) keeps that size
    nodes.filter((n) => n.nodeType === 1 && /^H[1-6]$/.test(n.tagName)
      && (n.serifHeading || n.headingStyle === 'h2-1-5'))
      .forEach((n) => h.tagCopy(n, [n.headingStyle === 'h2-1-5' ? 'text-1-5' : '',
        n.serifHeading ? 'serif' : ''].filter(Boolean).join(','), doc));
  }
  nodes.filter((n) => n.nodeType === 1 && typeof n.copyStyle === 'string' && n.copyStyle
    && !(product && /^H[1-6]$/.test(n.tagName))).forEach((n) => {
    const own = n.copyStyle.split(',').map((s) => s.trim());
    const size = own.find((s) => s.startsWith('p-') && /\d/.test(s[2]));
    const tags = [size ? `text-${size.slice(2)}` : '', own.includes('serif') ? 'serif' : ''].filter(Boolean);
    if (tags.length) h.tagCopy(n, tags.join(','), doc);
  });
}

/**
 * A block built with a section style (a Columns row: `p-1-5`, `serif`) that moves into
 * another section (a tab, a band) loses the style: the copy it set keeps its size and font
 * as bracket tags (`[[text-1-5,serif]…]`; neurosurgical events card titles).
 */
function inlineSectionStyle(unit, doc, h) {
  const parts = (unit.getAttribute('data-section-style') || '').split(',').map((s) => s.trim());
  const size = parts.find((s) => /^p-\d/.test(s));
  const serif = parts.includes('serif');
  if (!size && !serif) return;
  [...unit.querySelectorAll('td > p, td > ul, td > ol, div > p, div > ul, div > ol')]
    .filter((n) => typeof n.copyStyle === 'string')
    .forEach((n) => {
      const own = n.copyStyle.split(',').map((s) => s.trim());
      const tags = [size && own.includes(size) ? `text-${size.slice(2)}` : '', serif && own.includes('serif') ? 'serif' : '']
        .filter(Boolean);
      if (!tags.length) return;
      h.tagCopy(n, tags.join(','), doc);
    });
  unit.removeAttribute('data-section-style');
}

function unitNodes(unit, doc, h) {
  // components a block parser converts after this step (downloads, related cards, hero
  // carousels): moved as they are, the parser finds them in their new place
  if (unit.matches(PARSED)) return [unit];
  if (unit.hasAttribute('data-keep')) {
    const nodes = unit.getAttribute('data-keep') === 'nodes' ? [...unit.children] : [unit];
    if (unit.getAttribute('data-keep') === 'section') inlineSectionStyle(unit, doc, h);
    unit.removeAttribute('data-keep');
    return nodes;
  }
  const box = doc.createElement('div');
  box.append(unit.cloneNode(true));
  return h.cellNodes(box, doc);
}

function contentNodes(container, doc, h) {
  return contentUnits(container).flatMap((unit) => unitNodes(unit, doc, h));
}

function keepNodes(doc, nodes, style) {
  const box = doc.createElement('div');
  box.setAttribute('data-keep', 'nodes');
  if (style) box.setAttribute('data-section-style', style);
  box.append(...nodes);
  return box;
}

function keepBlock(block, from) {
  block.setAttribute('data-keep', 'section');
  // the source row spacing after the component it replaces (markRowEnds; ispies: the empty row
  // after each accordion)
  const end = from && from.getAttribute('data-row-end');
  if (end) block.setAttribute('data-row-end', end);
  return block;
}

const headingLevel = (node) => (node.nodeType === 1 && /^H[1-6]$/.test(node.tagName) ? Number(node.tagName[1]) : 0);

function tabs(main, doc, h) {
  main.querySelectorAll('.c-tabs').forEach((component) => {
    const labels = [...component.querySelectorAll('.tabs-nav a.tab-link')].map((a) => h.text(a));
    const panels = [...component.querySelectorAll('.tabs-content > .tab-content')];
    if (!panels.length) return;
    const contents = panels.map((panel) => contentNodes(panel, doc, h));
    // the tab labels are the deepest headings of the section (the `tabbed` rule)
    const deepest = Math.max(0, ...contents.flat().map(headingLevel));
    const level = Math.min(6, Math.max(2, deepest + 1));
    const nodes = [];
    const panelSections = [];
    contents.forEach((content, i) => {
      if (!content.length) return;
      const heading = doc.createElement(`h${level}`);
      heading.textContent = labels[i] || `Tab ${i + 1}`;
      nodes.push(heading, ...content);
      panelSections.push([heading, ...content]);
    });
    if (!nodes.length) return;
    // in review (staging build only, docs/standardisation/tabs.md): each tab is a `tab-panel`
    // section (its heading the tab label), as accordion panels are; scripts/corp.js builds the tabs
    if (STD_DRAFT_IMPORT) {
      // product pages: a tab's text keeps its source size and font (Text style), as an
      // accordion panel's does (ProCuity "Product highlights": 17.5px copy, a 36.75px heading)
      if (stdProductPage(doc)) contents.forEach((content) => tagPanelCopy(content, doc, h));
      const style = ['tab-panel', component.hasAttribute('data-image-aside') ? 'image-aside' : '']
        .filter(Boolean).join(', ');
      (component.closest('.tabs') || component)
        .replaceWith(...panelSections.map((panel) => keepNodes(doc, panel, style)));
      return;
    }
    const style = component.hasAttribute('data-image-aside') ? 'tabbed, image-aside' : 'tabbed';
    (component.closest('.tabs') || component).replaceWith(keepNodes(doc, nodes, style));
  });
}

/**
 * Product pages (review build): a row of columns that each hold an image and an accordion of
 * one open panel (stryker.com Pangea plates: the plate photo, then "HUMERUS" over its list of
 * design-rationale links, 3 per row) is a Columns row: each accordion becomes its title (a
 * Heading 4, as the source panel title) and its panel's text, so a cell holds the image, the
 * title and the links. The row gets the Columns `accordions` option, which makes each title and
 * its links an accordion item again, open to start with and folding on click, as on the source
 * (customer review: "This content is in an open accordion element on the live site").
 */
function plateColumns(main, doc, h) {
  main.querySelectorAll('.colctrl').forEach((colctrl) => {
    const row = colctrl.querySelector(':scope > .row');
    const cols = row ? [...row.children].filter((c) => h.text(c) || c.querySelector('img')) : [];
    const plate = (col) => {
      const groups = col.querySelectorAll('.panel-group');
      const panels = groups.length === 1 ? groups[0].querySelectorAll(':scope > .panel') : [];
      return panels.length === 1 && !!panels[0].querySelector('.panel-collapse.in, .panel-collapse.show')
        && !!col.querySelector('.c-standalone-image img') && !col.querySelector('.colctrl');
    };
    if (cols.length < 2 || !cols.every(plate)) return;
    cols.forEach((col) => {
      const group = col.querySelector('.panel-group');
      const title = doc.createElement('h4');
      title.textContent = h.text(group.querySelector('.panel-title'));
      const body = [...group.querySelectorAll('.panel-body .c-rich-text-editor')];
      const target = group.closest('.accordion') || group.closest('.c-accordion') || group;
      target.replaceWith(h.richText(doc, [title]), ...body);
    });
    colctrl.setAttribute('data-columns', 'accordions');
  });
}

/**
 * An accordion in a column of a row with other content (Mako surgeon campaign: the clinical
 * studies beside an image) can't be a block in a Columns cell: the row is unwrapped (its
 * columns' content one after the other: the image, then the accordion), so the accordion
 * stays an Accordion, closed as on the source; in a tab the image goes beside it again
 * (`image-aside`).
 */
function accordionsInColumns(main, doc, h) {
  if (stdProductPage(doc)) plateColumns(main, doc, h);
  main.querySelectorAll('.panel-group').forEach((group) => {
    const col = group.closest('[class*="col-sm-"], [class*="col-md-"]');
    const row = col && col.parentElement;
    // filled as the column rows count it (text or media), so the row would become Columns
    const filled = (c) => h.text(c) || c.querySelector('img, iframe, [data-asset-path], form, table');
    if (!row || [...row.children].filter((c) => c !== col && filled(c)).length === 0) return;
    const colctrl = row.closest('.colctrl');
    if (!colctrl) return;
    const wrapper = colctrl.parentElement && /\bcols/.test(colctrl.parentElement.className) ? colctrl.parentElement : colctrl;
    // an image in the third before the accordion's two thirds (Mako surgeon campaign tabs):
    // the tab section gets `image-aside` (tabs, below)
    const cols = [...row.children];
    if (cols.length === 2 && cols[1] === col && /\bcol-sm-4\b/.test(cols[0].className)
      && cols[0].querySelector('img') && !h.text(cols[0])) {
      const tabSet = colctrl.closest('.c-tabs');
      if (tabSet) tabSet.setAttribute('data-image-aside', '');
    }
    wrapper.replaceWith(...cols.flatMap((c) => [...c.children]));
  });
}

/** The content of a block table's cells (its rows after the name row), in order. */
function blockCells(table) {
  return [...table.querySelectorAll(':scope > tbody > tr, :scope > tr')].slice(1)
    .flatMap((tr) => [...tr.children].flatMap((td) => [...td.childNodes]));
}

/**
 * The Accordion options of a source accordion: `open` when every panel starts open
 * (.panel-collapse.in, ispies), `gray-list` when each panel's list sits in a light-grey box
 * (a .has-background.bg-light-gray rich text holding the list).
 */
function accordionOptions(panels) {
  const open = panels.every((p) => p.querySelector('.panel-collapse.in, .panel-collapse.show'));
  const gray = panels.every((p) => [...p.querySelectorAll('.has-background.bg-light-gray')]
    .some((b) => b.querySelector('ul, ol')));
  return [open ? 'open' : '', gray ? 'gray-list' : ''].filter(Boolean).join(', ');
}

// what becomes a block in a panel: a block table, or a source component one of the template's
// parsers turns into a block (import-corp-pages.js: Video, Cards Corp resources and teaser)
const BLOCK_SOURCES = 'table, .c-resourcesanddownload, .c-standalone-video, .c-customizeable';

function accordions(main, doc, h) {
  main.querySelectorAll('.panel-group').forEach((group) => {
    const panels = [...group.querySelectorAll(':scope > .panel')].filter((p) => p.querySelector('.panel-title'));
    if (!panels.length) return;
    const options = accordionOptions(panels);
    const name = options ? `Accordion (${options})` : 'Accordion';
    const items = panels.map((panel) => ({
      label: h.text(panel.querySelector('.panel-title')),
      body: contentNodes(panel.querySelector('.panel-body') || panel, doc, h),
    }));
    items.forEach(({ body }) => tagPanelCopy(body, doc, h));
    const target = group.closest('.c-accordion') || group;
    // in review (staging build only, docs/standardisation/accordion.md): the accordion's title
    // (heading-above, 16 accordions) is a Heading 3 right before it, in the same section
    const subheading = STD_DRAFT_IMPORT && [...target.querySelectorAll('.component-subheading')]
      .find((el) => !el.closest('.panel') && h.text(el));
    // (Futura bold on stryker.com: a bold Heading 3)
    const title = subheading ? doc.createElement('h3') : null;
    if (title) {
      const bold = doc.createElement('strong');
      bold.textContent = h.text(subheading);
      title.append(bold);
    }
    const keepWithTitle = (block) => {
      if (!title) return [block];
      title.setAttribute('data-keep', 'section');
      block.setAttribute('data-keep', 'join');
      return [title, block];
    };
    // a block in a panel: a block table, or a component a parser makes a block of later (the
    // parsers run after this transformer: a Resources and downloads list in a panel would
    // otherwise end up as a block table inside the Accordion's cell, e.g. Invision)
    const isBlock = (n) => n.nodeType === 1
      && (n.matches(BLOCK_SOURCES) || !!n.querySelector(BLOCK_SOURCES));
    const nested = items.some(({ body }) => body.some(isBlock));
    // in a tab, panels can't be sections: the blocks in a panel (Columns rows, e.g. the Mako
    // surgeon campaign clinical studies: image | text) give their cells' content, so the
    // panels stay an Accordion (closed, as on the source)
    if (nested && target.closest('.tab-content')) {
      items.forEach((item) => {
        item.body = item.body.flatMap((n) => (n.nodeType === 1 && n.matches('table') ? blockCells(n) : [n]));
      });
      if (items.some(({ body }) => body.some((n) => n.nodeType === 1 && n.matches('table')))) return;
      const rows = items.map(({ label, body }) => {
        const p = doc.createElement('p');
        p.textContent = label;
        return [p, body];
      });
      const block = WebImporter.Blocks.createBlock(doc, { name, cells: rows });
      target.replaceWith(...keepWithTitle(keepBlock(block, target)));
      return;
    }
    if (nested) {
      if (title) target.before(keepNodes(doc, [title]));
      // in review (staging build only, docs/standardisation/accordion.md): panels that all start
      // open keep it, `accordion-open` on the panel sections (scripts/corp.js)
      const style = STD_DRAFT_IMPORT && options.split(', ').includes('open')
        ? 'accordion-panel, accordion-open' : 'accordion-panel';
      items.forEach(({ label, body }) => {
        const heading = doc.createElement('h4');
        heading.textContent = label;
        target.before(keepNodes(doc, [heading, ...body], style));
      });
      target.remove();
      return;
    }
    const rows = items.map(({ label, body }) => {
      const p = doc.createElement('p');
      p.textContent = label;
      return [p, body];
    });
    const block = WebImporter.Blocks.createBlock(doc, { name, cells: rows });
    target.replaceWith(...keepWithTitle(keepBlock(block, target)));
  });
}

/** The id EDS gives a heading with this text (aem.js toClassName). */
function headingId(label) {
  return label.toLowerCase().replace(/[^0-9a-z]/gi, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
}

function navigationBars(main, doc, h) {
  main.querySelectorAll('.c-navigation-bar').forEach((component) => {
    const rows = [...component.querySelectorAll('.nav-wrap a.anchor')]
      .map((a) => h.text(a))
      .filter(Boolean)
      .map((label) => {
        const p = doc.createElement('p');
        p.textContent = label;
        const a = doc.createElement('a');
        a.href = `#${headingId(label)}`;
        a.textContent = label;
        return [p, a];
      });
    if (!rows.length) {
      component.remove();
      return;
    }
    (component.closest('.navigationbar') || component)
      .replaceWith(keepBlock(WebImporter.Blocks.createBlock(doc, { name: 'Sticky Nav', cells: rows })));
  });
}

/**
 * Review build (as before the merge with main): a band's content in band sections.
 * @returns {Element[]} the sections
 */
function reviewBandSections(component, colour, doc, h) {
  // review build, product pages: a band whose text is all centred (SafeAir testimonial) is
  // centred (`text-center`, a standard section style)
  const product = stdProductPage(doc);
  const lines = product ? [...component.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li')]
    .filter((el) => el.textContent.trim()) : [];
  const centred = lines.length > 0 && lines.every((el) => el.closest('[style*="text-align: center"], [style*="text-align:center"], .text-center'));
  // (a band inside the page container is drawn at its width on stryker.com, not across the
  // window: MOLLI's two light grey panels, 1410px at 1440px; a box at the content width)
  // (marked before the page is rebuilt: import-corp-pages.js preprocess)
  const contained = product && component.hasAttribute('data-std-contained');
  // (its colour as the standard box name, without the full width its older name brings)
  const box = contained ? (SECTION_OPTIONS.aliases[colour] || [colour]).filter((o) => o !== 'full-bleed').join(', ') : colour;
  const style = [box, contained ? '' : 'full-bleed', centred ? 'text-center' : ''].filter(Boolean).join(', ');
  // the panel's content in band sections; a section it holds (tabs, accordion panels:
  // `data-keep="nodes"` with a style) keeps its style and gets the band's (Mako surgeon
  // campaign: `blue, full-bleed, tabbed`)
  const out = [];
  let run = [];
  // the style of the band section being collected (the band's, or a side-by-side part's)
  let runStyle = style;
  const flush = () => {
    // review build, product pages: the band's copy keeps its own size and font as Text style
    // (a band has no copy style of its own; SafeAir testimonial 1.75x Futura bold quote over a
    // 1.5x Egyptienne attribution), as an Accordion panel's copy does
    if (product) tagPanelCopy(run, doc, h);
    if (run.length) out.push(keepNodes(doc, run, runStyle));
    run = [];
    runStyle = style;
  };
  contentUnits(component).forEach((unit) => {
    const keep = unit.getAttribute('data-keep');
    const flex = product && keep === 'section'
      && /\bflex\b/.test(unit.getAttribute('data-section-style') || '');
    if (keep === 'nodes' && unit.hasAttribute('data-section-style')) {
      flush();
      unit.setAttribute('data-section-style', `${style}, ${unit.getAttribute('data-section-style')}`);
      out.push(unit);
    } else if (flex) {
      // review build, product pages: a side-by-side part (its first part, the parts joined to
      // it after) is a band section of its own, with the band's style (Mako "Q Guidance
      // System display monitors" Panels beside the photo, under the band's heading)
      flush();
      runStyle = `${style}, ${unit.getAttribute('data-section-style')}`;
      unit.removeAttribute('data-section-style');
      run.push(...unitNodes(unit, doc, h));
    } else if (runStyle !== style && keep === 'join') {
      run.push(...unitNodes(unit, doc, h));
    } else {
      if (runStyle !== style) flush();
      run.push(...unitNodes(unit, doc, h));
    }
  });
  flush();
  return out;
}

/**
 * A band's content in band sections (other builds, main).
 * @returns {Element[]} the sections
 */
function bandSections(component, colour, doc, h) {
  const style = [colour, 'full-bleed'].filter(Boolean).join(', ');
  // the panel's content in band sections; a section it holds (tabs, accordion panels:
  // `data-keep="nodes"` with a style) keeps its style and gets the band's (Mako surgeon
  // campaign: `blue, full-bleed, tabbed`)
  const out = [];
  let run = [];
  // the band keeps its headings' styles (CLOUT "Established safety outcomes": a centred
  // 1.5em Egyptienne h2 → `center, h2-1-5, h-serif`), `center` when all its content is
  // centred (rich text centred inline, rows with `center`)
  let extras = [];
  let centred = true;
  const CENTRED = '[style*="text-align: center"], [style*="text-align:center"], .text-center';
  const flush = () => {
    // (only a band centred as a whole: its heading styles; a left-aligned band keeps the
    // section's own heading look)
    const styles = [style, ...(centred && run.length ? ['center', ...new Set(extras)] : [])];
    if (run.length) out.push(keepNodes(doc, run, styles.filter(Boolean).join(', ')));
    run = [];
    extras = [];
    centred = true;
  };
  contentUnits(component).forEach((unit) => {
    if (unit.getAttribute('data-keep') === 'nodes' && unit.hasAttribute('data-section-style')) {
      flush();
      unit.setAttribute('data-section-style', `${style}, ${unit.getAttribute('data-section-style')}`);
      out.push(unit);
      return;
    }
    const rowStyle = (unit.getAttribute('data-section-style') || '').split(',').map((s) => s.trim());
    const blocks = unit.matches('.c-rich-text-editor')
      ? [...unit.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li')].filter((el) => h.text(el)) : [];
    if (unit.matches('.c-rich-text-editor')) {
      // (an empty rich text, CLOUT's "&nbsp;" after the figures, does not count)
      if (!blocks.every((el) => el.closest(CENTRED))) centred = false;
    } else if (!rowStyle.includes('center') && unit.getAttribute('data-centred') !== 'true') centred = false;
    const nodes = unitNodes(unit, doc, h);
    nodes.forEach((n) => {
      if (n.headingStyle) extras.push(n.headingStyle);
      if (n.nodeType === 1 && /^H[2-3]$/.test(n.tagName) && n.serifHeading) extras.push('h-serif');
    });
    run.push(...nodes);
  });
  flush();
  return out;
}

function fullBleedPanels(main, doc, h) {
  main.querySelectorAll('.c-full-bleed-panel').forEach((component) => {
    const colour = colourStyle(component);
    const out = STD_DRAFT_IMPORT
      ? reviewBandSections(component, colour, doc, h) : bandSections(component, colour, doc, h);
    // an empty gold panel (OR staff: the 34px gold band under the page title): `gold-bar`
    if (!out.length && /^(bg-)?gold$/.test(colour) && !h.text(component)) {
      const bar = keepNodes(doc, [], 'gold-bar');
      // the row spacing after it (markRowEnds: the gold bar ends the title row)
      const end = component.getAttribute('data-row-end');
      if (end) bar.setAttribute('data-row-end', end);
      out.push(bar);
    }
    if (!out.length) return;
    // review build, product pages: the space stryker.com shows below the band (markBandGaps) is
    // a spacer section after it
    const space = stdProductPage(doc) && component.getAttribute('data-std-space-after');
    if (space) {
      const spacer = keepNodes(doc, [], 'spacer');
      spacer.setAttribute('data-std-spacer', space);
      out.push(spacer);
    }
    (component.closest('.fullbleedpanel') || component).replaceWith(...out);
  });
}

// in review (staging build only, STD_DRAFT_IMPORT): a source box → the Panel choices of the
// package (docs/standardisation/panel.md): the box colour (every stryker.com colour, exact),
// the soft shadow of a dimensional box, the gradient direction, the inner spacing step and
// centred text
const PANEL_BOX_COLOURS = {
  white: 'box-white',
  gold: 'box-gold',
  orange: 'box-dark-gold',
  'light-gray': 'box-gray',
  'lighter-gray': 'box-pale-gray',
  gray: 'box-mid-gray',
  black: 'box-black',
  'golden-gradient': 'box-gold-gradient',
  'gray-gradient': 'box-gray-gradient',
  'dark-orange-gradient': 'box-orange-gradient',
  blue: 'box-blue',
  'dark-blue-gradient': 'box-blue-gradient',
  'dark-teal-gradient': 'box-teal-gradient',
  teal: 'box-teal',
  purple: 'box-purple',
  'dark-gray': 'box-dark',
  'dark-purple-gradient': 'box-purple-gradient',
};
// the source padding % per side → the nearest step (the median of the sides; 5% the default);
// a box without one keeps the rich text's own 10px: the small step
const PANEL_SPACE_STEPS = [[0, 'space-none'], [3, 'space-s'], [5, ''], [10, 'space-l']];

/**
 * The Panel options of a source box, or '' when it isn't a box (a white box without the
 * dimensional shadow reads as the page).
 * @param {Element} box The .has-background / .dimensional-box element
 * @param {Element} component Its rich text component
 */
export function panelOptions(box, component) {
  const bg = (box.className.match(/\bbg-([a-z-]+)/) || [])[1] || '';
  const shadow = box.classList.contains('dimensional-box');
  const colour = PANEL_BOX_COLOURS[bg] || (shadow ? 'box-white' : '');
  if (!colour || (colour === 'box-white' && !shadow)) return '';
  let gradient = '';
  if (colour.endsWith('-gradient') && box.classList.contains('inverse')) {
    gradient = box.classList.contains('top-to-bottom') ? 'gradient-up' : 'gradient-reverse';
  }
  const values = ['top', 'right', 'bottom', 'left']
    .map((side) => (box.getAttribute('style') || '').match(new RegExp(`padding-${side}\\s*:\\s*([\\d.]+)%`)))
    .filter(Boolean).map((m) => Number(m[1])).sort((a, b) => a - b);
  let space = 'space-s';
  if (values.length) {
    const median = values[Math.floor(values.length / 2)];
    // product pages: `None` only for a box without padding; a little padding (the STA "Your
    // next step…" blue box: 1%) is the nearest step that keeps the text off the box's edge
    const steps = stdProductPage(box.ownerDocument) && median > 0
      ? PANEL_SPACE_STEPS.filter(([v]) => v > 0) : PANEL_SPACE_STEPS;
    [, space] = steps.reduce((best, step) => (Math.abs(step[0] - median)
      < Math.abs(best[0] - median) ? step : best));
  }
  const items = [...component.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li')]
    .filter((el) => el.textContent.trim());
  const centred = items.length > 0 && items.every((el) => !!el.closest('.text-center, [style*="text-align: center"], [style*="text-align:center"]'));
  return [colour, shadow ? 'shadow' : '', gradient, space, centred ? 'text-center' : '']
    .filter(Boolean).join(', ');
}

// a source copy or heading size style → its size tag (Text style marker), relative to the
// text it sits in (a Heading 2 enlarged 1.5 times: `text-1-5`)
const PANEL_SIZE_TAGS = {
  'p-1-25': 'text-1-25',
  'p-1-5': 'text-1-5',
  'p-1-75': 'text-1-75',
  'p-2': 'text-2',
  'p-2-5': 'text-2-5',
  disclaimer: 'text-0-8',
  'h2-0-8': 'text-0-8',
  'h2-1-5': 'text-1-5',
  'h1-1-25': 'text-1-25',
};

/**
 * In review (staging build): the text of a Panel keeps its source sizes and fonts as Text
 * style markers (a page's section styles can't style one block), each paragraph, list or
 * heading with its own. On the boxes whose default text is white (blue, teal, purple, dark
 * grey and the blue and purple gradients) a white colour tag says nothing: it is dropped, so
 * a gold label (Bold + Italic) inside keeps its gold, as on stryker.com.
 */
function panelCopy(cellNodes, options, doc, h, component) {
  const parts = (style) => (style || '').split(',').map((x) => x.trim()).filter(Boolean);
  const squash = (value) => value.replace(/\[\[[^\][]+\]|\]/g, '').replace(/[\s\u00a0]+/g, '');
  // text that is not in a paragraph (a rich text without <p>) becomes one, as the editor writes it
  const nodes = [];
  cellNodes.forEach((n) => {
    const inline = n.nodeType === 3 || (n.nodeType === 1 && n.matches('a, b, br, em, i, span, strong, sub, sup, u'));
    if (!inline) {
      nodes.push(n);
      return;
    }
    let last = nodes[nodes.length - 1];
    if (!last || !last.panelParagraph) {
      if (n.nodeType === 3 && !n.textContent.trim()) return;
      last = doc.createElement('p');
      last.panelParagraph = true;
      last.copyStyle = n.copyStyle;
      nodes.push(last);
    }
    last.append(n);
  });
  // the source paragraphs and headings of the box, by their text
  const sources = new Map([...component.querySelectorAll('p, h1, h2, h3, h4, h5, h6')]
    .map((el) => [squash(el.textContent), el]));
  // the size of a source text all in size spans (nested ones multiply: 1.5em in 1.75em is
  // 2.625, the TEACH Talks titles) → the nearest size tag
  const STEPS = [[0.8, 'text-0-8'], [1.25, 'text-1-25'], [1.5, 'text-1-5'], [1.75, 'text-1-75'], [2, 'text-2'], [2.5, 'text-2-5']];
  const sizeOf = (el) => {
    const factor = [...el.querySelectorAll('[class*="fontsize-"]')]
      .filter((span) => squash(span.textContent) === squash(el.textContent))
      .map((span) => (span.className.match(/fontsize-(\d+)(?:-(\d+))?em/) || []))
      .filter((m) => m[1])
      .reduce((f, m) => f * (m[1] === '8' && !m[2] ? 0.8 : Number(`${m[1]}.${m[2] || 0}`)), 1);
    if (Math.abs(factor - 1) < 0.05) return '';
    const off = ([step]) => Math.abs(Math.log(step / factor));
    return STEPS.reduce((a, b) => (off(b) < off(a) ? b : a))[1];
  };
  // serif: all the text outside Futura bold runs is in span.urw-egyptienne
  const serifPlain = (el) => {
    const walker = el.ownerDocument.createTreeWalker(el, 4);
    let plain = 0;
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      // (bracket tags an earlier step wrote around the text don't count)
      // (review build, product pages: nor do footnote numbers, Mako "Global statistics
      // through 2025<sup>5</sup>")
      if (squash(t.nodeValue) && !t.parentElement.closest('.futura-bold, b, strong')
        && !(stdReviewPage(el.ownerDocument) && t.parentElement.closest('sup, sub'))) {
        if (!t.parentElement.closest('.urw-egyptienne')) return false;
        plain += 1;
      }
    }
    return plain > 0;
  };
  // tags the element's text: one tag around it all, or, when bold words must stay Futura in a
  // serif text or the text already has tags, each piece between the tags already there (so
  // the tags stay paired), the serif only outside Bold and nothing a tag around it already sets
  const TOKENS = /(\[\[[^\][]+\]|\])/;
  const SIZE = /^text-\d/;
  const tagRuns = (el, size, serif) => {
    if (!size && !serif) return;
    // one text node per run of text (the cleanup leaves the source's pieces apart)
    el.normalize();
    const hasTags = el.textContent.includes('[[');
    const hasBold = [...el.querySelectorAll('strong, b')].some((b) => b.textContent.trim());
    if (!hasTags && !(serif && hasBold)) {
      if (!el.firstChild) return;
      el.firstChild.before(doc.createTextNode(`[[${[size, serif ? 'serif' : ''].filter(Boolean).join(',')}]`));
      el.lastChild.after(doc.createTextNode(']'));
      return;
    }
    const walker = doc.createTreeWalker(el, 4);
    const texts = [];
    for (let t = walker.nextNode(); t; t = walker.nextNode()) texts.push(t);
    const open = [];
    texts.forEach((t) => {
      const b = t.parentElement.closest('strong, b');
      const inBold = !!b && el.contains(b);
      t.nodeValue = t.nodeValue.split(TOKENS).map((x, i) => {
        if (i % 2 === 1) {
          if (x === ']') open.pop();
          else open.push(x.slice(2, -1).split(',').map((c) => c.trim()));
          return x;
        }
        if (!x.trim()) return x;
        const has = (test) => open.some((tags) => tags.some(test));
        const tags = [size && !has((c) => SIZE.test(c)) ? size : '',
          serif && !inBold && !has((c) => c === 'serif') ? 'serif' : ''].filter(Boolean);
        return tags.length ? `[[${tags.join(',')}]${x}]` : x;
      }).join('');
    });
  };
  nodes.filter((n) => n.nodeType === 1).forEach((n) => {
    const heading = /^H\d$/.test(n.tagName);
    const style = heading ? parts(n.headingStyle) : parts(n.copyStyle);
    const src = sources.get(squash(n.textContent));
    const size = (src && sizeOf(src)) || style.map((x) => PANEL_SIZE_TAGS[x]).find(Boolean) || '';
    const serif = (heading ? n.serifHeading : style.includes('serif')) || (!!src && serifPlain(src));
    if (n.matches('ul, ol')) {
      if (size || serif) h.tagCopy(n, [size, serif ? 'serif' : ''].filter(Boolean).join(','), doc);
    } else tagRuns(n, size, serif);
  });
  if (!/\bbox-(blue|teal|purple|dark|blue-gradient|purple-gradient)\b/.test(options)) return nodes;
  nodes.forEach((n) => {
    const walker = doc.createTreeWalker(n, 4);
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      t.nodeValue = t.nodeValue.replace(/\[\[([^\][]+)\]/g, (all, raw) => {
        const kept = raw.split(',').map((c) => c.trim()).filter((c) => c !== 'color-white');
        return `[[${kept.length ? kept.join(',') : 'panel-text'}]`;
      });
    }
  });
  return nodes;
}

/** A rich-text component whose content is a box (dimensional box, coloured box): `Panel`. */
function textBoxes(main, doc, h) {
  main.querySelectorAll('.c-rich-text-editor').forEach((component) => {
    if (component.closest('.pDiv, .panel-group, .c-full-bleed-panel, .c-tabs, [data-keep]')) return;
    const box = component.querySelector(':scope > .dimensional-box, :scope > .has-background, :scope > div > .dimensional-box');
    if (!box || !h.text(box)) return;
    // a box in a column of a row with other content: Columns styling (package 2)
    const col = component.closest('[class*="col-sm-"], [class*="col-md-"]');
    const row = col && col.parentElement;
    if (row && [...row.children].filter((c) => c !== col && h.text(c)).length) return;
    // product pages: a box that holds only a link is a button (a Bold link alone on its line,
    // the standard button; ProCuity article: "EXPERIENCE PROCUITY" in a teal box), centred
    // when the source centres it
    const links = [...box.querySelectorAll('a[href]')];
    if (stdProductPage(doc) && links.length === 1 && h.text(links[0]) === h.text(box)) {
      const p = doc.createElement('p');
      if (box.querySelector('[style*="text-align: center"], [style*="text-align:center"]')) p.setAttribute('style', 'text-align: center;');
      // (Bold as <strong>: a Futura bold span around a link is the bold underlined link, not
      // a button; the link's own text without its colour tags)
      const bold = doc.createElement('strong');
      const a = doc.createElement('a');
      a.setAttribute('href', links[0].getAttribute('href'));
      a.textContent = h.text(links[0]).replace(/\[\[[^\][]*\]|\]/g, '').trim();
      bold.append(a);
      p.append(bold);
      const plain = doc.createElement('div');
      plain.append(p);
      box.replaceWith(plain);
      return;
    }
    let variant = '';
    if (STD_DRAFT_IMPORT) {
      // review build: the Panel's options (docs/standardisation/panel.md)
      variant = panelOptions(box, component);
      if (!variant) return;
    } else if (box.classList.contains('dimensional-box')) variant = 'left';
    // the gold gradient box (TEACH talks "Course overview": dark gold to gold)
    else if (box.classList.contains('bg-golden-gradient')) variant = 'gold-gradient';
    else {
      const colour = colourStyle(box);
      variant = {
        gold: 'gold', 'light-gray': 'gray', dark: 'dark', blue: 'blue',
      }[colour] || '';
      if (!variant) return;
    }
    let nodes = contentNodes(component, doc, h);
    if (!nodes.length) return;
    if (STD_DRAFT_IMPORT) nodes = panelCopy(nodes, variant, doc, h, component);
    // product pages: the box in one half of a two-half row whose other half is empty (Mako
    // "Mako SmartRobotics™ Global statistics", a white shadow box over the left half) keeps its
    // width: Columns two equal with that cell's box (the Panel's box options), the other empty
    const halves = row && [...row.children].filter((c) => /\bcol-(sm|md)-6\b/.test(c.className));
    if (stdProductPage(doc) && halves && halves.length === 2 && row.children.length === 2) {
      const first = halves[0] === col;
      const cells = first ? [nodes, ''] : ['', nodes];
      const name = `Columns (columns-50-50, ${variant}${first ? ', box-first' : ''})`;
      const block = WebImporter.Blocks.createBlock(doc, { name, cells: [cells] });
      (col.closest('.colctrl') || component).replaceWith(keepBlock(block));
      return;
    }
    // the box's copy sizes and font as tags (the Panel has no section style of its own; the
    // review build: panelCopy)
    if (!STD_DRAFT_IMPORT) tagPanelCopy(nodes, doc, h);
    const name = variant ? `Panel (${variant})` : 'Panel';
    (component.closest('.text') || component).replaceWith(keepBlock(WebImporter.Blocks.createBlock(doc, { name, cells: [[nodes]] })));
  });
}

function groupLists(main, doc, h) {
  main.querySelectorAll('.c-grouplist').forEach((component) => {
    const title = component.querySelector(':scope > h2');
    const cells = [...component.querySelectorAll('.list-container')].map((group) => {
      const nodes = [];
      const heading = group.querySelector('h3');
      if (heading && h.text(heading)) {
        const h3 = doc.createElement('h3');
        h3.textContent = h.text(heading);
        nodes.push(h3);
      }
      const ul = doc.createElement('ul');
      group.querySelectorAll('li a[href]').forEach((link) => {
        const li = doc.createElement('li');
        const a = doc.createElement('a');
        a.href = link.getAttribute('href');
        a.textContent = h.text(link);
        li.append(a);
        ul.append(li);
      });
      if (ul.children.length) nodes.push(ul);
      return nodes;
    }).filter((nodes) => nodes.length);
    if (!cells.length) return;
    const out = [];
    if (title && h.text(title)) {
      const h2 = doc.createElement('h2');
      h2.textContent = h.text(title);
      out.push(h.richText(doc, [h2]));
    }
    out.push(keepBlock(WebImporter.Blocks.createBlock(doc, { name: 'Columns (columns-50-50, link-groups)', cells: [cells] })));
    (component.closest('.grouplist') || component).replaceWith(...out);
  });
}

/**
 * Fast facts (OR staff: the "Mako Total Knee / Hip / Partial Knee" band titles the sticky
 * navigation scrolls to): the title as a Heading 2, any other text as paragraphs.
 */
function fastFacts(main, doc, h) {
  // in review (staging build only): the title, then the number + text pairs as `Statistics
  // (inline)` (docs/standardisation/statistics.md)
  if (STD_DRAFT_IMPORT) {
    main.querySelectorAll('.c-fastfacts').forEach((component) => {
      const items = [...component.querySelectorAll('.c-fastfacts-item')]
        .map((item) => [item.querySelector('.c-fastfacts-number'), item.querySelector('.c-fastfacts-text')])
        .filter(([n]) => n && h.text(n));
      if (!items.length) return;
      const title = component.querySelector('.c-fastfacts-title');
      const out = [];
      if (title && h.text(title)) {
        const h2 = doc.createElement('h2');
        h2.textContent = h.text(title);
        out.push(h.richText(doc, [h2]));
      }
      const cells = items.map(([n, t]) => [n.textContent.trim(), t ? t.textContent.trim() : '']);
      const options = [items.length !== 3 ? `cols-${Math.min(items.length, 6)}` : '', 'inline'].filter(Boolean);
      const from = component.closest('.fastfacts') || component;
      out.push(keepBlock(WebImporter.Blocks.createBlock(doc, { name: `Statistics (${options.join(', ')})`, cells }), from));
      from.replaceWith(...out);
    });
  }
  main.querySelectorAll('.c-fastfacts').forEach((component) => {
    const nodes = [...component.querySelectorAll('h2, h3, h4, p, li')]
      .filter((el) => h.text(el) && !el.querySelector('h2, h3, h4, p, li'))
      .map((el) => {
        const copy = doc.createElement(el.matches('.c-fastfacts-title') ? 'h2' : 'p');
        copy.textContent = h.text(el);
        return copy;
      });
    if (!nodes.length) {
      component.remove();
      return;
    }
    (component.closest('.fastfacts') || component).replaceWith(h.richText(doc, nodes));
  });
}

/**
 * A page hero (TEACH thank-you): its title (gold when the source colours it), subhead,
 * text and image. Text beside the image (two columns) is `Columns (columns-50-50)`; the
 * image is the desktop one (the picture source from 480px). Its bottom rule
 * (.border-bottom-gold, a 1px grey line on stryker.com) is a separator before what follows.
 */
export function pageHeroes(main, doc, h) {
  // in review (staging build): also the hero component (.c-hero, 13 page intros)
  main.querySelectorAll(STD_DRAFT_IMPORT ? '.c-page-hero, .c-hero' : '.c-page-hero').forEach((component) => {
    const columnNodes = (col) => [...col.querySelectorAll('h1, h2, p, img')].flatMap((el) => {
      if (el.matches('img')) {
        const source = el.closest('picture') && el.closest('picture').querySelector('source[srcset]');
        const img = doc.createElement('img');
        img.setAttribute('src', source ? source.getAttribute('srcset').split(/\s+/)[0] : el.getAttribute('src'));
        img.setAttribute('alt', el.getAttribute('alt') || '');
        const p = doc.createElement('p');
        p.append(img);
        return [p];
      }
      if (!h.text(el)) return [];
      const copy = doc.createElement(el.tagName.toLowerCase());
      const gold = /^(?:#ffb500|rgb\(\s*255\s*,\s*181\s*,\s*0\s*\))$/i
        .test(((el.getAttribute('style') || '').match(/color\s*:\s*([^;]+)/i) || [])[1]?.trim() || '');
      // the hero's title is Futura bold 28px, its subhead Egyptienne light 24.5px (stryker.com)
      if (el.matches('h1')) {
        const strong = doc.createElement('strong');
        strong.textContent = h.text(el);
        copy.append(doc.createTextNode(gold ? '[[text-2][[color-gold]' : '[[text-2]'), strong, doc.createTextNode(gold ? ']]' : ']'));
      } else if (el.matches('h2')) {
        copy.textContent = `[[text-1-75,serif]${h.text(el)}]`;
      } else copy.textContent = gold ? `[[color-gold]${h.text(el)}]` : h.text(el);
      return [copy];
    });
    const cols = [...component.querySelectorAll('.row > [class*="col-"]')].filter((col) => h.text(col) || col.querySelector('img'));
    // in review (staging build only, docs/standardisation/hero-corp.md): the page intro is
    // the hero's page-hero layout — the copy (title plain or gold, subhead, text) and the
    // image as two rows; the grey rule is the layout's own (no-rule without it)
    if (STD_DRAFT_IMPORT) {
      const copy = [];
      const pics = [];
      // the text after a list in the intro (the browser ends the text paragraph before the
      // list, so the rest is loose text in the column: Masimo LNCS "Sustainability Solutions
      // offers…"): a paragraph of its own
      cols.forEach((col) => [...col.childNodes]
        .filter((n) => n.nodeType === 3 && n.textContent.trim())
        .forEach((n) => {
          const p = doc.createElement('p');
          n.replaceWith(p);
          p.append(n);
        }));
      cols.forEach((col) => col.querySelectorAll('h1, h2, p, img, ul, ol').forEach((el) => {
        // a list in the intro text (stryker.com writes it inside the text paragraph, which the
        // browser closes before it: Save Simply "• One vendor to order from"): its items as a
        // list, without the typed bullet (the list has its own)
        if (el.matches('ul, ol')) {
          if (el.parentElement.closest('ul, ol, h1, h2')) return;
          const list = doc.createElement(el.tagName.toLowerCase());
          [...el.children].filter((li) => li.matches('li') && h.text(li)).forEach((li) => {
            const item = doc.createElement('li');
            item.textContent = h.text(li).replace(/^[•·▪‣◦]\s*/, '');
            list.append(item);
          });
          if (list.children.length) copy.push(list);
          return;
        }
        if (el.closest('ul, ol')) return;
        if (el.matches('img')) {
          const source = el.closest('picture') && el.closest('picture').querySelector('source[srcset]');
          const img = doc.createElement('img');
          img.setAttribute('src', source ? source.getAttribute('srcset').split(/\s+/)[0] : el.getAttribute('src'));
          img.setAttribute('alt', el.getAttribute('alt') || '');
          pics.push(img);
          return;
        }
        // a paragraph inside the title or subhead is part of it
        if (!h.text(el) || (el.parentElement && el.parentElement.closest('h1, h2'))) return;
        let tag = 'p';
        if (el.matches('h1, p.title')) tag = 'h1';
        else if (el.matches('h2, p.subhead')) tag = 'h2';
        if (tag === 'h1' && copy.some((n) => n.tagName === 'H1')) return;
        const node = doc.createElement(tag);
        // the title is gold on 479 of 481 page heroes (headColor); black when the source sets it
        const styled = el.matches('[style*="color"]') ? el : el.querySelector('[style*="color"]');
        const black = styled && /#000\b|#000000|rgba?\(\s*0\s*,\s*0\s*,\s*0\s*[,)]/i.test(styled.getAttribute('style') || '');
        const titleGold = tag === 'h1' && !black;
        if (tag === 'h1') {
          const strong = doc.createElement('strong');
          if (titleGold) {
            const em = doc.createElement('em');
            em.textContent = h.text(el);
            strong.append(em);
          } else strong.textContent = h.text(el);
          node.append(strong);
        } else node.textContent = h.text(el);
        copy.push(node);
      }));
      if (!copy.length && !pics.length) return;
      const options = ['page-hero'];
      if (!pics.length) options.push('no-image');
      if (!component.querySelector('.border-bottom-gold')) options.push('no-rule');
      const rows = [[copy]];
      if (pics.length) rows.push([pics[0]]);
      const block = keepBlock(WebImporter.Blocks.createBlock(doc, { name: `Hero Corp (${options.join(', ')})`, cells: rows }));
      (component.closest('.pagehero, .hero') || component).replaceWith(block);
      return;
    }
    const cells = cols.map(columnNodes).filter((nodes) => nodes.length);
    if (!cells.length) return;
    const out = cells.length === 2
      ? [keepBlock(WebImporter.Blocks.createBlock(doc, { name: 'Columns (columns-50-50)', cells: [cells] }))]
      : [h.richText(doc, cells.flat())];
    if (component.querySelector('.border-bottom-gold')) {
      const rule = doc.createElement('div');
      rule.className = 'sectionseparator';
      out.push(rule);
    }
    (component.closest('.pagehero') || component).replaceWith(...out);
  });
}

function engagementCtas(main, doc, h) {
  main.querySelectorAll('.c-engagementcta').forEach((component) => {
    const nodes = [];
    const desc = component.querySelector('.m-c-subheading-description');
    if (desc && h.text(desc)) {
      [...desc.children].filter((el) => h.text(el)).forEach((el) => nodes.push(el.cloneNode(true)));
    }
    // each button (an icon and/or a label: the social buttons on the spine pages) as a
    // button link (bold, on its own line), its label the text or the icon's alt text
    component.querySelectorAll('.btn-container a[href]').forEach((link) => {
      const img = link.querySelector('img');
      const label = h.text(link) || (img && (img.getAttribute('alt') || '').trim()) || link.getAttribute('href');
      const a = doc.createElement('a');
      a.href = link.getAttribute('href');
      a.textContent = label;
      const strong = doc.createElement('strong');
      strong.append(a);
      const p = doc.createElement('p');
      p.append(strong);
      nodes.push(p);
    });
    if (!nodes.length) return;
    (component.closest('.engagementcta') || component).replaceWith(h.richText(doc, nodes));
  });
}

// in review (staging build only, STD_DRAFT_IMPORT; docs/standardisation/interactive-image.md):
// an interactive image whose Dynamic Media image has hotspots (its image map, read while
// importing) → `Interactive Image`: the image, then a row per hotspot (letter | its place, in
// percent across and down, the centre of its area | its link). Without hotspots it stays an image.
function hotspotsOf(path) {
  try {
    // synchronous on purpose: the import transformers are synchronous
    const xhr = new XMLHttpRequest();
    xhr.open('GET', `https://media-assets.stryker.com/is/image/${encodeURI(path)}?req=set,json`, false);
    xhr.send();
    if (xhr.status !== 200) return [];
    const text = xhr.responseText;
    const { item } = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)).set || {};
    const areas = item && item.map && [].concat(item.map.area || []);
    if (!areas || !Number(item.dx) || !Number(item.dy)) return [];
    const pct = (v, of) => Math.round((v / of) * 1000) / 10;
    return areas.map((area) => {
      const c = String(area.coords || '').split(',').map(Number);
      const xs = c.filter((_, i) => i % 2 === 0);
      const ys = c.filter((_, i) => i % 2 === 1);
      if (!xs.length || !area.href) return null;
      return {
        label: area.alt || '',
        x: pct((Math.min(...xs) + Math.max(...xs)) / 2, Number(item.dx)),
        y: pct((Math.min(...ys) + Math.max(...ys)) / 2, Number(item.dy)),
        href: area.href,
      };
    }).filter(Boolean);
  } catch (e) {
    return [];
  }
}

/**
 * The image map of a Dynamic Media interactive image, as the stryker.com viewer reads it
 * (`<asset>?req=set,json`: the image size and one area per hotspot: alt, coords, href), or
 * null when it can't be read. A synchronous request: the import runs in the browser and
 * Dynamic Media allows any origin.
 */
function imageMap(path) {
  try {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', `https://media-assets.stryker.com/is/image/${path}?req=set,json`, false);
    xhr.send();
    if (xhr.status !== 200) return null;
    // a JSONP answer: /*jsonp*/s7jsonResponse({…},"");
    const body = xhr.responseText;
    const json = body.slice(body.indexOf('(') + 1, body.lastIndexOf(')')).replace(/,\s*"[^"]*"\s*$/, '');
    const { item } = JSON.parse(json).set;
    const areas = item.map && item.map.area;
    const list = areas && (Array.isArray(areas) ? areas : [areas]);
    if (!list || !list.length || !Number(item.dx) || !Number(item.dy)) return null;
    return { width: Number(item.dx), height: Number(item.dy), areas: list };
  } catch (e) {
    return null;
  }
}

/**
 * A hotspot's label: its letter (stryker.com names the areas "A", "B" … or "Hotspot D"); a
 * number ("Hotspot 1", ASC post-operative) as the letter of the lettered product list under
 * the graphic (1 → A), decided 2026-11-27.
 */
function hotspotLabel(alt) {
  const text = (alt || '').trim();
  const letter = text.match(/\b([A-Z])$/);
  if (letter) return letter[1];
  const number = text.match(/(\d+)$/);
  return number ? String.fromCharCode(64 + Number(number[1])) : text;
}

/**
 * The names of the lettered products after the graphic ("A. Mako", "B. 1688 AIM* 4K
 * Platform" … paragraphs), by letter: each hotspot link's text (where it goes).
 */
function productNames(component, main) {
  const names = {};
  // the paragraphs after the graphic only (document order: the graphic, then its list)
  const nodes = [...main.querySelectorAll('p, .interactivemedia')];
  nodes.slice(nodes.indexOf(component) + 1).filter((el) => el.matches('p')).forEach((p) => {
    const m = p.textContent.replace(/\s+/g, ' ').trim().match(/^([A-Z])\.\s+(.+)$/);
    if (m && !names[m[1]]) [, , names[m[1]]] = m;
  });
  return names;
}

/** One hotspot row: label | position (the centre of its area, in % of the image) | link. */
function hotspotRow(area, map, names, doc) {
  const coords = String(area.coords || '').split(',').map(Number);
  const xs = coords.filter((_, i) => i % 2 === 0);
  const ys = coords.filter((_, i) => i % 2 === 1);
  if (!area.href || !xs.length || xs.some(Number.isNaN) || ys.some(Number.isNaN)) return null;
  // the centre of the area in % of the image, 2 decimals
  const percent = (v, size) => `${Math.round(((Math.min(...v) + Math.max(...v)) / 2 / size) * 10000) / 100}%`;
  const label = hotspotLabel(area.alt);
  const a = doc.createElement('a');
  // the AEM page path as the published stryker.com path; the cleanup transformer and
  // edsLinkPaths then rewrite it to the EDS page, as the product list's links
  a.href = area.href.replace(/^\/content\/stryker(?=\/)/, '');
  a.textContent = names[label] || label;
  return [label, `${percent(xs, map.width)}, ${percent(ys, map.height)}`, a];
}

// the Image Hotspots Corp block of an interactive image's box, put in place after the column rows
// are built (hotspotBlocks): the box stays until then, so the row spacing pass (markRowEnds,
// which marks stryker.com components) gives the block the source row spacing after the graphic
const hotspotBlocksOf = new WeakMap();

function interactiveImages(main, doc) {
  main.querySelectorAll('.interactivemedia').forEach((component) => {
    const asset = component.querySelector('[data-asset-path]');
    const path = asset && asset.getAttribute('data-asset-path');
    if (!path) {
      component.remove();
      return;
    }
    const spots = STD_DRAFT_IMPORT ? hotspotsOf(path) : [];
    if (spots.length) {
      const image = doc.createElement('a');
      image.href = `https://media-assets.stryker.com/is/image/${encodeURI(path)}?$max_width_1440$`;
      image.textContent = image.href;
      const rows = [[image], ...spots.map((s) => {
        const a = doc.createElement('a');
        a.href = s.href;
        a.textContent = s.label ? `${s.label}` : s.href;
        return [s.label, `${s.x}, ${s.y}`, a];
      })];
      const block = WebImporter.Blocks.createBlock(doc, { name: 'Interactive Image', cells: rows });
      // in a column row it is a part of a side-by-side section, as a Table
      block.setAttribute('data-std-table', '');
      component.replaceWith(keepBlock(block, component));
      return;
    }
    const img = doc.createElement('img');
    // the Dynamic Media size preset the other stryker.com images use (without it Dynamic Media
    // serves its small default rendition: ASC operating room's hotspot graphic 400px wide; the
    // review build: as before the merge, without it)
    img.setAttribute('src', `https://media-assets.stryker.com/is/image/${path}${STD_DRAFT_IMPORT ? '' : '?$max_width_1440$'}`);
    img.setAttribute('alt', '');
    const box = doc.createElement('div');
    box.className = 'c-standalone-image';
    box.append(img);
    const map = imageMap(path);
    // the product names are read now, while the lettered list is still the source's
    const names = map ? productNames(component, main) : {};
    const rows = map
      ? map.areas.map((area) => hotspotRow(area, map, names, doc)).filter(Boolean)
      : [];
    if (rows.length) {
      hotspotBlocksOf.set(box, WebImporter.Blocks.createBlock(doc, {
        name: 'Image Hotspots Corp', cells: [[img.cloneNode()], ...rows],
      }));
    }
    component.replaceWith(box);
  });
}

/** The interactive images' boxes replaced by their Image Hotspots Corp block (row end kept). */
function hotspotBlocks(main) {
  main.querySelectorAll('.c-standalone-image').forEach((box) => {
    const block = hotspotBlocksOf.get(box);
    if (block) box.replaceWith(keepBlock(block, box));
  });
}

/**
 * Number counters (.numbercounter, CLOUT: an animated figure and its label): one centred
 * paragraph, as stryker.com shows it once counted (type 3 = percent, 2 = currency): the
 * figure in its vw size, bold and in its colour (`[[headline-6-5][[color-purple]0.2%]]`), then
 * the label in its own vw size (`[[headline-1-5]…]`, bold label, plain "(n=499)").
 */
// in review (staging build only, STD_DRAFT_IMPORT): number counters → `Statistics`
// (docs/standardisation/statistics.md). A row of only counters is one block with a cell per
// counter; a counter alone is a block of one. Counters next to images or video in a row stay
// text (to decide with the business).
const STAT_COLOURS = {
  '255,181,0': 'gold',
  '175,109,4': 'gold',
  '28,86,135': 'navy',
  '133,69,138': 'purple',
  '76,125,122': 'teal',
  '255,255,255': 'white',
};
const TEXT_COLOURS = {
  '255,181,0': 'gold',
  '28,86,135': 'blue',
  '133,69,138': 'purple',
  '76,125,122': 'teal',
  '255,255,255': 'white',
};
const rgbOf = (el) => ((el && el.getAttribute('style')) || '').replace(/\s/g, '')
  .match(/color:rgba?\((\d+,\d+,\d+)/i)?.[1];

function statFigure(widget) {
  const end = widget.getAttribute('data-numbercounter-end-number') || '';
  const type = widget.getAttribute('data-numbercounter-number-type');
  const currency = widget.getAttribute('data-numbercounter-currency-type') || '';
  if (type === '3') return `${end}%`;
  if (type === '2') return `${currency}${end}`;
  return end;
}

// the Statistics colour keywords of a counter's figure colour
const COUNTER_COLOURS = [
  [/^(?:#85458a|rgb\(\s*133\s*,\s*69\s*,\s*138\s*\))$/i, 'purple'],
  [/^(?:#ffb500|rgb\(\s*255\s*,\s*181\s*,\s*0\s*\))$/i, 'gold'],
  [/^(?:#4c7d7a|rgb\(\s*76\s*,\s*125\s*,\s*122\s*\))$/i, 'teal'],
  [/^(?:#1c5687|rgb\(\s*28\s*,\s*86\s*,\s*135\s*\))$/i, 'navy'],
];

/** The figure of a number counter as stryker.com shows it once counted ('' without one). */
function counterFigure(widget) {
  const end = widget.getAttribute('data-numbercounter-end-number') || '';
  const type = widget.getAttribute('data-numbercounter-number-type');
  const currency = widget.getAttribute('data-numbercounter-currency-type') || '';
  if (!end) return '';
  if (type === '3') return `${end}%`;
  if (type === '2') return `${currency}${end}`;
  return end;
}

/** a label line as text with its stryker.com size, font and colour as one bracket tag */
function statLine(line, doc) {
  const p = doc.createElement('p');
  const classes = [line, ...line.querySelectorAll('span[class]')].flatMap((s) => [...s.classList]);
  const tags = [];
  const vw = classes.map((c) => c.match(/^fontsize-(\d+(?:-\d+)?)-?vw$/)).find(Boolean);
  const em = classes.map((c) => c.match(/^fontsize-(\d+(?:-\d+)?)em$/)).find(Boolean);
  if (vw) tags.push(`size-${vw[1]}-vw`);
  else if (em) tags.push(`text-${em[1]}`);
  if (classes.includes('urw-egyptienne')) tags.push('serif');
  const bold = classes.includes('futura-bold');
  const coloured = [line, ...line.querySelectorAll('[style*="color"]')].find((el) => rgbOf(el));
  const colour = TEXT_COLOURS[rgbOf(coloured)];
  if (colour) tags.push(`color-${colour}`);
  const copy = line.cloneNode(true);
  copy.querySelectorAll('sup span').forEach((s) => s.replaceWith(...s.childNodes));
  const sups = [...copy.querySelectorAll('sup')];
  sups.forEach((s) => s.remove());
  const text = copy.textContent.replace(/\s+/g, ' ').trim();
  if (!text) return null;
  // Futura bold is Bold (corp <strong>); the marker goes inside it
  const run = doc.createTextNode(tags.length ? `[[${tags.join(',')}]${text}]` : text);
  // in review (product pages): a footnote number stays in its label's run, as on stryker.com
  // (its size and font follow the label's: Futura bold, 0.75 of the label)
  const inRun = stdProductPage(doc) && sups.length;
  const nodes = inRun && tags.length
    ? [doc.createTextNode(`[[${tags.join(',')}]${text}`), ...sups, doc.createTextNode(']')]
    : [run];
  const after = inRun ? [] : sups;
  if (inRun && !tags.length) nodes.push(...sups);
  if (bold) {
    const strong = doc.createElement('strong');
    strong.append(...nodes);
    p.append(strong, ...after);
  } else p.append(...nodes, ...after);
  return p;
}

function statCell(component, doc) {
  const widget = component.querySelector('[data-widget="numbercounter"]');
  const number = widget.querySelector('.numbercounter-number');
  const value = doc.createElement('p');
  value.textContent = statFigure(widget);
  const label = [...widget.children]
    .find((el) => !el.querySelector('.numbercounter-number') && el.textContent.trim());
  const lines = label ? [...label.children].filter((c) => c.textContent.trim()) : [];
  const desc = (lines.length ? lines : [label].filter(Boolean))
    .map((l) => statLine(l, doc)).filter(Boolean);
  const vw = (number.className.match(/fontsize-(\d+(?:-\d+)?)-?vw/) || [])[1];
  return {
    value,
    desc,
    colour: STAT_COLOURS[rgbOf(number)] || 'gold',
    size: vw ? Number(vw.replace('-', '.')) : 0,
    centred: !!widget.querySelector('.text-center'),
  };
}

/**
 * A row of columns that each hold one number counter and its own text (review build).
 * @param {Element} row The .colctrl row
 * @param {Element[][]} columns Each column's components
 * @param {Document} doc The document
 */
/**
 * A source line of a Statistics row as it reads: Futura bold as Bold, its size (nested size
 * spans around the whole text multiply, the nearest step) and an Egyptienne text as Text style
 * (Connected OR "Pre-Operative:" at 1.75x, its description at 1.5x).
 */
function statRowLine(source, doc, base = 1) {
  const squash = (value) => value.replace(/[\s\u00a0]+/g, '');
  const whole = squash(source.textContent);
  const factor = [...source.querySelectorAll('[class*="fontsize-"]')]
    .filter((span) => squash(span.textContent) === whole)
    .map((span) => span.className.match(/\bfontsize-(\d+)(?:-(\d+))?em\b/) || [])
    .filter((m) => m[1])
    .reduce((f, m) => f * (m[1] === '8' && !m[2] ? 0.8 : Number(`${m[1]}.${m[2] || 0}`)), 1);
  const STEPS = [[0.8, 'text-0-8'], [1, ''], [1.25, 'text-1-25'], [1.5, 'text-1-5'], [1.75, 'text-1-75'], [2, 'text-2'], [2.5, 'text-2-5']];
  const off = ([step]) => Math.abs(Math.log(step / (factor / base)));
  const size = STEPS.reduce((x, y) => (off(y) < off(x) ? y : x))[1];
  const serif = [...source.querySelectorAll('.urw-egyptienne')]
    .some((span) => squash(span.textContent) === whole);
  const line = doc.createElement('p');
  line.append(...source.cloneNode(true).childNodes);
  line.querySelectorAll('span.futura-bold, b').forEach((span) => {
    const strong = doc.createElement('strong');
    strong.append(...span.childNodes);
    span.replaceWith(strong);
  });
  line.querySelectorAll('span').forEach((span) => span.replaceWith(...span.childNodes));
  line.querySelectorAll('*').forEach((el) => [...el.attributes].forEach((at) => {
    if (!(el.tagName === 'A' && at.name === 'href')) el.removeAttribute(at.name);
  }));
  const tag = [size, serif ? 'serif' : ''].filter(Boolean).join(',');
  if (tag && line.firstChild) {
    line.prepend(doc.createTextNode(`[[${tag}]`));
    line.append(doc.createTextNode(']'));
  }
  return line;
}

function statisticsRow(row, columns, doc) {
  const paragraphs = (parts) => parts.flatMap((pt) => {
    const ps = [...pt.querySelectorAll('p')].filter((p) => p.textContent.trim());
    return ps.length ? ps : [pt].filter((x) => x.textContent.trim());
  });
  const stats = columns.map((ps) => {
    const at = ps.findIndex((pt) => pt.matches('.numbercounter'));
    const stat = statCell(ps[at], doc);
    const after = paragraphs(ps.slice(at + 1));
    // a short line right after the number is its unit ("minutes"); the rest is the text
    const unit = after.length && after[0].textContent.trim().split(/\s+/).length <= 3 ? [after.shift()] : [];
    // (the lines above and below the number are 1.5x in the block: their size is relative)
    const line = (base) => (p) => statRowLine(p, doc, base);
    return {
      ...stat,
      before: paragraphs(ps.slice(0, at)).map(line(1.5)),
      unit: unit.map(line(1.5)),
      rest: after.map(line(1)),
    };
  });
  const colours = [...new Set(stats.map((st) => st.colour))];
  const options = [];
  if (stats.length !== 3) options.push(`cols-${Math.min(stats.length, 6)}`);
  if (colours.length === 1 && colours[0] !== 'gold') options.push(`stat-${colours[0]}`);
  const sizes = stats.map((st) => st.size).filter(Boolean);
  const size = sizes.length ? sizes.sort((x, y) => x - y)[Math.floor(sizes.length / 2)] : 5;
  if (size <= 4) options.push('stat-s');
  else if (size >= 6.5) options.push('stat-l');
  if (stats.some((st) => st.centred)) options.push('text-center');
  const cells = stats.map((st) => {
    const number = doc.createElement('div');
    number.append(...st.before, st.value, ...st.unit);
    const desc = doc.createElement('div');
    desc.append(...(st.rest.length ? st.rest : st.desc));
    const keyword = colours.length > 1 ? [st.colour === 'white' ? 'gold' : st.colour] : [];
    return [...keyword, number, desc];
  });
  const name = options.length ? `Statistics (${options.join(', ')})` : 'Statistics';
  const from = row.closest('[class^="cols"]') || row;
  from.replaceWith(keepBlock(WebImporter.Blocks.createBlock(doc, { name, cells }), from));
}

/**
 * Review build, product pages: a row of numbers typed as large text (docs/standardisation/
 * statistics.md: "built with a number counter, or typed as large text"), each column a rich
 * text of a bold number and its text below (Pangea "20 / anatomic plates": a 70px Futura bold
 * number over a 42px Egyptienne text, white on gold) → `Statistics`: the number size the
 * nearest step of the page width it shows at (5% medium), its colour, the text with its own
 * size and font (Text style).
 */
function typedStatistics(main, doc) {
  // a figure may open with a comparison or a sign (LUCAS 3 ">99%", "+60%")
  const NUMBER = /^[<>+~]?[$€£]?\d[\d.,]*\s*[%+KMBx]*$/;
  // a figure typed as a heading counts that heading's size (stryker.com h2 24.5px, h3 21px)
  const LEVEL = { H2: 1.75, H3: 1.5, H4: 1.25 };
  const squash = (value) => value.replace(/[\s\u00a0]+/g, '');
  const factorOf = (el) => [...el.querySelectorAll('[class*="fontsize-"]')]
    .filter((span) => squash(span.textContent) === squash(el.textContent))
    .map((span) => span.className.match(/\bfontsize-(\d+)(?:-(\d+))?em\b/) || [])
    .filter((m) => m[1])
    .reduce((f, m) => f * Number(`${m[1]}.${m[2] || 0}`), 1);
  const colourOf = (el) => {
    const view = doc.defaultView;
    let rgb = '';
    for (let n = el; n && !rgb; n = n.parentElement) rgb = rgbOf(n) || '';
    if (!rgb && view) rgb = view.getComputedStyle(el).color.replace(/[^\d,]/g, '');
    return STAT_COLOURS[rgb] || 'gold';
  };
  main.querySelectorAll('.colctrl').forEach((row) => {
    if (!row.isConnected || row.closest('[data-keep]')) return;
    const columns = [...row.querySelectorAll(':scope > .row > [class*="col-"]')]
      .filter((col) => col.textContent.trim() || col.querySelector('img'));
    if (columns.length < 2) return;
    const stats = columns.map((col) => {
      const texts = [...col.querySelectorAll('.c-rich-text-editor')].filter((c) => c.textContent.trim());
      if (texts.length !== 1 || col.querySelector('img, video, iframe, .numbercounter')) return null;
      // its paragraphs; a column that opens with its figure typed as a heading (LUCAS 3
      // "50,000+": an h2 in a 2em span, 49px) counts that heading as the figure
      const lines = [...texts[0].querySelectorAll('p, h2, h3, h4')]
        .filter((p) => p.textContent.trim() && !p.parentElement.closest('p, h2, h3, h4'));
      const headed = lines[0] && lines[0].tagName !== 'P'
        && NUMBER.test(lines[0].textContent.replace(/\[\[[^\][]*\]|\]/g, '').trim());
      const ps = headed ? lines : lines.filter((p) => p.tagName === 'P');
      const [first, ...rest] = ps;
      // (an earlier step tagged a white number `[[color-white]…]`: its colour)
      const raw = first ? first.textContent : '';
      const tagged = (raw.match(/\[\[color-([a-z-]+)\]/) || [])[1];
      const figure = raw.replace(/\[\[[^\][]*\]|\]/g, '').trim();
      if (!figure || !NUMBER.test(figure) || !rest.length || !first.querySelector('.futura-bold, b, strong')) return null;
      const factor = factorOf(first) * (LEVEL[first.tagName] || 1);
      if (factor < 2.5 || rest.some((p) => p.tagName !== 'P')) return null;
      const value = doc.createElement('p');
      value.textContent = figure;
      return {
        value,
        rest: rest.map((p) => statRowLine(p, doc, 1)),
        colour: (tagged && Object.values(STAT_COLOURS).includes(tagged) ? tagged : '')
          || colourOf([...first.querySelectorAll('*')].pop() || first),
        // the number's share of the 1440px page width (14px base text)
        size: (factor * 14 * 100) / 1440,
      };
    });
    if (stats.some((st) => !st)) return;
    const colours = [...new Set(stats.map((st) => st.colour))];
    const options = [];
    if (stats.length !== 3) options.push(`cols-${Math.min(stats.length, 6)}`);
    if (colours.length === 1 && colours[0] !== 'gold') options.push(`stat-${colours[0]}`);
    const size = stats.map((st) => st.size).sort((x, y) => x - y)[Math.floor(stats.length / 2)];
    if (size <= 4) options.push('stat-s');
    else if (size >= 6.5) options.push('stat-l');
    const cells = stats.map((st) => {
      const number = doc.createElement('div');
      number.append(st.value);
      const desc = doc.createElement('div');
      desc.append(...st.rest);
      const keyword = colours.length > 1 ? [st.colour] : [];
      return [...keyword, number, desc];
    });
    const name = options.length ? `Statistics (${options.join(', ')})` : 'Statistics';
    const from = row.closest('[class^="cols"]') || row;
    from.replaceWith(keepBlock(WebImporter.Blocks.createBlock(doc, { name, cells }), from));
  });
}

function statisticsBlocks(main, doc) {
  const done = new Set();
  main.querySelectorAll('.numbercounter').forEach((component) => {
    if (done.has(component) || !component.querySelector('[data-widget="numbercounter"]')) return;
    const row = component.closest('.colctrl');
    const parts = row ? [...row.querySelectorAll(':scope > .row > [class*="col-"] > .row > *')] : [component];
    const counters = parts.filter((p) => p.matches('.numbercounter'));
    const others = parts.filter((p) => !p.matches('.numbercounter') && p.textContent.trim());
    // review build (standardised pages): a row whose every column holds one counter with its
    // own text (a label above, the unit and a description below: Connected OR's minutes saved)
    // is a Statistics row: label and unit are lines of the number, the rest its text
    if (row && others.length && stdReviewPage(doc)) {
      const columns = [...row.querySelectorAll(':scope > .row > [class*="col-"]')]
        .map((col) => [...col.querySelectorAll(':scope > .row > *')])
        .filter((ps) => ps.some((pt) => pt.textContent.trim()));
      if (columns.length >= 2 && columns.every((ps) => ps.filter((pt) => pt.matches('.numbercounter')).length === 1)) {
        counters.forEach((c) => done.add(c));
        statisticsRow(row, columns, doc);
        return;
      }
    }
    if (row && (others.length || counters.length < 2)) return; // mixed: stays text
    counters.forEach((c) => done.add(c));
    const stats = counters.map((c) => statCell(c, doc));
    const colours = [...new Set(stats.map((s) => s.colour))];
    const options = [];
    if (counters.length !== 3) options.push(`cols-${Math.min(counters.length, 6)}`);
    if (colours.length === 1 && colours[0] !== 'gold') options.push(`stat-${colours[0]}`);
    const sizes = stats.map((s) => s.size).filter(Boolean);
    const size = sizes.length ? sizes.sort((a, b) => a - b)[Math.floor(sizes.length / 2)] : 5;
    if (size <= 4) options.push('stat-s');
    else if (size >= 6.5) options.push('stat-l');
    if (stats.some((s) => s.centred)) options.push('text-center');
    const cells = stats.map((s) => {
      const desc = doc.createElement('div');
      desc.append(...s.desc);
      const keyword = colours.length > 1 ? [s.colour === 'white' ? 'gold' : s.colour] : [];
      return [...keyword, s.value, desc];
    });
    const name = options.length ? `Statistics (${options.join(', ')})` : 'Statistics';
    const from = row ? row.closest('[class^="cols"]') || row : component;
    from.replaceWith(keepBlock(WebImporter.Blocks.createBlock(doc, { name, cells }), from));
  });
}

// in review (staging build only, STD_DRAFT_IMPORT; docs/standardisation/widget.md): a
// stryker.com micro-app (.c-remoteComponent, its app address in input.hdnSelComp
// "Name|address") → `Widget (<variant>)` with the app's link; the Cvent events calendar
// (.c-cventComponent) → `Widget (cvent)` with the calendar link. The variant names what the app
// is (the package's list); a stage app address goes to the live host.
const WIDGET_VARIANTS = [
  [/medical-information-request/, 'medical-information-request'],
  [/mapbox|coverage|map\b/, 'map'],
  [/calculator|surfaces-rental/, 'calculator'],
];

function widgetBlock(doc, variant, href) {
  const a = doc.createElement('a');
  a.setAttribute('href', href);
  a.textContent = href;
  return keepBlock(WebImporter.Blocks.createBlock(doc, { name: `Widget (${variant})`, cells: [[a]] }));
}

function microApps(main, doc) {
  main.querySelectorAll('.c-remoteComponent').forEach((component) => {
    const value = (component.querySelector('.hdnSelComp') || {}).value
      || (component.querySelector('.hdnSelComp') && component.querySelector('.hdnSelComp').getAttribute('value')) || '';
    const raw = value.split('|')[1];
    if (!raw) return;
    let url;
    try {
      url = new URL(raw.trim());
    } catch (e) {
      return;
    }
    url.host = 'microapp.stryker.com';
    const hit = WIDGET_VARIANTS.find(([re]) => re.test(url.pathname.toLowerCase()));
    const from = component.closest('.remotecomponent') || component;
    from.replaceWith(widgetBlock(doc, hit ? hit[1] : 'product-explorer', url.href));
  });
  main.querySelectorAll('.c-cventComponent').forEach((component) => {
    const box = component.querySelector('[data-calendar-id]');
    if (!box) return;
    const href = `https://www.cvent.com/c/calendar/${box.getAttribute('data-calendar-id')}?widget=${box.getAttribute('data-widget-id') || ''}`;
    (component.closest('.cventcomponent') || component).replaceWith(widgetBlock(doc, 'cvent', href));
  });
}

// in review (staging build only, STD_DRAFT_IMPORT; docs/standardisation/chart.md): a
// stryker.com Google chart (.c-animated-bar-chart: Column / Bar; [data-widget="pie-chart"])
// → `Chart (column | bar | pie[, data-labels])`: the title, a row per bar or slice (label,
// value, its exact colour), the axis title and maximum. Value formats (percent, currency) only
// show in stryker.com's tooltips and are not carried over.
const hexOf = (rgba) => {
  const m = String(rgba).match(/(\d+)\D+(\d+)\D+(\d+)/);
  return m ? `#${m.slice(1, 4).map((c) => Number(c).toString(16).padStart(2, '0')).join('')}` : '';
};

function chartBlock(component, doc) {
  const value = (cls) => {
    const input = component.querySelector(`input.${cls}`);
    return input ? (input.value || input.getAttribute('value') || '').trim() : '';
  };
  const pie = component.matches('[data-widget="pie-chart"]');
  const rows = [];
  // the title, then its subtitle (Clottriever's "(P<0.0001)" under "Flow by duplex
  // ultrasound"), each a paragraph of the title cell
  const cell = doc.createElement('div');
  [value('chartTitle'), value('chartSubTitle')].forEach((title) => {
    if (!title.replace(/<[^>]*>|&nbsp;/g, '').trim()) return;
    if (/<[a-z]/i.test(title)) {
      const parsed = new DOMParser().parseFromString(title, 'text/html');
      // the title's sizes and fonts → bracket tags (Text style markers, corp-text-markers.js);
      // Futura bold → bold
      [...parsed.body.querySelectorAll('span')].reverse().forEach((span) => {
        const size = (span.className.match(/\bfontsize-(\d+(?:-\d+)?)em\b/) || [])[1];
        const tags = [size ? `text-${size}` : '', /\burw-egyptienne\b/.test(span.className) ? 'serif' : '']
          .filter(Boolean);
        const inner = [...span.childNodes];
        if (/\bfutura-bold\b/.test(span.className)) {
          const strong = doc.createElement('strong');
          strong.append(...inner);
          span.replaceWith(strong);
          return;
        }
        if (tags.length) span.replaceWith(doc.createTextNode(`[[${tags.join(',')}]`), ...inner, doc.createTextNode(']'));
        else span.replaceWith(...inner);
      });
      // (a title without paragraphs, its runs and a trailing line break: one paragraph)
      if (parsed.body.querySelector('p')) {
        cell.append(...parsed.body.childNodes);
      } else {
        const p = doc.createElement('p');
        p.append(...parsed.body.childNodes);
        while (p.lastChild && (p.lastChild.nodeName === 'BR' || (p.lastChild.nodeType === 3 && !p.lastChild.textContent.trim()))) p.lastChild.remove();
        cell.append(p);
      }
    } else {
      const p = doc.createElement('p');
      p.textContent = title;
      cell.append(p);
    }
  });
  if (cell.childNodes.length) rows.push([cell]);
  [...component.querySelectorAll('select option')].forEach((option) => {
    const raw = option.textContent.trim();
    // bars: "rgba(…)|label|true"; slices: "label + value +rgba(…)"
    const parts = pie ? raw.split(/\s*\+\s*/) : raw.split('|');
    const label = pie ? parts[0] : parts[1];
    const colour = hexOf(pie ? parts[2] : parts[0]);
    if (label === undefined) return;
    rows.push([label.trim(), option.getAttribute('value') || '', colour]);
  });
  if (!pie && value('yAxisTitle')) rows.push(['Axis title', value('yAxisTitle')]);
  if (!pie && value('maxValue')) rows.push(['Axis maximum', value('maxValue')]);
  let type = value('chartType').toLowerCase() === 'bar' ? 'bar' : 'column';
  if (pie) type = 'pie';
  const options = [type];
  if (!pie && value('dataLabelDisplay') === 'true') options.push('data-labels');
  return WebImporter.Blocks.createBlock(doc, { name: `Chart (${options.join(', ')})`, cells: rows });
}

function charts(main, doc) {
  main.querySelectorAll('.c-animated-bar-chart, [data-widget="pie-chart"]').forEach((component) => {
    if (!component.querySelector('select option')) return;
    const from = component.closest('.animatedbarchart, .pieChart') || component;
    const block = chartBlock(component, doc);
    // in a column row it is a part of a side-by-side section, as a Table (long-page-detail-corp-
    // sections.js): no block inside Columns
    block.setAttribute('data-std-table', '');
    from.replaceWith(keepBlock(block, from));
  });
}

// in review (staging build only, STD_DRAFT_IMPORT; docs/standardisation/media-gallery.md): a
// stryker.com Dynamic Media gallery (.mixedmediagallery: a mixed media set, an image set or a
// spin set) → `Media Gallery` (`spin-set` for a spin set): one row per image of the set, as
// Dynamic Media lists them (the set is read while importing); when the set can't be read, one
// row with the set's link (the block reads the set when the page shows).
function dmSetImages(path) {
  try {
    // synchronous on purpose: the import transformers are synchronous
    const xhr = new XMLHttpRequest();
    xhr.open('GET', `https://media-assets.stryker.com/is/image/${path}?req=set,json`, false);
    xhr.send();
    if (xhr.status !== 200) return [];
    const text = xhr.responseText;
    const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    return [].concat((json.set && json.set.item) || [])
      .map((item) => item.i && item.i.n).filter(Boolean);
  } catch (e) {
    return [];
  }
}

function mediaGalleries(main, doc) {
  main.querySelectorAll('.mixedmediagallery').forEach((component) => {
    const asset = component.querySelector('[data-asset-path]');
    const path = asset && asset.getAttribute('data-asset-path');
    if (!path) {
      component.remove();
      return;
    }
    const type = (asset.getAttribute('data-asset-type') || '').toLowerCase();
    const link = (name) => {
      const a = doc.createElement('a');
      a.href = `https://media-assets.stryker.com/is/image/${name.replace(/ /g, '%20')}`;
      a.textContent = a.href;
      return a;
    };
    const images = dmSetImages(path);
    const rows = (images.length ? images : [path]).map((name) => [link(name)]);
    const block = WebImporter.Blocks.createBlock(doc, {
      name: type === 'spinset' ? 'Media Gallery (spin-set)' : 'Media Gallery',
      cells: rows,
    });
    // in a column row it is a part of a side-by-side section, as a Table
    block.setAttribute('data-std-table', '');
    component.replaceWith(keepBlock(block, component));
  });
}

// in review (staging build only, STD_DRAFT_IMPORT; docs/standardisation/news-list.md): a
// stryker.com newsroom list (.c-newsandannouncements) → `News List` (`show-dates` when its
// articles show a date): the folder of the page's articles (the page's own folder), the first
// tab's label and one row per other tab (label | keyword: the tag's title, as the articles'
// keywords carry it). The articles come from the query index, so none are written.
function newsLists(main, doc) {
  main.querySelectorAll('.c-newsandannouncements').forEach((component) => {
    const canonical = doc.querySelector('link[rel="canonical"]');
    let folder = '';
    try {
      folder = new URL(canonical ? canonical.href : doc.location.href).pathname
        .replace(/\/index\.html$/, '').replace(/\.html$/, '');
    } catch (e) {
      folder = '';
    }
    if (!folder) return;
    const labels = [...component.querySelectorAll('.tab-link')].map((t) => t.textContent.trim());
    const rows = [['Folder', folder]];
    if (labels[0]) rows.push(['All', labels[0]]);
    labels.slice(1).forEach((label) => rows.push(['Tab', label, label]));
    const dates = !!component.querySelector('.news h5');
    const block = WebImporter.Blocks.createBlock(doc, {
      name: dates ? 'News List (show-dates)' : 'News List',
      cells: rows,
    });
    block.setAttribute('data-std-table', '');
    const from = component.closest('.newsandannouncements') || component;
    from.replaceWith(keepBlock(block, from));
  });
}

/**
 * A row of number counters only (CLOUT "Established safety outcomes" 0.2% / 0% / 5.0%, the
 * 94% under it): the `Statistics (count-up, cols-N)` block, which counts the figures up from 0
 * as stryker.com does. Each row: the colour keyword, the figure, the label (bold) with its
 * plain text ("(n=499)") on the next line. Template CSS gives it the source sizes.
 */
function counterRows(main, doc, h) {
  main.querySelectorAll('.colctrl').forEach((colctrl) => {
    const row = colctrl.querySelector(':scope > .row');
    const cols = row ? [...row.children].filter((el) => /\bcol-(xs|sm|md)-\d+/.test(el.className)) : [];
    const filled = cols.filter((col) => h.text(col) || col.querySelector('img, iframe, [data-widget]'));
    const counters = filled.map((col) => col.querySelectorAll('.numbercounter'));
    if (!filled.length || counters.some((list) => list.length !== 1)) return;
    if (filled.some((col, i) => h.text(col) !== h.text(counters[i][0]))) return;
    const rows = filled.map((col) => {
      const widget = col.querySelector('[data-widget="numbercounter"]');
      const number = widget && widget.querySelector('.numbercounter-number');
      const colour = number && /(?:^|;)\s*color\s*:\s*([^;]+)/i.exec(number.getAttribute('style') || '');
      const keyword = colour ? (COUNTER_COLOURS.find(([re]) => re.test(colour[1].trim())) || [])[1] : '';
      const label = widget && [...widget.children].find((el) => !el.querySelector('.numbercounter-number') && h.text(el));
      const desc = doc.createElement('p');
      if (label) {
        const source = label.querySelector('[class*="fontsize-"]') || label.querySelector('[style*="text-align"]') || label;
        [...source.cloneNode(true).childNodes].forEach((n) => {
          if (n.nodeType === 1 && n.matches('.futura-bold')) {
            const strong = doc.createElement('strong');
            strong.textContent = h.text(n);
            desc.append(strong);
          } else if (n.nodeType === 1 && n.matches('br')) desc.append(doc.createElement('br'));
          else if (n.textContent.trim()) desc.append(doc.createTextNode(n.textContent.trim()));
        });
      }
      return [keyword || 'purple', widget ? counterFigure(widget) : '', desc];
    });
    const block = WebImporter.Blocks.createBlock(doc, {
      name: `Statistics (count-up, cols-${rows.length})`,
      cells: rows,
    });
    // centred as a whole (a band around it keeps `center`, fullBleedPanels)
    block.setAttribute('data-centred', 'true');
    const wrapper = colctrl.parentElement && /\bcols/.test(colctrl.parentElement.className) ? colctrl.parentElement : colctrl;
    wrapper.replaceWith(keepBlock(block, wrapper));
  });
}

function numberCounters(main, doc, h) {
  if (STD_DRAFT_IMPORT) newsLists(main, doc);
  if (STD_DRAFT_IMPORT) mediaGalleries(main, doc);
  if (STD_DRAFT_IMPORT) microApps(main, doc);
  if (STD_DRAFT_IMPORT) statisticsBlocks(main, doc);
  if (stdProductPage(doc)) typedStatistics(main, doc);
  if (STD_DRAFT_IMPORT) charts(main, doc);
  // other builds: a row of counters only is a Statistics block (the review build:
  // statisticsBlocks)
  if (!STD_DRAFT_IMPORT) counterRows(main, doc, h);
  main.querySelectorAll('.numbercounter').forEach((component) => {
    const widget = component.querySelector('[data-widget="numbercounter"]');
    if (!widget) return;
    const end = widget.getAttribute('data-numbercounter-end-number') || '';
    const type = widget.getAttribute('data-numbercounter-number-type');
    const currency = widget.getAttribute('data-numbercounter-currency-type') || '';
    let figure = end;
    if (type === '3') figure = `${end}%`;
    else if (type === '2') figure = `${currency}${end}`;
    const VW = /\bfontsize-(\d+(?:-\d+)?)-?vw\b/;
    const p = doc.createElement('p');
    p.setAttribute('style', 'text-align: center;');
    const number = widget.querySelector('.numbercounter-number');
    if (end) {
      const bold = doc.createElement('span');
      bold.className = 'futura-bold';
      const coloured = doc.createElement('span');
      const colour = number && /(?:^|;)\s*color\s*:\s*([^;]+)/i.exec(number.getAttribute('style') || '');
      if (colour) coloured.setAttribute('style', `color: ${colour[1].trim()};`);
      coloured.textContent = figure;
      bold.append(coloured);
      const size = number && (VW.exec(number.className) || [])[1];
      p.append(...(size ? [doc.createTextNode(`[[headline-${size}]`), bold, doc.createTextNode(']')] : [bold]));
    }
    const label = [...widget.children].find((el) => !el.querySelector('.numbercounter-number') && h.text(el));
    if (label) {
      if (p.childNodes.length) p.append(doc.createElement('br'));
      // (the first sized run with text: Blu62's label starts with an empty size span before
      // its "decrease in repairs")
      const sized = [...label.querySelectorAll('[class*="fontsize-"]')].find((el) => h.text(el));
      const size = sized && (VW.exec(sized.className) || [])[1];
      const source = sized && size ? sized : (label.querySelector('[style*="text-align"]') || label);
      const nodes = [...source.cloneNode(true).childNodes];
      // the plain text of the label ("(n=499)") is in the body font (a headline tag is Futura);
      // review build: a label in Egyptienne stays serif (ProCuity "years in the making")
      const serif = STD_DRAFT_IMPORT && !!source.closest('.urw-egyptienne');
      nodes.forEach((n, i) => {
        if (n.nodeType !== 3 || !n.textContent.trim()) return;
        nodes[i] = doc.createTextNode(`[[${serif ? 'serif' : 'body-font'}]${n.textContent.trim()}]`);
      });
      p.append(...(size ? [doc.createTextNode(`[[headline-${size}]`), ...nodes, doc.createTextNode(']')] : nodes));
    }
    if (p.childNodes.length) component.replaceWith(h.richText(doc, [p]));
  });
}

/**
 * White text in a coloured box (a large headline, rich text or full-bleed panel with a
 * stryker.com background: the nse "Elite" on gold): the `[[color-white]…]` bracket tag
 * (span-tags.js), as gold text is `[[color-gold]…]`. The box itself keeps the source's
 * default (black) text.
 */
const WHITE = /^(?:#fff|#ffffff|white|rgb\(\s*255\s*,\s*255\s*,\s*255\s*\))$/i;
const BLACK = /^(?:#000|#000000|black|rgb\(\s*0\s*,\s*0\s*,\s*0\s*\))$/i;
const COLOURED_BOX = '.has-background:not(.bg-white), .c-full-bleed-panel[class*="bg-"]';

function reviewWhiteText(main, doc, h) {
  main.querySelectorAll('[style*="color"]').forEach((el) => {
    const m = (el.getAttribute('style') || '').match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
    if (!m || !WHITE.test(m[1].trim()) || !el.closest(COLOURED_BOX) || !h.text(el)) return;
    if (el.parentElement.closest('[style*="color"]') && WHITE.test((el.parentElement.closest('[style*="color"]').getAttribute('style') || '').replace(/.*color\s*:\s*([^;]+).*/i, '$1').trim())) return;
    // a white run whose text is all in another colour nested in it is that colour (A winning
    // spirit: the gold Futura bold quote inside a white span)
    const own = el.cloneNode(true);
    own.querySelectorAll('[style*="color"]').forEach((c) => {
      const colour = ((c.getAttribute('style') || '').match(/(?:^|;)\s*color\s*:\s*([^;]+)/i) || [])[1];
      if (colour && !WHITE.test(colour.trim()) && !BLACK.test(colour.trim())) c.remove();
    });
    if (!h.text(own)) return;
    el.prepend(doc.createTextNode('[[color-white]'));
    el.append(doc.createTextNode(']'));
    // a box in a column row without a Columns box variant drops it again (columnRows)
    el.setAttribute('data-white-tag', '');
  });
}

function whiteText(main, doc, h) {
  if (STD_DRAFT_IMPORT) {
    reviewWhiteText(main, doc, h);
    return;
  }
  main.querySelectorAll('[style*="color"]').forEach((el) => {
    const m = (el.getAttribute('style') || '').match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
    if (!m || !WHITE.test(m[1].trim()) || !el.closest(COLOURED_BOX) || !h.text(el)) return;
    // text a nested black overrides is not white (NeuroElite: a black span in the white one)
    const own = el.cloneNode(true);
    own.querySelectorAll('[style*="color"]').forEach((c) => {
      const colour = ((c.getAttribute('style') || '').match(/(?:^|;)\s*color\s*:\s*([^;]+)/i) || [])[1];
      if (colour && BLACK.test(colour.trim())) c.remove();
    });
    if (!h.text(own)) return;
    if (el.parentElement.closest('[style*="color"]') && WHITE.test((el.parentElement.closest('[style*="color"]').getAttribute('style') || '').replace(/.*color\s*:\s*([^;]+).*/i, '$1').trim())) return;
    el.prepend(doc.createTextNode('[[color-white]'));
    el.append(doc.createTextNode(']'));
    // a box in a column row without a Columns box variant drops it again (columnRows)
    el.setAttribute('data-white-tag', '');
    // the black words inside the white run (SKILL gold boxes: "…outstanding <black>educational
    // opportunities</black>"): `[[color-black]…]`, so the semantic step keeps them black
    el.querySelectorAll('[style*="color"]').forEach((c) => {
      const colour = ((c.getAttribute('style') || '').match(/(?:^|;)\s*color\s*:\s*([^;]+)/i) || [])[1];
      if (!colour || !BLACK.test(colour.trim()) || !h.text(c)) return;
      if (c.parentElement.closest('[style*="color"]') !== el) return;
      c.prepend(doc.createTextNode('[[color-black]'));
      c.append(doc.createTextNode(']'));
    });
  });
}

// the events calendar is left out of the page; in review (staging build only) it becomes an
// Event Calendar block (event-calendar-std-import.js)
function eventCalendars(main, doc) {
  if (STD_DRAFT_IMPORT) {
    eventCalendarBlocks(main, doc);
    return;
  }
  main.querySelectorAll('.c-event').forEach((component) => (component.closest('.event') || component).remove());
}

/**
 * Before the column rows are built: the components that become plain components (text,
 * image), so a column holding one keeps it.
 * @param {Element} main the page content
 * @param {Document} doc
 * @param {{ cellNodes: Function, richText: Function, text: Function, tagCopy: Function }} h
 *   helpers of
 *   long-page-detail-corp-sections.js
 */
export function convertBeforeRows(main, doc, h) {
  fastFacts(main, doc, h);
  whiteText(main, doc, h);
  interactiveImages(main, doc);
  numberCounters(main, doc, h);
  accordionsInColumns(main, doc, h);
  eventCalendars(main, doc);
  pageHeroes(main, doc, h);
  engagementCtas(main, doc, h);
  groupLists(main, doc, h);
}

/**
 * After the column rows are built: the components that hold column rows (tabs, panels,
 * accordions) and the ones that become blocks.
 * @param {Element} main the page content
 * @param {Document} doc
 * @param {{ cellNodes: Function, richText: Function, text: Function, tagCopy: Function }} h
 *   helpers of
 *   long-page-detail-corp-sections.js
 */
export function convertAfterRows(main, doc, h) {
  hotspotBlocks(main);
  navigationBars(main, doc, h);
  accordions(main, doc, h);
  textBoxes(main, doc, h);
  tabs(main, doc, h);
  fullBleedPanels(main, doc, h);
}
