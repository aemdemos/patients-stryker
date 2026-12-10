/* eslint-disable */
/* global WebImporter */
// Persisted content edits (excat-persist-content-edit). Page corrections run on the page body for
// their URL; fragment corrections run on a fragment the import splits out, whichever page writes it.
// Keep `export default` the only export: the transformer save hook loads this file as a classic script.

// ---- helpers for the text-only news pages (import-text-only.js) -------------------------
// The DOM here is the importer's: section breaks are <hr>, Section Metadata is a <table>.
// Every helper finds its target by text and does nothing when it is missing or already done.

const txt = (el) => (el ? el.textContent : '').replace(/[\s ]+/g, ' ').trim();

/** The next / previous sibling node, skipping whitespace-only text. */
const isBlank = (n) => n && n.nodeType === 3 && !n.textContent.trim();
function nextOf(n) {
  let x = n && n.nextSibling;
  while (isBlank(x)) x = x.nextSibling;
  return x;
}
function prevOf(n) {
  let x = n && n.previousSibling;
  while (isBlank(x)) x = x.previousSibling;
  return x;
}

/** The first `sel` element whose text starts with `start`. */
const find = (main, sel, start) => [...main.querySelectorAll(sel)].find((el) => txt(el).startsWith(start));

/** The top-level child of `main` holding `el`. */
function topOf(main, el) {
  let node = el;
  while (node && node.parentElement !== main) node = node.parentElement;
  return node;
}

/** The top-level elements of the section holding `el` (between <hr> markers). */
function sectionOf(main, el) {
  const kids = [...main.children];
  const i = kids.indexOf(topOf(main, el));
  if (i < 0) return [];
  let s = i;
  while (s > 0 && kids[s - 1].tagName !== 'HR') s -= 1;
  let e = i;
  while (e < kids.length - 1 && kids[e + 1].tagName !== 'HR') e += 1;
  return kids.slice(s, e + 1);
}

const isSectionMetadata = (el) => el && el.tagName === 'TABLE'
  && txt(el.querySelector('th, td')).toLowerCase() === 'section metadata';

/** Sets (or, with `value` null, removes) the style of the section holding `el`. */
function style(main, doc, el, value) {
  if (!el) return;
  const section = sectionOf(main, el);
  const table = section.find(isSectionMetadata);
  if (!value) {
    if (table) table.remove();
    return;
  }
  if (table) {
    const row = [...table.querySelectorAll('tr')].find((tr) => txt(tr.cells[0]).toLowerCase() === 'style');
    if (row) { row.cells[1].textContent = value; return; }
    table.remove();
  }
  section[section.length - 1].after(WebImporter.Blocks.createBlock(doc, { name: 'Section Metadata', cells: { style: value } }));
}

/** Starts a new section at `el`, with style `value` (or none); the part before keeps its style. */
function breakBefore(main, doc, el, value) {
  if (!el) return;
  const top = topOf(main, el);
  if (top.previousElementSibling?.tagName === 'HR') { style(main, doc, el, value); return; }
  const table = sectionOf(main, el).find(isSectionMetadata);
  const hr = doc.createElement('hr');
  top.before(hr);
  if (table) hr.before(table);
  if (value) style(main, doc, el, value);
}

/** Ends the section after `el`; the section style stays below, or with `el` (`keepStyle`). */
function breakAfter(main, doc, el, { keepStyle = false } = {}) {
  if (!el) return;
  const top = topOf(main, el);
  if (top.nextElementSibling?.tagName === 'HR') return;
  const table = sectionOf(main, el).find(isSectionMetadata);
  const hr = doc.createElement('hr');
  top.after(hr);
  if (keepStyle && table) hr.before(table);
}

/** Joins the section holding `el` to the one before it (its own style goes). */
function mergeWithPrevious(main, el) {
  if (!el) return;
  const section = sectionOf(main, el);
  const hr = section[0].previousElementSibling;
  if (!hr || hr.tagName !== 'HR') return;
  section.filter(isSectionMetadata).forEach((t) => t.remove());
  const before = hr.previousElementSibling;
  hr.remove();
  const rest = sectionOf(main, section.find((n) => n.isConnected) || before);
  if (isSectionMetadata(before)) rest[rest.length - 1].after(before);
}

/** Replaces `el` with a `tag` element holding its content. */
function retag(main, doc, el, tag) {
  if (!el || el.tagName.toLowerCase() === tag) return el;
  const out = doc.createElement(tag);
  out.append(...el.childNodes);
  el.replaceWith(out);
  return out;
}

/** The subtitle under the title: an italic Heading 3 in a section of its own. */
function subtitle(main, doc, el, { em = false, split = true } = {}) {
  const h3 = retag(main, doc, el, 'h3');
  if (!h3) return;
  if (em && !h3.querySelector('em')) {
    const i = doc.createElement('em');
    i.append(...h3.childNodes);
    h3.append(i);
  }
  if (split) breakAfter(main, doc, h3);
}

/** `<p><strong>Label</strong></p><p>text</p>` → `<p><strong>Label</strong><br>text</p>`. */
function joinLabel(main, doc, label) {
  [...main.querySelectorAll('p')].filter((p) => txt(p) === label && txt(p.querySelector('strong')) === label).forEach((p) => {
    const next = p.nextElementSibling;
    if (!next || next.tagName !== 'P') return;
    p.append(doc.createElement('br'), ...next.childNodes);
    next.remove();
  });
}

/** Joins paragraph `p` onto the paragraph before it, after `breaks` line breaks. */
function joinParagraph(doc, p, breaks = 2) {
  const prev = p && p.previousElementSibling;
  if (!prev || prev.tagName !== 'P') return;
  for (let i = 0; i < breaks; i += 1) prev.append(doc.createElement('br'));
  prev.append(...p.childNodes);
  p.remove();
}

/** Makes the whole of `el` bold. */
function boldAll(main, doc, el) {
  if (!el || (el.children.length === 1 && el.firstElementChild.tagName === 'STRONG' && txt(el) === txt(el.firstElementChild))) return;
  const b = doc.createElement('strong');
  b.append(...el.childNodes);
  el.append(b);
}

/** A bold run with line breaks inside → one bold run per line, the breaks between them. */
function boldPerLine(strong, doc) {
  if (!strong || !strong.querySelector('br')) return;
  const parts = [[]];
  [...strong.childNodes].forEach((n) => (n.nodeName === 'BR' ? parts.push([]) : parts[parts.length - 1].push(n)));
  const out = [];
  parts.forEach((nodes, i) => {
    if (i) out.push(doc.createElement('br'));
    const b = doc.createElement('strong');
    b.append(...nodes);
    out.push(b);
  });
  strong.replaceWith(...out);
}

/** A line break opening a bold label moves in front of it (`<strong><br>X` → `<br><strong>X`). */
function brBeforeLabel(p) {
  const b = p && p.querySelector('strong');
  if (b && b.firstChild?.nodeName === 'BR') b.before(b.firstChild);
}

/** Opens the links to these addresses in a new tab (`#_blank`, scripts.js). */
function newTab(main, hrefs) {
  hrefs.forEach((h) => main.querySelectorAll(`a[href="${h}"]`).forEach((a) => a.setAttribute('href', `${h}#_blank`)));
}

/**
 * Opens every external link in a new tab (`#_blank`, scripts.js): absolute http(s) links
 * to another site, other Stryker sites included (investors.stryker.com, ent.stryker.com);
 * not www.stryker.com itself, this site's own paths, email links or anchors.
 */
function newTabExternal(main) {
  main.querySelectorAll('a[href^="http"]').forEach((a) => {
    const href = a.getAttribute('href');
    if (href.endsWith('#_blank')) return;
    let host = '';
    try { host = new URL(href).hostname.toLowerCase(); } catch (e) { return; }
    if (['www.stryker.com', 'stryker.com'].includes(host) || /\.aem\.(page|live)$/.test(host)) return;
    a.setAttribute('href', `${href}#_blank`);
  });
}

/** No `theme` row: the page has no theme in DA (import-text-only.js drops an empty `data-meta-*`). */
function noTheme(main) {
  main.setAttribute('data-meta-theme', '');
}

/** Removes a `[[name]…]` text tag around a paragraph's content, keeping the content. */
function dropTextTag(main, doc, name) {
  const open = `[[${name}]`;
  main.querySelectorAll('p').forEach((p) => {
    if (!txt(p).startsWith(open) || !txt(p).endsWith(']')) return;
    const walker = doc.createTreeWalker(p, 4 /* NodeFilter.SHOW_TEXT */);
    const texts = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) texts.push(n);
    const first = texts.find((t) => t.textContent.includes(open));
    if (first) first.textContent = first.textContent.replace(open, '');
    const last = [...texts].reverse().find((t) => t.textContent.trim());
    if (last && last.textContent.trim().endsWith(']')) last.textContent = last.textContent.replace(/\]\s*$/, '');
  });
}

/** Underlines the text of the links in `el` (the bold + underline link convention). */
function underlineLinks(el, doc) {
  if (!el) return;
  el.querySelectorAll('a').forEach((a) => {
    if (a.querySelector('u')) return;
    const u = doc.createElement('u');
    u.append(...a.childNodes);
    a.append(u);
  });
}

/** Unwraps the source's font-size `<sub><sup>` wrappers around copy (the SPS blog posts). */
function unwrapSubSup(main) {
  main.querySelectorAll('sub').forEach((sub) => {
    const sup = sub.children.length === 1 && sub.firstElementChild.tagName === 'SUP' ? sub.firstElementChild : null;
    if (!sup || /^[\s\d,*†‡-]*$/.test(sup.textContent)) return;
    sub.replaceWith(...sup.childNodes);
  });
}

/** `label` bold, with the `count` paragraphs after it as its lines (`<br>` between). */
function joinLines(main, doc, label, count) {
  const p = [...main.querySelectorAll('p')].find((el) => txt(el) === label);
  if (!p || p.querySelector('br')) return;
  if (!p.querySelector('strong')) boldAll(main, doc, p);
  for (let i = 0; i < count; i += 1) {
    const next = p.nextElementSibling;
    if (!next || next.tagName !== 'P') break;
    p.append(doc.createElement('br'), ...next.childNodes);
    next.remove();
  }
}

/** Sets every ™ / ® of the page text that is not in a <sup> as a superscript, `<sup>®</sup>`. */
function superscript(main, doc) {
  const walker = doc.createTreeWalker(main, 4 /* NodeFilter.SHOW_TEXT */);
  const nodes = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (/[™®]/.test(n.textContent) && !n.parentElement.closest('sup, script, style')) nodes.push(n);
  }
  nodes.forEach((n) => {
    const out = n.textContent.split(/([™®])/).filter(Boolean).map((part) => {
      if (!/^[™®]$/.test(part)) return doc.createTextNode(part);
      const sup = doc.createElement('sup');
      sup.textContent = part;
      return sup;
    });
    n.replaceWith(...out);
  });
}

/** Removes a `spacer` section that opens the page (the reviewed page starts with its title). */
function dropLeadingSpacer(main) {
  const first = main.firstElementChild;
  if (!isSectionMetadata(first) || txt(first).toLowerCase().indexOf('spacer') < 0) return;
  const hr = first.nextElementSibling;
  first.remove();
  if (hr && hr.tagName === 'HR') hr.remove();
}

/** Splits paragraph `p` after its first line (at the first `<br>`): two paragraphs. */
function splitAtFirstBreak(doc, p) {
  const br = p && p.querySelector(':scope > br');
  if (!br) return;
  const rest = doc.createElement('p');
  while (br.nextSibling) rest.append(br.nextSibling);
  br.remove();
  p.after(rest);
}

/** Inserts a section holding only Section Metadata `value` before the section holding `el`. */
function spacerBefore(main, doc, el, value) {
  if (!el) return;
  const first = sectionOf(main, el)[0];
  const prevHr = first.previousElementSibling;
  if (prevHr && prevHr.tagName === 'HR' && isSectionMetadata(prevHr.previousElementSibling)
    && prevHr.previousElementSibling.previousElementSibling?.tagName === 'HR'
    && txt(prevHr.previousElementSibling).toLowerCase().includes(value.split(',')[0])) return;
  const table = WebImporter.Blocks.createBlock(doc, { name: 'Section Metadata', cells: { style: value } });
  if (prevHr && prevHr.tagName === 'HR') prevHr.after(table, doc.createElement('hr'));
  else first.before(table, doc.createElement('hr'));
}

/** Removes the spacer-only section right after the section holding `el`. */
function dropSpacerAfter(main, el) {
  if (!el) return;
  const section = sectionOf(main, el);
  const hr = section[section.length - 1].nextElementSibling;
  const table = hr && hr.nextElementSibling;
  if (!hr || hr.tagName !== 'HR' || !isSectionMetadata(table) || !txt(table).toLowerCase().includes('spacer')) return;
  const after = table.nextElementSibling;
  if (after && after.tagName !== 'HR') return;
  hr.remove();
  table.remove();
}

/** The block table named `name` (first cell, case-insensitive), or undefined. */
const blockTable = (main, name) => [...main.querySelectorAll('table')]
  .find((t) => txt(t.querySelector('th, td')).toLowerCase().startsWith(name.toLowerCase()));

/** Adds a section with a block after the section holding `el`. */
function blockSectionAfter(main, doc, el, name, cells) {
  if (!el) return;
  const section = sectionOf(main, el);
  const last = section[section.length - 1];
  const table = WebImporter.Blocks.createBlock(doc, { name, cells });
  last.after(doc.createElement('hr'), table);
}

/** The social share block (`social-share-corp`): Facebook, LinkedIn, email, copy link. */
function socialShareAfter(main, doc, el) {
  if (blockTable(main, 'social share corp')) return;
  blockSectionAfter(main, doc, el, 'Social Share Corp', [[':facebook:'], [':linkedin:'], [':email:'], [':copy-link:']]);
}

/** Underlines the text of each bold run whose text starts with one of `labels`. */
function underlineBold(main, doc, labels) {
  main.querySelectorAll('strong').forEach((b) => {
    if (b.querySelector('u') || !labels.some((l) => txt(b).startsWith(l))) return;
    const u = doc.createElement('u');
    u.append(...b.childNodes);
    b.append(u);
  });
}

/** Drops the empty last cell of each row of the block tables named `name`. */
function dropEmptyLastCells(main, name) {
  [...main.querySelectorAll('table')].filter((t) => txt(t.querySelector('th, td')).toLowerCase().startsWith(name)).forEach((t) => {
    [...t.querySelectorAll('tr')].slice(1).forEach((tr) => {
      const last = tr.cells[tr.cells.length - 1];
      if (tr.cells.length > 2 && last && !txt(last) && !last.querySelector('img, picture, a')) last.remove();
    });
  });
}

/**
 * One item per reference in the ordered lists under `el`'s section: an item holding further
 * "<br>N. …" references is split there, and each item loses its leading "N. ".
 */
function stripListNumbers(main, el) {
  if (!el) return;
  const doc = main.ownerDocument;
  sectionOf(main, el).forEach((node) => node.querySelectorAll?.('ol > li').forEach((li) => {
    [...li.querySelectorAll(':scope > br')].reverse().forEach((br) => {
      const next = br.nextSibling;
      if (!next || next.nodeType !== 3 || !/^\s*\d+\.\s/.test(next.textContent)) return;
      const item = doc.createElement('li');
      while (br.nextSibling) item.append(br.nextSibling);
      br.remove();
      li.after(item);
    });
  }));
  sectionOf(main, el).forEach((node) => node.querySelectorAll?.('ol > li').forEach((li) => {
    const t = li.firstChild;
    if (t && t.nodeType === 3) t.textContent = t.textContent.replace(/^\s*\d+\.\s*/, '');
  }));
}

/** Size and join section styles the `body-l` theme replaces (it sets the copy and headings). */
const BODY_L_REPLACES = ['p-1', 'p-1-25', 'p-1-5', 'p-1-75', 'p-2', 'p-2-5', 'h2-0-8', 'h2-1-25', 'h2-1-5', 'h3-0-8', 'h3-1-25', 'h3-1-5', 'h4-1-25', 'join'];

/**
 * The `body-l` layout of the representative "School safety: The importance of effective staff
 * communication": theme `body-l`, the source's H2 subheads as bold H3 (Futura bold), no size
 * styles, and a section break before each H3 for space above the subheads.
 */
function bodyLRepresentative(main, doc) {
  main.setAttribute('data-meta-theme', 'body-l');
  main.querySelectorAll('h2').forEach((h2) => {
    const h3 = doc.createElement('h3');
    const b = doc.createElement('strong');
    b.append(...h2.childNodes);
    b.querySelectorAll('em, strong').forEach((el) => el.replaceWith(...el.childNodes));
    h3.append(b);
    h2.replaceWith(h3);
  });
  [...main.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => {
    const row = [...t.querySelectorAll('tr')].find((tr) => txt(tr.cells[0]).toLowerCase() === 'style');
    if (!row) return;
    const rest = txt(row.cells[1]).split(',').map((v) => v.trim()).filter((v) => v && !BODY_L_REPLACES.includes(v));
    if (rest.length) row.cells[1].textContent = rest.join(', ');
    else if (t.querySelectorAll('tr').length <= 2) t.remove();
    else row.remove();
  });
  main.querySelectorAll('h3').forEach((h3) => breakBefore(main, doc, h3, null));
}

/** Gold bold + italic label paragraphs (whole paragraph) become subheads (H2, then bold H3). */
function labelsToSubheads(main, doc, labels) {
  main.querySelectorAll('p').forEach((p) => {
    if (!labels.includes(txt(p)) || !p.querySelector('em strong, strong em')) return;
    const h2 = doc.createElement('h2');
    h2.append(...p.childNodes);
    p.replaceWith(h2);
  });
}

/**
 * A reference paragraph that numbers its entries inline ("<strong>References: 1.</strong> …
 * <strong>2.</strong> …") → its label on a line of its own ("<strong>References: </strong>")
 * and the entries as an ordered list, as the Sage news pages are authored in DA.
 */
function inlineReferencesToList(main, doc) {
  main.querySelectorAll('p').forEach((p) => {
    const head = p.firstElementChild;
    if (!head || head.tagName !== 'STRONG' || !txt(p).startsWith(txt(head))) return;
    const label = txt(head).match(/^(.+:)\s*1\.$/);
    if (!label) return;
    const lead = doc.createElement('p');
    const b = doc.createElement('strong');
    b.textContent = `${label[1]} `;
    lead.append(b);
    const ol = doc.createElement('ol');
    let li = null;
    [...p.childNodes].forEach((n) => {
      if (n === head || (n.nodeName === 'STRONG' && /^\d+\.$/.test(txt(n)))) {
        li = doc.createElement('li');
        ol.append(li);
      } else if (li) li.append(n);
    });
    ol.querySelectorAll('li').forEach((item) => {
      const t = item.firstChild;
      if (t && t.nodeType === 3) t.textContent = t.textContent.replace(/^\s+/, '');
    });
    p.replaceWith(lead, ol);
  });
}

/**
 * Two photos with their captions (image link, caption, image link, caption from the
 * paragraph holding `el` on) → a two-column `columns` block in a section of its own; the
 * section style of the text above stays with the text, so its rule sits above the photos.
 */
function photoPairColumns(main, doc, el) {
  const first = el && el.closest('p');
  if (!first) return;
  const paras = [first];
  while (paras.length < 4 && paras[paras.length - 1].nextElementSibling?.tagName === 'P') {
    paras.push(paras[paras.length - 1].nextElementSibling);
  }
  if (paras.length < 4) return;
  const table = sectionOf(main, first).find(isSectionMetadata);
  const hr = doc.createElement('hr');
  first.before(hr);
  if (table) hr.before(table);
  const after = paras[3].nextElementSibling;
  const block = WebImporter.Blocks.createBlock(doc, { name: 'Columns', cells: [[[paras[0], paras[1]], [paras[2], paras[3]]]] });
  hr.after(block);
  if (after && after.tagName !== 'HR') block.after(doc.createElement('hr'));
}

/**
 * The text of each section styled `p-1-5` is a Heading 3 and the style goes: bold text is a
 * plain heading (Futura bold), serif text (`serif`) is italic (the Egyptienne heading convention).
 */
function sizedTextToH3(main, doc) {
  [...main.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => {
    const row = [...t.querySelectorAll('tr')].find((tr) => txt(tr.cells[0]).toLowerCase() === 'style');
    const values = row ? txt(row.cells[1]).split(',').map((v) => v.trim()) : [];
    if (!values.includes('p-1-5')) return;
    const serif = values.includes('serif');
    sectionOf(main, t).filter((n) => n.tagName === 'P').forEach((para) => {
      const h3 = retag(main, doc, para, 'h3');
      // a heading is Futura bold already: no Bold around the whole text
      const only = h3.children.length === 1 && h3.firstElementChild.matches('strong, b') && txt(h3.firstElementChild) === txt(h3);
      if (only) h3.firstElementChild.replaceWith(...h3.firstElementChild.childNodes);
      if (serif && !h3.querySelector('em')) {
        const em = doc.createElement('em');
        em.append(...h3.childNodes);
        h3.append(em);
      }
    });
    const rest = values.filter((v) => v !== 'p-1-5' && !(serif && v === 'serif'));
    if (rest.length) row.cells[1].textContent = rest.join(', ');
    else t.remove();
  });
}

/**
 * The gold banner above a form (section `h2-1-5` with `background: bg-gold`): its opening
 * words are the Egyptienne Light of stryker.com, authored in Italic (the Egyptienne heading
 * convention); the Bold call to action after them stays Futura bold, e.g. "*Want to learn
 * more?* **Download the full eGuide.**". Bold + Italic together would be gold, so only the
 * text outside the Bold goes in Italic.
 */
function serifBanner(main, doc) {
  [...main.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => {
    const v = txt(t).toLowerCase();
    if (!v.includes('h2-1-5') || !v.includes('bg-gold')) return;
    sectionOf(main, t).filter((n) => n.tagName === 'H2').forEach((h2) => {
      if (h2.querySelector('em')) return;
      const lead = [];
      for (const n of [...h2.childNodes]) {
        if (n.nodeType === 1 && n.matches('strong, b')) break;
        lead.push(n);
      }
      if (!lead.some((n) => n.textContent.trim())) return;
      const trailing = lead[lead.length - 1];
      const space = trailing.nodeType === 3 && /\s$/.test(trailing.textContent);
      if (space) trailing.textContent = trailing.textContent.replace(/\s+$/, '');
      const em = doc.createElement('em');
      lead[0].before(em);
      em.append(...lead);
      if (space) em.after(doc.createTextNode(' '));
    });
  });
}

/**
 * A news form page on the `body-l` layout (as "What you're not seeing on a 12-lead ECG" and
 * "Why a powered fleet is key for EMS and fire departments"): theme `full-width, body-l`
 * (body-l sets the copy size, so the p-1-x styles go), a spacer under the title, the gold
 * banner above the form ("Want to learn more? …") a Heading 2 in a section of its own
 * (`h2-1-5`, background `bg-gold`) with its Egyptienne question in Italic, the form section
 * `form-with-aside` (keeping its other styles), no `join`; with `references`, the references
 * a numbered list without the typed numbers in a `disclaimer` section (the small print is
 * left as imported otherwise).
 */
function formPageBodyL(main, doc, { references = false } = {}) {
  main.setAttribute('data-meta-theme', 'full-width, body-l');
  const sizes = /^p-1(-\d+)?$/;
  [...main.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => t.querySelectorAll('td').forEach((td) => {
    const v = txt(td).split(',').map((x) => x.trim());
    if (!v.some((x) => sizes.test(x))) return;
    const rest = v.filter((x) => !sizes.test(x));
    if (rest.length) td.textContent = rest.join(', ');
    else t.remove();
  }));
  const title = sectionOf(main, main.querySelector('h1'));
  const afterTitle = title.length && title[title.length - 1].nextElementSibling;
  spacerBefore(main, doc, afterTitle && afterTitle.nextElementSibling, 'spacer');
  let banner = [...main.querySelectorAll('p, h2')].find((el) => /^(want to|interested in) learn(ing)? more\?/i.test(txt(el)));
  if (banner) {
    breakBefore(main, doc, banner, null);
    banner = retag(main, doc, banner, 'h2');
    breakAfter(main, doc, banner);
    sectionOf(main, banner).filter(isSectionMetadata).forEach((t) => t.remove());
    const sec = sectionOf(main, banner);
    sec[sec.length - 1].after(WebImporter.Blocks.createBlock(doc, { name: 'Section Metadata', cells: { style: 'h2-1-5', background: 'bg-gold' } }));
  }
  serifBanner(main, doc);
  const form = blockTable(main, 'marketo form');
  const formMeta = form && sectionOf(main, form).find(isSectionMetadata);
  const formRow = formMeta && [...formMeta.querySelectorAll('tr')].find((tr) => txt(tr.cells[0]).toLowerCase() === 'style');
  const formStyle = formRow ? txt(formRow.cells[1]).split(',').map((x) => x.trim()).filter(Boolean) : [];
  if (form && !formStyle.includes('form-with-aside')) style(main, doc, form, ['form-with-aside', ...formStyle].join(', '));
  // `join` goes: body-l sets the gaps (as in DA)
  [...main.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => t.querySelectorAll('td').forEach((td) => {
    const v = txt(td).split(',').map((x) => x.trim());
    if (!v.includes('join')) return;
    const rest = v.filter((x) => x !== 'join');
    if (rest.length) td.textContent = rest.join(', ');
    else t.remove();
  }));
  const first = references && [...main.querySelectorAll('ol > li')].find((li) => /^1\.\s/.test(txt(li))
    && sectionOf(main, li).some((n) => isSectionMetadata(n) && txt(n).includes('disclaimer')));
  if (first) {
    stripListNumbers(main, first);
    // a typed number in Bold ("<strong>1.</strong> Pereira B…") goes too
    first.parentElement.querySelectorAll(':scope > li').forEach((li) => {
      const lead = li.firstElementChild;
      if (lead && lead === li.firstChild && lead.matches('strong, b') && /^\d+[.:]$/.test(txt(lead))) {
        lead.remove();
        if (li.firstChild && li.firstChild.nodeType === 3) li.firstChild.textContent = li.firstChild.textContent.replace(/^\s+/, '');
      }
    });
    style(main, doc, first, 'disclaimer');
  }
}

// ---- long-page-detail-corp (step 1b / 1c pages, import-long-page-detail-corp.js) ----------------
//
// long-page-detail-corp (#469, steps 1b / 1c): the corrections reproduce each page as reviewed
// in DA (2026-11-24). They run last, on the importer's DOM: blocks are tables whose first row
// holds the block name ("Columns (faculty)"), sections are separated by <hr>, and the page
// theme is the body's `data-semantic-theme` (read by the import script).

const SRC = 'https://www.stryker.com/us/en/';

/* ---- helpers (the importer DOM) ---- */

const norm = (t) => (t || '').replace(/\s+/g, ' ').trim();
const headOf = (table) => table.querySelector('tr');
const nameOf = (table) => norm(headOf(table)?.textContent).toLowerCase();

/** the block tables whose name (with its variants) matches `re` */
const blocks = (main, re) => [...main.querySelectorAll('table')].filter((t) => re.test(nameOf(t)));

/** a block table's name and variants ("Columns (a, b)") */
function variantsOf(table) {
  const m = norm(headOf(table).textContent).match(/^([^(]+?)\s*(?:\((.*)\))?$/);
  return { name: m[1], list: (m[2] || '').split(',').map((v) => v.trim()).filter(Boolean) };
}

/** sets a block table's variants (in this order) */
function setVariants(table, list) {
  const { name } = variantsOf(table);
  headOf(table).firstElementChild.textContent = list.length ? `${name} (${list.join(', ')})` : name;
}

/** adds variants to a block table (after its own) */
function addVariants(table, ...more) {
  const { list } = variantsOf(table);
  setVariants(table, [...list, ...more.filter((v) => !list.includes(v))]);
}

/** the page theme (comma-separated, as the page metadata shows it) */
function setTheme(main, theme) {
  main.setAttribute('data-semantic-theme', theme);
}

/** renames an element, keeping its content */
function rename(el, tag) {
  const doc = el.ownerDocument;
  const out = doc.createElement(tag);
  while (el.firstChild) out.append(el.firstChild);
  el.replaceWith(out);
  return out;
}

/** wraps a node in a new element */
function wrap(node, tag) {
  const el = node.ownerDocument.createElement(tag);
  node.before(el);
  el.append(node);
  return el;
}

/** the `style` value cells of the page's Section Metadata tables */
const styleCells = (main) => blocks(main, /^section metadata$/)
  .flatMap((t) => [...t.querySelectorAll('tr')])
  .filter((tr) => norm(tr.firstElementChild?.textContent).toLowerCase() === 'style' && tr.children[1])
  .map((tr) => tr.children[1]);

/** replaces a section style (the whole value) where it is exactly `from` (the nth match, or all) */
function replaceStyle(main, from, to, nth = -1) {
  styleCells(main).filter((td) => norm(td.textContent) === from)
    .forEach((td, i) => { if (nth < 0 || i === nth) td.textContent = to; });
}

/** the Section Metadata tables whose style is exactly `style` */
const metaWithStyle = (main, style) => styleCells(main)
  .filter((td) => norm(td.textContent) === style).map((td) => td.closest('table'));

/** removes a section made of its Section Metadata table only (with the break after it) */
function removeEmptySection(meta) {
  const next = meta.nextElementSibling;
  if (next?.tagName === 'HR') next.remove();
  meta.remove();
}

/** hero tables, and Columns / other blocks by their exact name (lower case, with variants) */
const heroes = (main) => blocks(main, /^hero corp\b/);
const named = (main, name) => blocks(main, new RegExp(`^${name.replace(/[()]/g, '\\$&')}$`));

/** trims the leading space of an element's first text */
function trimLead(el) {
  const first = el.firstChild;
  if (first?.nodeType === 3) first.textContent = first.textContent.trimStart();
}

/** removes an element's whitespace-only texts (directly in it) */
function dropBlankText(el) {
  [...el.childNodes].filter((n) => n.nodeType === 3 && !norm(n.textContent))
    .forEach((n) => n.remove());
}

/** a video's poster at the size the source viewer requests (stryker.com, measured per video) */
function posterSize(main, asset, wid, hei) {
  main.querySelectorAll(`a[href*="/${asset}"]`).forEach((a) => {
    a.setAttribute('href', a.getAttribute('href').replace(/wid=\d+&hei=\d+/, `wid=${wid}&hei=${hei}`));
  });
}

/** moves a paragraph's last line (after its last <br>) into a paragraph of its own */
function splitLastLine(para) {
  const brs = para.querySelectorAll(':scope > br');
  const last = brs[brs.length - 1];
  if (!last) return;
  const out = para.ownerDocument.createElement('p');
  while (last.nextSibling) out.append(last.nextSibling);
  last.remove();
  out.normalize();
  trimLead(out);
  para.after(out);
}

/** a first line (up to its <br>) of an element as `tag`, the rest as a paragraph after it */
function splitFirstLine(el, tag, keep = (n) => n) {
  const br = el.querySelector(':scope > br');
  if (!br) return;
  const doc = el.ownerDocument;
  const head = doc.createElement(tag);
  const rest = doc.createElement('p');
  const kids = [...el.childNodes];
  const at = kids.indexOf(br);
  head.append(...kids.slice(0, at).map(keep));
  rest.append(...kids.slice(at + 1));
  rest.normalize();
  trimLead(rest);
  el.replaceWith(head, rest);
}

/** an Italic element's content without the Italic */
const unItalic = (n) => {
  if (n.nodeName !== 'EM') return n;
  const frag = n.ownerDocument.createDocumentFragment();
  frag.append(...n.childNodes);
  return frag;
};

/** a Section Metadata table with one `style` row */
function styleTable(doc, style) {
  const table = doc.createElement('table');
  const head = doc.createElement('tr');
  const th = doc.createElement('th');
  th.setAttribute('colspan', '2');
  th.textContent = 'Section Metadata';
  head.append(th);
  const row = doc.createElement('tr');
  ['style', style].forEach((v) => {
    const td = doc.createElement('td');
    td.textContent = v;
    row.append(td);
  });
  table.append(head, row);
  return table;
}

/** adds a Section Metadata `style` row to the section holding `node` (at the section's end) */
function addSectionStyle(node, style) {
  let last = node;
  while (last.nextElementSibling && last.nextElementSibling.tagName !== 'HR') last = last.nextElementSibling;
  last.after(styleTable(node.ownerDocument, style));
}

/** a section of its own (a spacer) right before the section that starts with `node` */
function sectionBefore(node, style) {
  node.before(styleTable(node.ownerDocument, style), node.ownerDocument.createElement('hr'));
}

/** the Section Metadata tables of the sections right before the section starting with `node`
 * (nearest first), as long as each of those sections is its Section Metadata table alone */
function spacerSectionsBefore(node) {
  const out = [];
  let hr = node.previousElementSibling;
  while (hr?.tagName === 'HR') {
    const meta = hr.previousElementSibling;
    if (meta?.tagName !== 'TABLE' || nameOf(meta) !== 'section metadata') break;
    const before = meta.previousElementSibling;
    if (before && before.tagName !== 'HR') break;
    out.push(meta);
    hr = before;
  }
  return out;
}

/** a block table: the name row, then one row of cells (each a list of nodes) */
function lpdBlockTable(doc, name, cells) {
  const table = doc.createElement('table');
  const head = doc.createElement('tr');
  const th = doc.createElement('th');
  th.setAttribute('colspan', String(cells.length));
  th.textContent = name;
  head.append(th);
  const row = doc.createElement('tr');
  cells.forEach((nodes) => {
    const td = doc.createElement('td');
    td.append(...nodes);
    row.append(td);
  });
  table.append(head, row);
  return table;
}

/** the elements (tag) whose text is exactly `text` */
const withText = (main, tag, text) => [...main.querySelectorAll(tag)]
  .filter((el) => norm(el.textContent) === text);

/** a heading's content Bold (one <strong> around its text) */
function boldHeading(h) {
  const strong = h.ownerDocument.createElement('strong');
  strong.textContent = norm(h.textContent);
  h.replaceChildren(strong);
  return h;
}

/**
 * jr45 titles: the line after the gold first line is Bold in the heading's light serif (the
 * source's <b> in the 4vw Large Headline title, Columns `plain-bold`), any line after it stays
 * Italic. Handles the gold line's Italic running over the next lines (`<em><strong>A</strong>
 * <br>B</em>`) and a separate Italic run (`<em><strong>A</strong></em><em>B</em>`).
 */
function boldSecondTitleLine(h1) {
  const gold = [...h1.children].find((el) => el.tagName === 'EM' && el.querySelector(':scope > strong'));
  if (!gold) return;
  const lead = gold.querySelector(':scope > strong');
  // the gold Italic holds the gold line only
  let after = gold;
  const kids = [...gold.childNodes];
  kids.slice(kids.indexOf(lead) + 1).forEach((n) => {
    after.after(n);
    after = n;
  });
  // the first text after the gold line is the second line (Bold); after its line break, Italic
  let started = false;
  let done = false;
  let node = gold.nextSibling;
  while (node) {
    const next = node.nextSibling;
    if (node.nodeName === 'BR') {
      if (started) done = true;
    } else if (norm(node.textContent)) {
      if (!done) {
        started = true;
        if (node.nodeName === 'EM') rename(node, 'strong');
        else if (node.nodeName !== 'STRONG') wrap(node, 'strong');
      } else if (node.nodeType === 3) {
        wrap(node, 'em');
      }
    }
    node = next;
  }
}

/* ---- the corrections ---- */

// jr45 season 1: the title's second line Bold (Columns `plain-bold`)
const JR45_TITLE = [
  (main) => blocks(main, /^columns \(columns 67 33, large-titles, large-copy\)$/).forEach((t) => {
    const h1 = t.querySelector('h1');
    if (!h1) return;
    addVariants(t, 'plain-bold');
    boldSecondTitleLine(h1);
  }),
];

// jr45 August, September, seasons 2 and 3: the 24.5px box text (Columns `large-box-copy`)
const JR45_BOX = [
  (main) => blocks(main, /^columns \((stack, )?faculty\)$/).forEach((t) => addVariants(t, 'large-box-copy')),
];

// foot & ankle patient marketing toolkit pages (bunion, total ankle replacement)
const TOOLKIT = (title) => [
  (main) => withText(main, 'h1', title).forEach(boldHeading),
  (main) => [...main.querySelectorAll(':scope > h2')].filter((h) => norm(h.textContent).startsWith('Welcome to the'))
    .forEach((h) => rename(h, 'h4')),
  (main) => named(main, 'columns (columns-33-67, large-serif-copy)').forEach((t) => addVariants(t, 'plain-bold')),
  (main) => named(main, 'hero corp (banner, half-text)').forEach((t) => addVariants(t, 'large-serif-copy')),
  (main) => withText(main, 'p', "Follow Stryker's Foot & Ankle team on Social Media!").forEach((el) => rename(el, 'h3')),
  (main) => setTheme(main, 'large-headlines, xxlarge-copy, serif-copy'),
];

const page = (path) => `${SRC}${path}.html`;

// ---- step 3b (long-page-detail-corp, 2026-12-03): stryker.com's fixed copy and display sizes
// mapped to the existing layers (approved by the user 2026-12-03: the headline-box levels of
// the theme `large-headlines` (fluid: the same at 1440px, smaller on phones), the nearest level
// for 43.75px / 42px lines (Heading 3, 3.5vw), the copy themes, accent colours as the text
// colour; listed in #490) ----

/** adds page themes to the theme the semantic transformer chose (no duplicates) */
function addThemes(main, ...more) {
  const list = (main.getAttribute('data-semantic-theme') || '').split(',').map(norm).filter(Boolean);
  setTheme(main, [...list, ...more.filter((t) => !list.includes(t))].join(', '));
}

/** the first paragraph / heading whose text is exactly one of `texts`, renamed to `tag` */
function linesTo(main, texts, tag) {
  return texts.map((t) => [...main.querySelectorAll('p, h1, h2, h3, h4, h5, h6')]
    .find((el) => norm(el.textContent) === t))
    .filter(Boolean)
    .map((el) => (el.tagName.toLowerCase() === tag ? el : rename(el, tag)));
}

/** the style of the section holding `el` ('' when it has none) */
function styleValue(main, el) {
  const table = sectionOf(main, el).find(isSectionMetadata);
  const row = table && [...table.querySelectorAll('tr')].find((tr) => txt(tr.cells[0]).toLowerCase() === 'style');
  return row ? txt(row.cells[1]) : '';
}

/** adds section styles to the section holding `el` (after its own, without `drop`) */
function addStyles(main, doc, el, more, drop = []) {
  if (!el) return;
  const list = styleValue(main, el).split(',').map(norm).filter((v) => v && !drop.includes(v));
  style(main, doc, el, [...list, ...more.filter((v) => !list.includes(v))].join(', '));
}

/** an element renamed to `tag` in a `headline-box` section (its section's other styles kept) */
function boxLine(main, doc, el, tag, drop = []) {
  if (!el) return null;
  const h = el.tagName.toLowerCase() === tag ? el : rename(el, tag);
  addStyles(main, doc, h, ['headline-box'], drop);
  return h;
}

/** the first paragraph / heading of the page's own text (not in a block) starting with `start` */
const lineStarting = (main, start) => [...main.querySelectorAll('p, h1, h2, h3, h4, h5, h6')]
  .find((el) => !el.closest('table') && norm(el.textContent).startsWith(start));

/**
 * Links to an anchor the page doesn't have (1788 general surgery `#about`): their text stays,
 * without the link and its underline (stryker.com shows them as plain display text); an empty
 * one goes, as a line break opening the line
 */
function deadAnchors(main, href) {
  main.querySelectorAll(`a[href="${href}"]`).forEach((a) => {
    if (!norm(a.textContent)) { a.remove(); return; }
    a.querySelectorAll('u').forEach((u) => u.replaceWith(...u.childNodes));
    a.replaceWith(...a.childNodes);
  });
  main.querySelectorAll('p > u:only-child').forEach((u) => u.replaceWith(...u.childNodes));
  main.querySelectorAll('p, h1, h2, h3, h4').forEach((el) => {
    while (el.firstChild && (el.firstChild.nodeName === 'BR' || (el.firstChild.nodeType === 3 && !el.firstChild.textContent.trim()))) {
      el.firstChild.remove();
    }
  });
}

/** the contact form beside the contact aside with its fields two per row (stryker.com) */
const formTwoPerRow = (main) => named(main, 'marketo form (with-aside)')
  .forEach((t) => setVariants(t, ['with-aside', 'two-thirds']));

/** a cell's line right under its Heading 2: Heading 3 + Italic (stryker.com 28px Egyptienne) */
function cellSubtitles(table) {
  table.querySelectorAll('td > h2 + p').forEach((p) => {
    if (p.querySelector('a, img, picture')) return;
    const h = rename(p, 'h3');
    if (!h.querySelector(':scope > em:only-child')) wrap(h.firstChild, 'em');
    const em = h.querySelector(':scope > em');
    while (em.nextSibling) em.append(em.nextSibling);
  });
}
const jr45 = (path) => `${SRC}training-and-education/orthopaedics/joint-replacement/jr45/${path}.html`;


/** The DA `tags` metadata (not on the source page): import-text-only.js writes `data-meta-*`. */
function tags(main, value) {
  main.setAttribute('data-meta-tags', value);
}

/**
 * Numbered reference paragraphs ("1. …<br><br>2. …", "3. …") from `first` on → an
 * ordered list in a `disclaimer` section, after a `spacer` section.
 */
function footnotesToList(main, doc, first) {
  if (!first) return;
  const paras = [];
  for (let p = first; p && p.tagName === 'P' && /^\d+\./.test(txt(p)); p = p.nextElementSibling) paras.push(p);
  const ol = doc.createElement('ol');
  paras.forEach((p) => {
    let item = [];
    const flush = () => {
      if (!item.length) return;
      const li = doc.createElement('li');
      li.append(...item);
      if (li.firstChild?.nodeType === 3) li.firstChild.textContent = li.firstChild.textContent.replace(/^\s*\d+\.\s*/, '');
      ol.append(li);
      item = [];
    };
    [...p.childNodes].forEach((n) => {
      if (n.nodeName === 'BR' && nextOf(n)?.nodeName === 'BR') { flush(); return; }
      if (n.nodeName === 'BR' && prevOf(n)?.nodeName === 'BR') return;
      if (isBlank(n) && (nextOf(n)?.nodeName === 'BR' || prevOf(n)?.nodeName === 'BR') && !item.length) return;
      item.push(n);
    });
    flush();
  });
  const last = paras[paras.length - 1];
  const hr1 = doc.createElement('hr');
  const hr2 = doc.createElement('hr');
  last.after(hr1, WebImporter.Blocks.createBlock(doc, { name: 'Section Metadata', cells: { style: 'spacer' } }), hr2, ol);
  paras.forEach((p) => p.remove());
  ol.after(WebImporter.Blocks.createBlock(doc, { name: 'Section Metadata', cells: { style: 'disclaimer' } }));
}

/* ---- APP blog posts (interventional-spine/advanced-practice-providers/blogs) ----
   The layout as reviewed in DA (2026-11-05), its styles as section styles and formatting
   instead of text tags: the gold Futura headings Bold + Italic in h2-1-25 / h3-1-25
   sections, the Humanist bold of the text in bold-body sections, theme full-width, app-blog */

const APP_BROCHURE = 'https://media-assets.stryker.com/is/image/stryker/mild_PatientBrochure_040925_XL_rev?$max_width_1410$';

/** Does top-level element `el` open a section of the plan: text start, `img:<file>` or `block:<name>`. */
function appBlogMatches(el, start) {
  if (start.startsWith('img:')) {
    const file = start.slice(4);
    return [...el.querySelectorAll('a[href], img[src]'), el].some((x) => (x.getAttribute && (x.getAttribute('href') || x.getAttribute('src')) || '').split('?')[0].endsWith(`/${file}`));
  }
  if (start.startsWith('block:')) return el.tagName === 'TABLE' && txt(el.querySelector('th, td')).toLowerCase().startsWith(start.slice(6));
  return el.tagName !== 'TABLE' && txt(el).startsWith(start);
}

/** Rebuilds the sections from `plan`: [[start, style], …], `start` null for an empty (spacer) section. */
function appBlogSections(m, d, plan) {
  [...m.children].filter((el) => el.tagName === 'HR' || isSectionMetadata(el)).forEach((el) => el.remove());
  const top = [...m.children];
  let from = 0;
  const anchors = plan.map(([start]) => {
    if (start === null) return null;
    const i = top.findIndex((el, k) => k >= from && appBlogMatches(el, start));
    if (i < 0) { console.error(`APP blog: no section start "${start}"`); return undefined; }
    from = i + 1;
    return i;
  });
  const sections = [];
  plan.forEach(([, value], n) => {
    if (anchors[n] === undefined) return;
    const begin = anchors[n];
    let end = top.length;
    if (begin !== null) {
      const next = anchors.slice(n + 1).find((a) => a !== null && a !== undefined);
      if (next !== undefined) end = next;
    }
    sections.push({ nodes: begin === null ? [] : top.slice(begin, end), value });
  });
  const lead = anchors.find((a) => a !== null && a !== undefined);
  if (lead > 0 && sections.length) sections[0].nodes.unshift(...top.slice(0, lead));
  m.replaceChildren();
  sections.forEach(({ nodes, value }, n) => {
    if (n) m.append(d.createElement('hr'));
    m.append(...nodes);
    if (value) m.append(WebImporter.Blocks.createBlock(d, { name: 'Section Metadata', cells: { style: value } }));
  });
}

/** The APP blog corrections shared by the posts; `plan` as appBlogSections. */
function appBlog(m, d, plan) {
  m.setAttribute('data-meta-theme', 'full-width, app-blog');
  const para = (...nodes) => { const el = d.createElement('p'); el.append(...nodes); return el; };
  // the byline (its labels Humanist bold, 1.5em) under the title; the importer reads it as an H1
  const byline = [...m.querySelectorAll('h1')].find((h) => /^(Written by|Publish date):/.test(txt(h)));
  const title = [...m.querySelectorAll('h1')].find((h) => h !== byline);
  if (byline && title) {
    const p = para();
    txt(byline).split(/(Written by:|Publish date:)/).filter((x) => x.trim()).forEach((part, i, all) => {
      if (/:$/.test(part)) {
        if (p.childNodes.length) p.append(d.createElement('br'));
        const b = d.createElement('strong');
        b.textContent = part;
        p.append(b);
      } else p.append(`${all[i - 1] === 'Publish date:' ? '\u00a0' : ' '}${part.trim()}`); // stryker.com: "Publish date:&nbsp;March 2, 2026"
    });
    title.after(p);
    byline.remove();
  }
  // Key Resources: the heading over a 50/50 row of the brochure (its image, no link on the
  // source) and the education video, each with its bold title (curated CTAs)
  const key = find(m, 'h3', 'Key Resources');
  const video = blockTable(m, 'video');
  const brochureCaption = find(m, 'p', 'mild® patient brochure');
  const videoCaption = find(m, 'p', 'mild® patient education video');
  if (key && video && brochureCaption && videoCaption) {
    const videoLink = video.querySelector('a');
    const brochure = d.createElement('a');
    brochure.href = APP_BROCHURE;
    brochure.textContent = 'mild® patient brochure';
    // the gold LEARN MORE button under the brochure title (stryker.com a.btn-gold without a
    // link, which the import drops): a Bold + Italic link, its target the button text, as
    // authored in DA on "Identifying and educating mild patients"
    const learnMore = d.createElement('a');
    learnMore.setAttribute('href', 'LEARN MORE');
    learnMore.textContent = 'LEARN MORE';
    const em = d.createElement('em');
    const b = d.createElement('strong');
    b.append(learnMore);
    em.append(b);
    key.after(WebImporter.Blocks.createBlock(d, { name: 'Columns (columns-50-50)', cells: [[[para(brochure), brochureCaption, para(em)], [para(videoLink), videoCaption]]] }));
    video.remove();
  }
  appBlogSections(m, d, plan);
  // every bold of the text is Humanist bold on the source, also a label opening a paragraph,
  // which the template sets in Futura: the text sections are `bold-body`
  [...m.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => {
    const row = [...t.querySelectorAll('tr')].find((tr) => txt(tr.cells[0]).toLowerCase() === 'style');
    const v = row ? txt(row.cells[1]).split(',').map((x) => x.trim()).filter(Boolean) : [];
    if (v.some((x) => /^p-1(-\d+)?$/.test(x)) && !v.includes('bold-body')) row.cells[1].textContent = [...v, 'bold-body'].join(', ');
  });
}

const CORRECTIONS = {
  // text-only news pages (import-text-only.js): the edits authors made in DA after the
  // import, so a re-import gives the reviewed page; `tags` is the DA metadata row
  // stryker-announces-definitive-agreement-to-acquire-artelon--inc--
  'https://www.stryker.com/us/en/about/news/2024/stryker-announces-definitive-agreement-to-acquire-artelon--inc--.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news");
    },
  ],
  // stryker-completes-acquisition-of-vertos-medical-inc-expanding-interventional-pain-management-solutions
  'https://www.stryker.com/us/en/about/news/2024/stryker-completes-acquisition-of-vertos-medical-inc-expanding-interventional-pain-management-solutions.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
    },
  ],
  // stryker-completes-acquisition-of-care-ai
  'https://www.stryker.com/us/en/about/news/2024/stryker-completes-acquisition-of-care-ai.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
    },
  ],
  // stryker-joins-atrium-health-affiliate-ircad-north-america--to-ad
  'https://www.stryker.com/us/en/about/news/2024/stryker-joins-atrium-health-affiliate-ircad-north-america--to-ad.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
    },
  ],
  // stryker-completes-acquisition-of-nico-corporation--expanding-min
  'https://www.stryker.com/us/en/about/news/2024/stryker-completes-acquisition-of-nico-corporation--expanding-min.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
    },
  ],
  // stryker-completes-acquisition-of-molli-surgical
  'https://www.stryker.com/us/en/about/news/2024/stryker-completes-acquisition-of-molli-surgical.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
    },
  ],
  // stryker-completes-acquisition-of-artelon-inc
  'https://www.stryker.com/us/en/about/news/2024/stryker-completes-acquisition-of-artelon-inc.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/corporatenews");
    },
  ],
  // stryker-completes-acquisition-of-serf-sas
  'https://www.stryker.com/us/en/about/news/2024/stryker-completes-acquisition-of-serf-sas.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      style(m, d, find(m, 'p', 'Forward-looking statements'), null);
      ['About Menix', 'About SERF SAS', 'Media contact'].forEach((label) => joinLabel(m, d, label));
    },
  ],
  // stryker-expands-foot---ankle-portfolio-with-specialized-offering
  'https://www.stryker.com/us/en/about/news/2024/stryker-expands-foot---ankle-portfolio-with-specialized-offering.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      retag(m, d, find(m, 'h4', 'The company to feature new products'), 'h3');
    },
  ],
  // stryker-expands-prophecy-surgical-planning-system-to-include-the
  'https://www.stryker.com/us/en/about/news/2024/stryker-expands-prophecy-surgical-planning-system-to-include-the.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      boldAll(m, d, find(m, 'p', 'References:'));
    },
  ],
  // stryker-unveils-mako-total-knee-2-0-at-the-aaos-2023-annual-meet
  'https://www.stryker.com/us/en/about/news/2023/stryker-unveils-mako-total-knee-2-0-at-the-aaos-2023-annual-meet.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      subtitle(m, d, find(m, 'p', 'Next advancement of Mako SmartRobotics'), { em: true });
      const about = find(m, 'p', 'About Stryker');
      breakBefore(m, d, about, 'separator');
      if (about && about.lastChild?.nodeName !== 'BR') about.append(d.createElement('br'));
      brBeforeLabel(find(m, 'p', 'Media contact'));
    },
  ],
  // stryker-s-pangea-systems-receive-fda-clearance
  'https://www.stryker.com/us/en/about/news/2023/stryker-s-pangea-systems-receive-fda-clearance.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/corporatenews");
      subtitle(m, d, find(m, 'h2', 'Pangea to offer'));
    },
  ],
  // stryker-receives-fda-clearance-for-q-guidance-system-for-spine-a
  'https://www.stryker.com/us/en/about/news/2022/stryker-receives-fda-clearance-for-q-guidance-system-for-spine-a.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      subtitle(m, d, find(m, 'p', 'Innovative planning and intraoperative'));
      ['About Stryker', 'Media contact'].forEach((label) => joinLabel(m, d, label));
      style(m, d, find(m, 'p', 'About Stryker'), 'separator');
      style(m, d, find(m, 'p', 'Media contact'), 'separator');
    },
  ],
  // 2022-ana-innovation-award-winners-address-gaps-in-health-equity-
  'https://www.stryker.com/us/en/about/news/2022/2022-ana-innovation-award-winners-address-gaps-in-health-equity-.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news");
    },
  ],
  // stryker-announces-first-patient-case-using--new-tornier-perform-
  'https://www.stryker.com/us/en/about/news/2022/stryker-announces-first-patient-case-using--new-tornier-perform-.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news/product-bulletins, stryker:content-type/news, stryker:content-type/news/events, stryker:content-type/news/in-the-news");
      breakAfter(m, d, find(m, 'p', 'Case to be Presented at 2022'));
    },
  ],
  // stryker-donates-to-k9s-for-warriors-to-conclude-2022-minor-leagu
  'https://www.stryker.com/us/en/about/news/2022/stryker-donates-to-k9s-for-warriors-to-conclude-2022-minor-leagu.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news");
      subtitle(m, d, find(m, 'h4', 'This season, the Official SmartRobotics'), { split: false });
      breakBefore(m, d, find(m, 'p', 'About Stryker'), 'separator');
    },
  ],
  // stryker-launches--free-your-feet--campaign-to-raise-awareness-ab
  'https://www.stryker.com/us/en/about/news/2022/stryker-launches--free-your-feet--campaign-to-raise-awareness-ab.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news");
      const more = find(m, 'p', 'More information about the campaign');
      mergeWithPrevious(m, more);
      joinParagraph(d, more, 2);
      style(m, d, find(m, 'p', 'About Stryker'), 'separator');
    },
  ],
  // stryker-launches-prostep--mica-solo-guide--to-simplify-minimally
  'https://www.stryker.com/us/en/about/news/2022/stryker-launches-prostep--mica-solo-guide--to-simplify-minimally.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/product-bulletins, stryker:content-type/news/events, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
    },
  ],
  // stryker-to-showcase-innovative-portfolio-of-spine-solutions--at-
  'https://www.stryker.com/us/en/about/news/2022/stryker-to-showcase-innovative-portfolio-of-spine-solutions--at-.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      subtitle(m, d, find(m, 'p', 'Newly Launched Q Guidance System'), { em: true });
      mergeWithPrevious(m, find(m, 'p', 'QGS-MM-2_3426'));
      style(m, d, find(m, 'p', 'References:'), 'separator, disclaimer');
    },
  ],
  // stryker-launches-insignia--femoral-hip-stem-at-the-american-acad
  'https://www.stryker.com/us/en/about/news/2022/stryker-launches-insignia--femoral-hip-stem-at-the-american-acad.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/product-bulletins, stryker:content-type/news/events, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
      subtitle(m, d, find(m, 'p', 'Engineered to optimize fit and function'));
      joinLabel(m, d, 'About Stryker');
      style(m, d, find(m, 'p', 'About Stryker'), 'separator');
    },
  ],
  // stryker-enters-national-partnership-with-minor-league-baseball-t
  'https://www.stryker.com/us/en/about/news/2021/stryker-enters-national-partnership-with-minor-league-baseball-t.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
      const label = [...m.querySelectorAll('p > strong')].find((s) => txt(s) === 'The Nation Emerges from COVID-19');
      if (label && nextOf(label)?.nodeName === 'BR' && nextOf(nextOf(label))?.nodeName !== 'BR') label.after(d.createElement('br'));
    },
  ],
  // stryker-introduces-market-leading-tornier-shoulder-arthroplasty-
  'https://www.stryker.com/us/en/about/news/2021/stryker-introduces-market-leading-tornier-shoulder-arthroplasty-.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news/product-bulletins, stryker:content-type/news, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
      // the source's bold place and separately styled dash: the place bold, then ' — ' in the copy
      const date = [...m.querySelectorAll('p > strong, p > b')].find((s) => /^MAHWAH, N\.J\.—?$/.test(txt(s)));
      if (date) {
        const dash = nextOf(date);
        if (dash && dash.nodeType === 1 && txt(dash) === '—') dash.remove();
        if (txt(date).endsWith('—')) date.textContent = 'MAHWAH, N.J.';
        const rest = nextOf(date);
        if (rest && rest.nodeType === 3 && !rest.textContent.startsWith(' — ')) rest.textContent = ` — ${rest.textContent.replace(/^[\s—]+/, '')}`;
      }
      breakBefore(m, d, find(m, 'p', 'Media Contacts'), null);
    },
  ],
  // stryker-expands-its-mako-smartrobotics-footprint-to-reach-more-v
  'https://www.stryker.com/us/en/about/news/2021/stryker-expands-its-mako-smartrobotics-footprint-to-reach-more-v.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news/product-bulletins, stryker:content-type/news, stryker:content-type/news/in-the-news");
      breakAfter(m, d, find(m, 'p', 'Stryker continues to work with United'), { keepStyle: true });
      const label = [...m.querySelectorAll('p > strong')].find((s) => txt(s) === 'About Stryker');
      if (label && nextOf(label)?.nodeName === 'BR' && nextOf(nextOf(label))?.nodeName === 'BR') nextOf(label).remove();
    },
  ],
  // awareness-campaign-launched-to-support-world-restart-a-heart-day
  'https://www.stryker.com/us/en/about/news/2020/awareness-campaign-launched-to-support-world-restart-a-heart-day.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news");
      noTheme(m);
      footnotesToList(m, d, find(m, 'p', '1. Cardiovascular diseases (CVDs)'));
    },
  ],
  // stryker-releases-emergency-relief-bed
  'https://www.stryker.com/us/en/about/news/2020/stryker-releases-emergency-relief-bed.html': [
    (m, d) => {
      tags(m, "stryker:Stryker-SEO-Tags/covid19, stryker:content-type/news, stryker:Stryker-SEO-Tags/coronavirus, stryker:Stryker-SEO-Tags/covid-19, stryker:content-type/news/product-bulletins, stryker:content-type/corporatenews, stryker:content-type/news/covid-19");
      const place = find(m, 'h5', 'Kalamazoo, MI, USA');
      if (place) { const p = d.createElement('p'); const b = d.createElement('strong'); b.append(...place.childNodes); p.append(b); place.replaceWith(p); }
      const h1 = m.querySelector('h1');
      if (h1 && !h1.querySelector('strong')) boldAll(m, d, h1);
      style(m, d, h1, null);
      retag(m, d, find(m, 'h4', 'Company aims to manufacture'), 'h3');
      ['About Stryker', 'Media contact'].forEach((label) => joinLabel(m, d, label));
      breakBefore(m, d, find(m, 'p', 'About Stryker'), 'separator');
      breakBefore(m, d, find(m, 'p', 'Media contact'), null);
    },
  ],
  // stryker-completes-acquisition-of-wright-medical
  'https://www.stryker.com/us/en/about/news/2020/stryker-completes-acquisition-of-wright-medical.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/ir, stryker:content-type/corporatenews");
      noTheme(m);
    },
  ],
  // stryker-joins-leading-executives-and-employers-in-forming-oneten
  'https://www.stryker.com/us/en/about/news/2020/stryker-joins-leading-executives-and-employers-in-forming-oneten.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews, stryker:content-type/news/diversity-equity-inclusion");
      noTheme(m);
      const sub = find(m, 'p', 'OneTen will create one million jobs');
      style(m, d, sub, null);
      subtitle(m, d, sub);
    },
  ],
  // urgent-11-vulnerabilities---wind-river-vxworks-
  'https://www.stryker.com/us/en/about/governance/cyber-security/product-security/urgent-11-vulnerabilities---wind-river-vxworks-.html': [
    (m, d) => {
      noTheme(m);
      m.querySelectorAll('a[href="https://www.us-cert.gov/ics/advisories/icsa-19-211-01"]').forEach((a) => {
        const u = a.querySelector('u') || a;
        if (txt(u) === 'https://www.us-cert.gov/ics/advisories/icsa-19-211-01') u.textContent = u.textContent.toUpperCase();
      });
    },
  ],
  // microsoft-windows-rdp-vulnerability--cve-2019-0708--bulletin
  'https://www.stryker.com/us/en/about/governance/cyber-security/product-security/microsoft-windows-rdp-vulnerability--cve-2019-0708--bulletin.html': [
    (m, d) => {
      noTheme(m);
      newTab(m, ['https://portal.msrc.microsoft.com/en-US/security-guidance/advisory/CVE-2019-0708', 'https://support.microsoft.com/en-us/help/4500705/customer-guidance-for-cve-2019-0708']);
    },
  ],
  // ripple20-treck-tcp-ip-stack-vulnerabilities-icsa-20-168-01
  'https://www.stryker.com/us/en/about/governance/cyber-security/product-security/ripple20-treck-tcp-ip-stack-vulnerabilities-icsa-20-168-01.html': [
    (m, d) => {
      noTheme(m);
      newTab(m, ['https://us-cert.cisa.gov/ics/advisories/icsa-20-168-01']);
    },
  ],
  // -sweyntooth--ble-vulnerabilities--icsa--20-063-01-
  'https://www.stryker.com/us/en/about/governance/cyber-security/product-security/-sweyntooth--ble-vulnerabilities--icsa--20-063-01-.html': [
    (m, d) => {
      noTheme(m);
      newTab(m, ['https://us-cert.cisa.gov/ics/alerts/ics-alert-20-063-01']);
    },
  ],
  // vocera-report-server-vulnerabilities--cve-2022-46898--cve-2022-4
  'https://www.stryker.com/us/en/about/governance/cyber-security/product-security/vocera-report-server-vulnerabilities--cve-2022-46898--cve-2022-4.html': [
    (m, d) => {
      noTheme(m);
      boldPerLine([...m.querySelectorAll('p > strong')].find((s) => txt(s).startsWith('CVE-2022-46898 Arbitrary File Upload')), d);
      newTab(m, ['https://support.vocera.com/s/contactsupport', ...['46898', '46899', '46900', '46901', '46902'].map((n) => `https://cve.report/CVE-2022-${n}`)]);
    },
  ],

  // text-only pages, second set: the DA `tags` row and external links in a new tab
  // apache--log4j--open-source-logging-library
  'https://www.stryker.com/us/en/about/governance/cyber-security/product-security/apache--log4j--open-source-logging-library.html': [
    (m, d) => {
      newTabExternal(m);
    },
  ],
  // microsoft-print-spooler-vulnerabilities--cve-2021-34527-and-cve-
  'https://www.stryker.com/us/en/about/governance/cyber-security/product-security/microsoft-print-spooler-vulnerabilities--cve-2021-34527-and-cve-.html': [
    (m, d) => {
      newTabExternal(m);
    },
  ],
  // stryker-responds-to-krack-vulnerability-for-ibed-wireless-enable
  'https://www.stryker.com/us/en/about/governance/cyber-security/product-security/stryker-responds-to-krack-vulnerability-for-ibed-wireless-enable.html': [
    (m, d) => {
      newTabExternal(m);
    },
  ],
  // wannacry-vulnerability
  'https://www.stryker.com/us/en/about/governance/cyber-security/product-security/wannacry-vulnerability.html': [
    (m, d) => {
      newTabExternal(m);
    },
  ],
  // kevin-lobo-shares-leadership-strategies-with-medical-design---ou
  'https://www.stryker.com/us/en/about/news/2021/kevin-lobo-shares-leadership-strategies-with-medical-design---ou.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      newTabExternal(m);
    },
  ],
  // stryker-announced-as-new-partner-for-the-ana-innovation-awards
  'https://www.stryker.com/us/en/about/news/2021/stryker-announced-as-new-partner-for-the-ana-innovation-awards.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news");
      newTabExternal(m);
    },
  ],
  // stryker-sponsors-pga-2021-world-golf-championships-fedex-st--jud
  'https://www.stryker.com/us/en/about/news/2021/stryker-sponsors-pga-2021-world-golf-championships-fedex-st--jud.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/events");
      newTabExternal(m);
    },
  ],
  // stryker-to-showcase-new--combined-foot-and-ankle-portfolio-at--2
  'https://www.stryker.com/us/en/about/news/2021/stryker-to-showcase-new--combined-foot-and-ankle-portfolio-at--2.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/product-bulletins, stryker:content-type/news/events, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
      newTabExternal(m);
    },
  ],
  // cms-grants-outpatient-facility-code-for-insertion-of-stryker-s-i
  'https://www.stryker.com/us/en/about/news/2022/cms-grants-outpatient-facility-code-for-insertion-of-stryker-s-i.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews, stryker:content-type/news/product-bulletins");
      retag(m, d, find(m, 'p', 'The new code enables greater access'), 'h3');
      ['About the decision', 'About Stryker', 'Media contact'].forEach((label) => joinLabel(m, d, label));
      ['About the decision', 'About Stryker', 'Media contact'].forEach((label) => style(m, d, find(m, 'p', label), 'separator'));
      newTabExternal(m);
    },
  ],
  // stryker-completes-acquisition-of-vocera-communications
  'https://www.stryker.com/us/en/about/news/2022/stryker-completes-acquisition-of-vocera-communications.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/ir, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
      newTabExternal(m);
    },
  ],
  // stryker-works-with-red-cross-to-direct-resources-to-humanitarian
  'https://www.stryker.com/us/en/about/news/2022/stryker-works-with-red-cross-to-direct-resources-to-humanitarian.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      newTabExternal(m);
    },
  ],
  // vocera--now-part-of-stryker--introduces-latest-evolution-in-hand
  'https://www.stryker.com/us/en/about/news/2022/vocera--now-part-of-stryker--introduces-latest-evolution-in-hand.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news/product-bulletins, stryker:content-type/news, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
      retag(m, d, find(m, 'p', 'New Minibadge expands intuitive mobile'), 'h4');
      newTabExternal(m);
    },
  ],
  // Cigna-Coverage-Policy-Update-ClariFix
  'https://www.stryker.com/us/en/ent/news/Cigna-Coverage-Policy-Update-ClariFix.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news");
      joinLabel(m, d, 'About Stryker');
      style(m, d, find(m, 'p', 'About Stryker'), null);
      newTabExternal(m);
    },
  ],
  // stryker-announces-creation-new-nasal-valve-collapse-1CD-10-CM-codes
  'https://www.stryker.com/us/en/ent/news/stryker-announces-creation-new-nasal-valve-collapse-1CD-10-CM-codes.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news");
      style(m, d, find(m, 'p', 'Effective October 1, 2024'), null);
      newTabExternal(m);
    },
  ],
  // stryker-announces-creation-of-new-category-1-cpt-codes-for-repor
  'https://www.stryker.com/us/en/ent/news/stryker-announces-creation-of-new-category-1-cpt-codes-for-repor.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/ent/clinical-information");
      joinLabel(m, d, 'About Stryker');
      joinLines(m, d, 'Media contact', 3);
      style(m, d, find(m, 'p', 'About Stryker'), 'separator');
      newTabExternal(m);
    },
  ],
  // united-healthcare-medicare-advantage-policy-update-for-clarifix-
  'https://www.stryker.com/us/en/ent/news/united-healthcare-medicare-advantage-policy-update-for-clarifix-.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news");
      newTabExternal(m);
    },
  ],
  // i-thought-op-knees-were-approved-by-medicare--why-arent-they-in-
  'https://www.stryker.com/us/en/joint-replacement/sps-blog/2018/i-thought-op-knees-were-approved-by-medicare--why-arent-they-in-.html': [
    (m, d) => {
      unwrapSubSup(m);
      mergeWithPrevious(m, find(m, 'p', 'While there is not (yet)'));
      dropTextTag(m, d, 'color-teal');
      const back = [...m.querySelectorAll('p')].find((p) => txt(p) === 'BACK');
      underlineLinks(back, d);
      style(m, d, back, null);
      newTabExternal(m);
    },
  ],
  // update-from-cms--what-to-expect-may--september-2018
  'https://www.stryker.com/us/en/joint-replacement/sps-blog/2018/update-from-cms--what-to-expect-may--september-2018.html': [
    (m, d) => {
      style(m, d, find(m, 'p', 'On April 24th, CMS provided'), null);
      const close = find(m, 'p', 'Every episode is an opportunity');
      if (close) {
        const h5 = d.createElement('h5');
        const first = d.createElement('strong');
        first.textContent = 'Every episode is an opportunity to do what is best for your patients.';
        const em = d.createElement('em');
        const second = d.createElement('strong');
        second.textContent = 'We have your back.';
        em.append(second);
        h5.append(first, em);
        close.replaceWith(h5);
      }
      dropTextTag(m, d, 'color-teal');
      const back = [...m.querySelectorAll('p')].find((p) => txt(p) === 'GO BACK');
      underlineLinks(back, d);
      style(m, d, back, null);
      newTabExternal(m);
    },
  ],
  // will-your-practice-qualify-for-mips-exemption-under-bpci-advance
  'https://www.stryker.com/us/en/joint-replacement/sps-blog/2018/will-your-practice-qualify-for-mips-exemption-under-bpci-advance.html': [
    (m, d) => {
      style(m, d, find(m, 'p', 'Many orthopedic physician groups'), null);
      dropTextTag(m, d, 'color-teal');
      const back = [...m.querySelectorAll('p')].find((p) => txt(p) === 'BACK');
      underlineLinks(back, d);
      style(m, d, back, null);
      newTabExternal(m);
    },
  ],

  // news-detail `basic` pages (text and lead image, import-news-detail.js): the DA `tags`
  // row and ™ / ® as superscript
  // stryker-expands-mako-robotics-portfolio
  'https://www.stryker.com/us/en/about/news/2026/stryker-expands-mako-robotics-portfolio.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      superscript(m, d);
    },
  ],
  // stryker-showcases-continued-innovation-across-orthopaedics-at-aaos-2026-annual-meeting
  'https://www.stryker.com/us/en/about/news/2026/stryker-showcases-continued-innovation-across-orthopaedics-at-aaos-2026-annual-meeting.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      superscript(m, d);
    },
  ],
  // stryker-launches-surpass-elite-flow-diverter
  'https://www.stryker.com/us/en/about/news/2025/stryker-launches-surpass-elite-flow-diverter.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      superscript(m, d);
    },
  ],
  // stryker-unveils-oculan-lighting-platform
  'https://www.stryker.com/us/en/about/news/2024/stryker-unveils-oculan-lighting-platform.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      superscript(m, d);
    },
  ],
  // stryker-launches-prostep--mis-lapidus--a-new-minimally-invasive-
  'https://www.stryker.com/us/en/about/news/2023/stryker-launches-prostep--mis-lapidus--a-new-minimally-invasive-.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news");
      dropLeadingSpacer(m);
      style(m, d, m.querySelector('h1'), null);
      subtitle(m, d, find(m, 'p', 'Stryker’s PROstep MIS portfolio will be'), { em: true });
      splitAtFirstBreak(d, [...m.querySelectorAll('p')].find((p) => txt(p).startsWith('References: 1.')));
      style(m, d, find(m, 'p', 'A surgeon must always rely'), 'separator,disclaimer');
      superscript(m, d);
    },
  ],
  // stryker-announces-definitive-agreement-to-acquire-vocera-communi
  'https://www.stryker.com/us/en/about/news/2022/stryker-announces-definitive-agreement-to-acquire-vocera-communi.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/ir, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
      superscript(m, d);
    },
  ],

  // news-detail `basic` pages, second set (import-news-detail.js; SurgiCount: import-news-xf.js)
  // stryker-launches-the-connected-power-pro-2-powered-ambulance-cot
  'https://www.stryker.com/us/en/about/news/2022/stryker-launches-the-connected-power-pro-2-powered-ambulance-cot.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news/product-bulletins, stryker:content-type/news, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
      superscript(m, d);
    },
  ],
  // stryker-strengthens-its-r-d-capabilities-with-advanced-global-te
  'https://www.stryker.com/us/en/about/news/2022/stryker-strengthens-its-r-d-capabilities-with-advanced-global-te.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      subtitle(m, d, find(m, 'p', 'New center to help accelerate'));
      joinLabel(m, d, 'About Stryker');
      style(m, d, find(m, 'p', 'About Stryker'), 'separator');
      ['Stryker:', 'SPAG:'].forEach((label) => joinLabel(m, d, label));
      mergeWithPrevious(m, find(m, 'p', 'SPAG:'));
      style(m, d, find(m, 'p', 'Media contact'), 'separator');
      superscript(m, d);
    },
  ],
  // stryker-launches-next-generation-of-surgicount--to-help-improve-
  'https://www.stryker.com/us/en/about/news/2024/stryker-launches-next-generation-of-surgicount--to-help-improve-.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      // news-detail-xf page on the `basic` theme in DA (the XF script has no representative groups)
      m.setAttribute('data-meta-theme', 'basic');
      const h1 = m.querySelector('h1');
      dropSpacerAfter(m, h1);
      // the body's image row is the shared fragment in DA
      const cols = blockTable(m, 'columns');
      if (cols) {
        const a = d.createElement('a');
        a.href = '/us/en/fragments/stryker/corporate/en/about/news/2024/stryker-launches-next-generation-of-surgicount-to-help-improve';
        a.textContent = a.getAttribute('href');
        cols.replaceWith(WebImporter.Blocks.createBlock(d, { name: 'Fragment', cells: [[a]] }));
      }
      spacerBefore(m, d, m.querySelector('ol'), 'spacer, small');
      superscript(m, d);
    },
  ],
  // stryker-names-spencer-stiles-president-and-chief-operating-officer
  'https://www.stryker.com/us/en/about/news/2025/stryker-names-spencer-stiles-president-and-chief-operating-officer.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      const h1 = m.querySelector('h1');
      style(m, d, h1, null);
      breakAfter(m, d, h1);
      breakAfter(m, d, m.querySelector('h2'));
      const logo = [...m.querySelectorAll('p')].find((p) => txt(p) === 'stryker_logo2015_left');
      breakAfter(m, d, logo);
      spacerBefore(m, d, find(m, 'p', 'PORTAGE, Mich., USA – Dec. 4'), 'spacer, small');
      socialShareAfter(m, d, find(m, 'p', 'About Stryker'));
      superscript(m, d);
    },
  ],
  // stryker-cmr-surgical-announce-strategic-alliance-advance-robotic-assisted-surgery
  'https://www.stryker.com/us/en/about/news/2026/stryker-cmr-surgical-announce-strategic-alliance-advance-robotic-assisted-surgery.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      const lead = find(m, 'p', 'Strategic alliance combines CMR');
      style(m, d, lead, null);
      breakAfter(m, d, lead);
      underlineBold(m, d, ['Strategic alliance combines CMR', 'For investor inquiries for Stryker:', 'For media inquiries for Stryker:', 'For investor and media inquiries for CMR Surgical:']);
      superscript(m, d);
    },
  ],
  // stryker-partners-professional-golfer-shane-lowry-caregiver-journey
  'https://www.stryker.com/us/en/about/news/2026/stryker-partners-professional-golfer-shane-lowry-caregiver-journey.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      socialShareAfter(m, d, find(m, 'p', 'About Stryker'));
      superscript(m, d);
    },
  ],
  // stryker-launches-new-gamma4-hip-fracture-nailing-system
  'https://www.stryker.com/us/en/about/news/2022/stryker-launches-new-gamma4-hip-fracture-nailing-system.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      dropSpacerAfter(m, m.querySelector('h1'));
      const sub = find(m, 'p', 'New System to Strengthen the Gamma');
      breakAfter(m, d, sub);
      style(m, d, sub, 'p-1-25');
      const media = find(m, 'p', 'Media contact');
      breakBefore(m, d, media, null);
      spacerBefore(m, d, media, 'spacer');
      spacerBefore(m, d, find(m, 'p', 'References'), 'spacer, small');
      superscript(m, d);
    },
  ],
  // stryker-launches-q-guidance-system-with-spine-guidance-software
  'https://www.stryker.com/us/en/about/news/2022/stryker-launches-q-guidance-system-with-spine-guidance-software.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      const sub = find(m, 'p', 'First spine navigation software');
      breakAfter(m, d, sub);
      style(m, d, sub, 'p-1-25');
      const about = find(m, 'p', 'About Stryker');
      breakBefore(m, d, about, null);
      spacerBefore(m, d, about, 'spacer');
      const media = find(m, 'p', 'Media contact');
      breakBefore(m, d, media, null);
      spacerBefore(m, d, media, 'spacer, small');
      spacerBefore(m, d, find(m, 'p', 'References:'), 'spacer, small');
      superscript(m, d);
    },
  ],
  // stryker-launches-steri-shield-8-personal-protection-system
  'https://www.stryker.com/us/en/about/news/2025/stryker-launches-steri-shield-8-personal-protection-system.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      const note = find(m, 'p', '*Stryker internal data');
      spacerBefore(m, d, note, 'spacer, small');
      style(m, d, note, 'disclaimer, join');
      superscript(m, d);
    },
  ],
  // stryker-launches-industry-s-first-completely-wireless-hospital-b
  'https://www.stryker.com/us/en/about/news/2020/stryker-launches-industry-s-first-completely-wireless-hospital-b.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news/product-bulletins, stryker:content-type/news, stryker:content-type/corporatenews");
      const img = [...m.querySelectorAll('p, a')].find((el) => txt(el) === 'IsoTour bed');
      spacerBefore(m, d, img, 'spacer');
      style(m, d, img, 'col-8');
      style(m, d, find(m, 'p', 'ProCuity Bed Series designed'), 'col-8');
      style(m, d, find(m, 'p', 'Specific key features of ProCuity'), 'separator, col-8');
      dropEmptyLastCells(m, 'columns');
      ['About Stryker', 'Media contact'].forEach((label) => joinLabel(m, d, label));
      style(m, d, find(m, 'p', 'About Stryker'), null);
      style(m, d, find(m, 'p', 'Media contact'), null);
      const refs = m.querySelector('ol');
      stripListNumbers(m, refs);
      style(m, d, refs, 'disclaimer');
      superscript(m, d);
    },
  ],
  // a-clearer-vision-of-surgery-stryker-releases-its-next-generation-of-advanced-surgical-cameras
  'https://www.stryker.com/us/en/about/news/2023/a-clearer-vision-of-surgery-stryker-releases-its-next-generation-of-advanced-surgical-cameras.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
      spacerBefore(m, d, [...m.querySelectorAll('p, a')].find((el) => txt(el) === '1788 Camera hero'), 'spacer');
      breakAfter(m, d, m.querySelector('h2'));
      breakBefore(m, d, blockTable(m, 'video'), null);
      const media = find(m, 'p', 'Media contacts');
      breakBefore(m, d, media, null);
      spacerBefore(m, d, media, 'spacer, small');
      spacerBefore(m, d, m.querySelector('ol'), 'spacer');
      superscript(m, d);
    },
  ],
  // stryker-receives-fda-clearance-for-optablate-bvn-ablation-system
  'https://www.stryker.com/us/en/about/news/2025/stryker-receives-fda-clearance-for-optablate-bvn-ablation-system.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
      const body = find(m, 'p', 'PORTAGE, Mich., USA');
      spacerBefore(m, d, body, 'spacer, small');
      // the image and the key features are a 50/50 Columns block in DA; the image keeps the
      // source's grey frame (img.bor-gray): `image-border-gray`
      const img = [...m.querySelectorAll('p')].find((p) => txt(p) === 'OptaBlate-BVN-ablation-vertebral-body');
      const key = find(m, 'p', 'Key features of the system include');
      if (img && key && !blockTable(m, 'columns')) {
        const rest = sectionOf(m, key).filter((n) => !isSectionMetadata(n));
        sectionOf(m, key).filter(isSectionMetadata).forEach((t) => t.remove());
        const hr = rest[0].previousElementSibling;
        const table = WebImporter.Blocks.createBlock(d, { name: 'Columns (columns-50-50, image-border-gray)', cells: [[[img], rest]] });
        hr.after(table);
      }
      style(m, d, body, 'join');
      const notes = find(m, 'p', '*Chronic low back pain');
      const refs = [...m.querySelectorAll('p')].find((p) => txt(p) === 'References');
      breakBefore(m, d, refs, 'disclaimer, bold-body');
      style(m, d, notes, null);
      breakBefore(m, d, notes, null);
      spacerBefore(m, d, notes, 'spacer, small');
      spacerBefore(m, d, refs, 'spacer, small');
      superscript(m, d);
    },
  ],
  // stryker-s-neuroform-atlas--stent-system-granted-an-expanded-indi
  'https://www.stryker.com/us/en/about/news/2020/stryker-s-neuroform-atlas--stent-system-granted-an-expanded-indi.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news/product-bulletins, stryker:content-type/news, stryker:content-type/corporatenews");
      dropLeadingSpacer(m);
      const h1 = m.querySelector('h1');
      style(m, d, h1, null);
      const img = [...m.querySelectorAll('p')].find((p) => /atlas-1/.test(p.innerHTML) && p.querySelector('a'));
      breakAfter(m, d, img, { keepStyle: true });
      spacerBefore(m, d, m.querySelector('ol'), 'spacer, small');
      superscript(m, d);
    },
  ],

  // single news-detail pages
  // nurses-in-the-or
  'https://www.stryker.com/us/en/surgical-technologies/news/nurses-in-the-or.html': [
    (m, d) => {
      // no `join` (as in DA)
      [...m.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => t.querySelectorAll('td').forEach((td) => { const v = txt(td).split(',').map((x) => x.trim()); if (v.includes('join')) { const rest = v.filter((x) => x !== 'join'); if (rest.length) td.textContent = rest.join(', '); else t.remove(); } }));
      tags(m, "stryker:business-unit/surgical_technologies, stryker:content-type/news");
      // as in DA: a spacer section above the title, the article in 8 columns (`col-8`) from the quote down
      const lead = WebImporter.Blocks.createBlock(d, { name: 'Section Metadata', cells: { style: 'spacer' } }); m.prepend(lead, d.createElement('hr'));
      style(m, d, find(m, 'p', '“Together, we can make surgical smoke'), 'p-1-5, col-8');
      style(m, d, blockTable(m, 'video'), 'col-8');
      style(m, d, find(m, 'p', 'Take the first step toward a smoke-free OR'), 'p-1-5, col-8');
      style(m, d, find(m, 'p', 'Knowing that the journey to a smoke-free'), 'col-8');
      style(m, d, blockTable(m, 'marketo form'), 'col-8');
      style(m, d, find(m, 'p', 'Back to trending topics'), 'col-8');
      m.setAttribute('data-meta-theme', 'full-width');
    },
  ],
  // protect-your-patients-and-your-or-staff
  'https://www.stryker.com/us/en/surgical-technologies/news/protect-your-patients-and-your-or-staff.html': [
    (m, d) => {
      // the title and small print full width, as on stryker.com (and in DA)
      m.setAttribute('data-meta-theme', 'full-width');
      tags(m, "stryker:business-unit/surgical_technologies, stryker:content-type/news");
      // as in DA: a spacer section above the title; the title `ps-0`, the campaign line a Heading 1 of its own (`h1-0-8`); small print `disclaimer`
      const lead = WebImporter.Blocks.createBlock(d, { name: 'Section Metadata', cells: { style: 'spacer' } }); m.prepend(lead, d.createElement('hr'));
      const campaign = [...m.querySelectorAll('h2')].find((h) => txt(h).startsWith('Stryker’s Smoke-Free OR Campaign')); if (campaign) { breakBefore(m, d, campaign, null); style(m, d, m.querySelector('h1'), 'ps-0'); style(m, d, retag(m, d, campaign, 'h1'), 'h1-0-8'); }
      [...m.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => t.querySelectorAll('td').forEach((td) => { if (txt(td) === 'disclaimer, references-body-lines') td.textContent = 'disclaimer'; }));
    },
  ],
  // reduce-cauti-icu-primafit
  'https://www.stryker.com/us/en/sage/news/2024/reduce-cauti-icu-primafit.html': [
    (m, d) => {
      // the body-l form page layout
      formPageBodyL(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2, stryker:business-unit/SAGE");
      // the reference as in DA: the label on its own line, the entry a numbered list
      inlineReferencesToList(m, d);
    },
  ],
  // surgical-site-infections-safety-savings
  'https://www.stryker.com/us/en/sage/news/2024/surgical-site-infections-safety-savings.html': [
    (m, d) => {
      // the body-l form page layout
      formPageBodyL(m, d, { references: true });
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage, stryker:content-type/news/sage/2, stryker:business-unit/SAGE");
      // the form section as in DA: `form-with-aside, bold-body`
      style(m, d, blockTable(m, 'marketo form'), 'form-with-aside, bold-body');
    },
  ],
  // successful-virtual-care-partnership-in-hospitals
  'https://www.stryker.com/us/en/smart-care/news/successful-virtual-care-partnership-in-hospitals.html': [
    (m, d) => {
      // the body-l form page layout
      formPageBodyL(m, d);
      // the banner as on stryker.com: the call to action on a line of its own, the box in 8 columns (`col-8`)
      const vBanner = [...m.querySelectorAll('h2')].find((h) => txt(h).startsWith('Interested in learning more?')); if (vBanner) { const em = vBanner.querySelector('em'); if (em && em.nextSibling?.nodeName !== 'BR') { if (em.nextSibling && em.nextSibling.nodeType === 3 && !em.nextSibling.textContent.trim()) em.nextSibling.remove(); em.after(d.createElement('br')); } style(m, d, vBanner, 'h2-1-5, col-8'); }
      tags(m, "stryker:content-type/news");
      // the footer links fragment as in DA (the body-copy one)
      m.querySelectorAll('a[href="/us/en/fragments/stryker/acute-care/en/business-unit/footer-links/master"]').forEach((a) => { a.href = '/us/en/fragments/stryker/acute-care/en/business-unit/footer-links/body-copy/master'; if (a.textContent.includes('/fragments/')) a.textContent = a.getAttribute('href'); });
    },
  ],
  // hospital-fall-prevention-with-smart-stretchers
  'https://www.stryker.com/us/en/acute-care/news/hospital-fall-prevention-with-smart-stretchers.html': [
    (m, d) => {
      // the body-l form page layout
      formPageBodyL(m, d, { references: true });
      tags(m, "stryker:content-type/news");
    },
  ],
  // hospital-acquired-infection-prevention-strategies
  'https://www.stryker.com/us/en/sage/news/2025/hospital-acquired-infection-prevention-strategies.html': [
    (m, d) => {
      // the body-l form page layout
      formPageBodyL(m, d, { references: true });
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage, stryker:content-type/news/sage/2, stryker:business-unit/SAGE");
    },
  ],
  // patient-skin-integrity-a-critical-factor-in-infection-prevention
  'https://www.stryker.com/us/en/sage/news/2025/patient-skin-integrity-a-critical-factor-in-infection-prevention.html': [
    (m, d) => {
      // the body-l form page layout
      formPageBodyL(m, d, { references: true });
      // the product teaser as in DA: a `cards-corp` (teaser, three-up) block, the image beside its text and Learn more link
      const cImg = m.querySelector('a[href*="Sage-CHG-Cloths-Thumbnail"]')?.closest('p'); const cText = find(m, 'p', 'Help address bacteria'); const cMore = [...m.querySelectorAll('p')].find((x) => txt(x) === 'Learn more'); if (cImg && cText && cMore) { [cImg, cText, cMore].forEach((el) => sectionOf(m, el).filter(isSectionMetadata).forEach((t) => t.remove())); const dup = cImg.nextElementSibling; if (dup && dup.tagName === 'P' && !dup.querySelector('strong') && dup.querySelector('a[href="/us/en/sage/products/sage-chg-cloths"]')) dup.remove(); mergeWithPrevious(m, cText); mergeWithPrevious(m, cMore); const block = WebImporter.Blocks.createBlock(d, { name: 'Cards Corp (teaser, three-up)', cells: [[cImg.querySelector('a'), [cText, cMore]]] }); cImg.replaceWith(block); }
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage, stryker:content-type/news/sage/2");
    },
  ],
  // survivor-jim-valenti (video story)
  'https://www.stryker.com/us/en/emergency-care/news/video/survivor-jim-valenti.html': [
    (m, d) => {
      // the title and small print full width, as the other survivor video stories
      m.setAttribute('data-meta-theme', 'full-width');
      // the body Heading 2 in Futura, as the Vernon Township FD article: Bold, not Italic (Egyptienne)
      [...m.querySelectorAll('h2')].filter((h) => txt(h) !== 'Related').forEach((h) => {
        h.querySelectorAll('em').forEach((em) => em.replaceWith(...em.childNodes));
        boldAll(m, d, h);
      });
    },
  ],
  // insights-into-imaging-review (APP blog): the layout as reviewed in DA (2026-11-05), its
  // styles as section styles and formatting (no text tags): the gold Futura headings Bold +
  // Italic in h2-1-25 / h3-1-25 sections, the Humanist bold lines in bold-body sections
  'https://www.stryker.com/us/en/interventional-spine/advanced-practice-providers/blogs/insights-into-imaging-review.html': [
    (m, d) => {
      m.setAttribute('data-meta-theme', 'full-width, app-blog');
      const p = (...nodes) => { const el = d.createElement('p'); el.append(...nodes); return el; };
      const bold = (text) => { const el = d.createElement('strong'); el.textContent = text; return el; };
      // the style values of the section holding `el`
      const styleOf = (el) => {
        const t = sectionOf(m, el).find(isSectionMetadata);
        const row = t && [...t.querySelectorAll('tr')].find((tr) => txt(tr.cells[0]).toLowerCase() === 'style');
        return row ? txt(row.cells[1]).split(',').map((x) => x.trim()).filter(Boolean) : [];
      };
      const removeSection = (el) => { const sec = sectionOf(m, el); const hr = sec[sec.length - 1].nextElementSibling; sec.forEach((n) => n.remove()); if (hr && hr.tagName === 'HR') hr.remove(); };
      // the title component: the "APP Guidance" kicker, the title and the byline (its labels
      // Humanist bold, 1.5em) in one section; the importer reads the byline as a second H1
      const byline = [...m.querySelectorAll('h1')].find((h) => txt(h).startsWith('Written by:'));
      const title = [...m.querySelectorAll('h1')].find((h) => h !== byline);
      if (byline && title) {
        const [who, when] = txt(byline).replace(/^Written by:\s*/, '').split(/\s*Publish date:\s*/);
        removeSection(byline);
        mergeWithPrevious(m, title);
        title.after(p(bold('Written by:'), ` ${who}`, d.createElement('br'), bold('Publish date:'), ` ${when}`));
        style(m, d, title, 'h1-1-25, h2-1-25, p-1-5');
      }
      // each step heading opens a text component of its own, below the source's empty section
      // title (a spacer); the text before it ends there
      const steps = [...m.querySelectorAll('h3')].filter((h) => /^(Getting started|\d\.)/.test(txt(h)));
      steps.forEach((h) => {
        const before = prevOf(topOf(m, h));
        if (before && before.tagName !== 'HR') {
          const value = styleOf(before).filter((x) => x !== 'h3-1-25').join(', ');
          breakBefore(m, d, h, 'p-1-25, h3-1-25');
          style(m, d, before, value || 'p-1-25');
        } else style(m, d, h, 'p-1-25, h3-1-25');
        spacerBefore(m, d, h, 'spacer');
      });
      // the photo credits sit under their image, in the image section
      [...m.querySelectorAll('p')].filter((x) => txt(x).startsWith('Photo Courtesy of')).forEach((x) => mergeWithPrevious(m, x));
      // the author note ends before "If you would like a mild® Quick Start…", a text component of its own
      const quickStart = find(m, 'p', 'If you would like a mild');
      if (quickStart && prevOf(quickStart) && prevOf(quickStart).tagName !== 'HR') { breakBefore(m, d, quickStart, 'p-1-25'); }
      // the source's white text boxes (.has-background.bg-white)
      const whiteBox = (el) => {
        const v = el ? styleOf(el) : [];
        if (el && !v.includes('bg-white')) style(m, d, el, [...v, 'bg-white'].join(', '));
      };
      ['My specific area of interest', 'In the small white area', 'By moving our image up', 'In the sagittal view', 'Here, the measurement clearly', 'An ideal mild', 'About James Lynch'].forEach((start) => {
        const el = find(m, 'p', start);
        whiteBox(el);
        // a bold label the importer splits off (`bold-body`) and its text (`join`): one box
        const sec = el && sectionOf(m, el);
        const hr = sec && sec[sec.length - 1].nextElementSibling;
        const next = hr && hr.tagName === 'HR' && hr.nextElementSibling;
        if (next && styleOf(next).includes('join')) whiteBox(next);
      });
      // Key Resources: the heading over a 50/50 row of the brochure (its image, no link on the
      // source) and the education video, each with its bold caption (curated CTAs)
      const key = find(m, 'h3', 'Key Resources');
      const video = blockTable(m, 'video');
      const brochureCaption = find(m, 'p', 'mild® patient brochure');
      const videoCaption = find(m, 'p', 'mild® patient education video');
      if (key && video && brochureCaption && videoCaption) {
        const videoLink = video.querySelector('a');
        const brochure = d.createElement('a');
        brochure.href = 'https://media-assets.stryker.com/is/image/stryker/mild_PatientBrochure_040925_XL_rev?$max_width_1410$';
        brochure.textContent = 'mild® patient brochure';
        const cells = [[[p(brochure), brochureCaption], [p(videoLink), videoCaption]]];
        [brochureCaption, videoCaption].forEach((c) => removeSection(c));
        removeSection(video);
        const block = WebImporter.Blocks.createBlock(d, { name: 'Columns (columns-50-50)', cells });
        key.after(block);
        style(m, d, key, 'h3-1-25, bold-body, curated-cta');
        spacerBefore(m, d, key, 'spacer, large');
      }
      // every bold of the post's text is Humanist bold on the source, also a label opening a
      // paragraph ("Why is imaging review important?" + line break), which the template sets
      // in Futura: the text sections are `bold-body`
      [...m.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => {
        const row = [...t.querySelectorAll('tr')].find((tr) => txt(tr.cells[0]).toLowerCase() === 'style');
        const v = row ? txt(row.cells[1]).split(',').map((x) => x.trim()).filter(Boolean) : [];
        if (v.some((x) => /^p-1(-\d+)?$/.test(x)) && !v.includes('bold-body')) row.cells[1].textContent = [...v, 'bold-body'].join(', ');
      });
      // the table of contents links to the step headings (the source's own anchors are gone),
      // by the heading ids EDS gives them (github-slugger: "1. Linking the…" → 1-linking-the-…)
      const slug = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s/g, '-');
      const toc = [...m.querySelectorAll('a[href^="#"]')].filter((a) => !/^#fn-/.test(a.getAttribute('href')));
      toc.forEach((a, i) => { if (steps[i]) a.setAttribute('href', `#${slug(txt(steps[i]))}`); });
    },
  ],
  // downside-of-repeat-epidural-steroid-injection-treatments-for-lum (APP blog)
  'https://www.stryker.com/us/en/interventional-spine/advanced-practice-providers/blogs/downside-of-repeat-epidural-steroid-injection-treatments-for-lum.html': [
    (m, d) => {
      // "Move past injections and make the move to mild®" on a line of its own (stryker.com:
      // <b><br><br><b>Move past…</b><br></b>; the import drops the break after it, so the
      // next sentence ran on: "mild®Epidural steroid injections…")
      const move = [...m.querySelectorAll('strong')].find((b) => txt(b).startsWith('Move past injections'));
      if (move) {
        while (move.firstChild && (move.firstChild.nodeName === 'BR' || (move.firstChild.nodeType === 3 && !move.firstChild.textContent.trim()))) move.before(move.firstChild);
        if (move.nextSibling && move.nextSibling.nodeName !== 'BR') move.after(d.createElement('br'));
      }
    },
    (m, d) => appBlog(m, d, [
      [null, 'spacer'],
      ['APP Guidance', 'h1-1-25, h2-1-25, p-1-5'],
      ['Many providers are moving', 'p-1-25'],
      ['img:mild-patient-study_rev', 'image-1-2'],
      ['What is LSS?', 'p-1-25'],
      ['img:mild_healthy-aging-spine-rev', 'image-1-2'],
      ['In addition to epidural steroid', 'p-1-25'],
      ['Avoiding repeat ESIs', 'p-1-25'],
      ['img:mild_evidence', 'image-1-2'],
      ['Minimally invasive lumbar decompression', 'p-1-25'],
      ['Move to mild', 'p-1-25'],
      ['The mild® difference', 'p-1-25'],
      ['img:mild_function-improvement-rev-1', 'image-1-2'],
      ['Possible risks of the mild', 'p-1-25'],
      ['Please refer to the IFU', 'join'],
      ['Pain relief', 'p-1-25'],
      ['Long-term durability', 'p-1-25'],
      ['About Dr. Anjum Bux', 'p-1-25'],
      ['If you would like a', 'p-1-25'],
      [null, 'spacer, large'],
      ['Key Resources', 'h3-1-25, bold-body, curated-cta'],
      ['All-payer claims analysis', 'disclaimer'],
    ]),
  ],
  // identifying-and-educating-mild-patients (APP blog)
  'https://www.stryker.com/us/en/interventional-spine/advanced-practice-providers/blogs/identifying-and-educating-mild-patients.html': [
    (m, d) => {
      // "Confirm coverage" keeps its footnote after the line break, as on stryker.com (one
      // paragraph); the footnote shows at the paragraph's 1.25em, not the source's 1em
      // the two images side by side (as in DA)
      const pair = blockTable(m, 'columns');
      if (pair && !/media-pair/.test(txt(pair.querySelector('th, td')))) pair.querySelector('th, td').textContent = 'Columns (media-pair)';
      appBlog(m, d, [
        [null, 'spacer'],
        ['APP Guidance', 'h1-1-25, h2-1-25, p-1-5'],
        ['Does your practice offer the', 'p-1-25, h3-1-25'],
        ['img:mild_shopping-cart-syndrome-rev', 'image-1-2'],
        ['LSS with NC patients may present', 'p-1-25, pull-up'],
        ['2. Possible signs and symptoms', 'p-1-25, h3-1-25'],
        ['img:mild_HLF-rev', 'image-1-2'],
        ['Typical patient presentation', 'p-1-25, pull-up'],
        ['*mild device kit', 'p-1, join'],
        ['Need additional help establishing', 'p-1-25, join'],
        ['†Please refer to the IFU', 'p-1, join'],
        ['Confirm coverage', 'p-1-25, join'],
        ['3. Educate patients', 'p-1-25, h3-1-25'],
        ['block:columns', ''],
        ['Establish appropriate outcomes', 'p-1-25, pull-up'],
        ['img:mild_function-improvement-rev-2', 'image-1-2'],
        ['Postoperative patient management', 'p-1-25, pull-up'],
        ['img:mild_quick-recovery-time-rev', 'image-1-2'],
        ['At-home reconditioning walking', 'p-1-25, pull-up'],
        [null, 'spacer, xlarge'],
        ['Key Resources', 'h3-1-25, bold-body, curated-cta'],
        // the source's gap between the Key Resources row and the references (measured:
        // 165px from the last caption on phones, 184px at 1280px): an xxlarge spacer and a
        // spacer, 168px / 167px
        [null, 'spacer, xxlarge'],
        [null, 'spacer'],
        ['References', 'disclaimer'],
      ]);
    },
  ],
  // understanding-lumbar-spinal-stenosis-with-neurogenic-claudicatio (APP blog)
  'https://www.stryker.com/us/en/interventional-spine/advanced-practice-providers/blogs/understanding-lumbar-spinal-stenosis-with-neurogenic-claudicatio.html': [
    (m, d) => appBlog(m, d, [
      [null, 'spacer'],
      ['APP Guidance', 'h1-1-25, h2-1-25, p-1-5'],
      ['What is lumbar spinal stenosis?', 'p-1-25'],
      ['img:mild_neurogenic-claudication-rev', 'image-1-2'],
      ['mild® is a treatment with a safety', 'p-1-25'],
      ['What is neurogenic claudication?', 'p-1-25, bold-body, join'],
      ['img:mild_icons-rev', 'image-1-2'],
      ['Neurogenic claudication (NC) is', 'p-1-25'],
      ['What are the symptoms of lumbar', 'p-1-25'],
      ['img:mild_symptom-descriptions-rev1', 'image-1-2'],
      ['How is lumbar spinal stenosis with', 'p-1-25'],
      ['What is the difference between an epidural', 'p-1-25'],
      ['The mild® procedure – Minimally', 'p-1-25'],
      ['How does mild® procedure treat', 'p-1-25'],
      ['img:mild_before-after-rev', 'image-1-2'],
      ['What should patients with LSS', 'p-1-25'],
      ['Is the mild® procedure an effective', 'p-1-25'],
      ['img:mild_function-improvement-rev', 'image-1-2'],
      ['If you would like a', 'p-1-25'],
      [null, 'spacer, large'],
      ['Key Resources', 'h3-1-25, bold-body, curated-cta'],
      ['Wu L, Munakomi S', 'disclaimer'],
    ]),
  ],
  // from-behind-the-scenes-to-the-front-line (XF article): as in DA, the article (its XF,
  // .../from_behind_the_scen/text---from-behind-the-scenes-to-the-front-line/master) is a
  // fragment document and the page holds a Fragment block, the "Learn more" line and the
  // small print; no text tags
  'https://www.stryker.com/us/en/about/news/features/from-behind-the-scenes-to-the-front-line.html': [
    (m, d) => {
      // the title and the story headings Bold + Underline (the heading rule): the gold rule
      // tag is gone (#542), as the headings in DA; on stryker.com all Futura bold
      m.querySelectorAll('h1, h2').forEach((h) => {
        const t = txt(h);
        if (!t.startsWith('[[rule-gold]')) return;
        const strong = d.createElement('strong');
        const u = d.createElement('u');
        u.textContent = t.replace(/^\[\[rule-gold\]/, '').replace(/\]$/, '');
        strong.append(u);
        h.replaceChildren(strong);
      });
      const title = m.querySelector('h1');
      style(m, d, title, 'h1-1-25, h1-2-5');
      // the intro's second text component: a section of its own, the first story below a spacer
      const second = find(m, 'p', 'In response, medical technol');
      style(m, d, second, null);
      const first = find(m, 'h2', 'Morgan Goldsmith');
      if (first && prevOf(topOf(m, first))?.tagName !== 'HR') breakBefore(m, d, first, null);
      spacerBefore(m, d, first, 'spacer');
      // the quote under each photo (stryker.com 1.25em Egyptienne Light, its name Futura bold):
      // a plain paragraph in a `caption-serif` Columns row (75/25, as in DA: the quote column
      // the source's 25%), no text tag
      [...m.querySelectorAll('p')].filter((p) => txt(p).startsWith('[[text-1-25]')).forEach((p) => {
        const walker = d.createTreeWalker(p, 4);
        const texts = [];
        while (walker.nextNode()) texts.push(walker.currentNode);
        if (texts.length) texts[0].textContent = texts[0].textContent.replace(/^\s*\[\[text-1-25\]/, '');
        const last = texts.reverse().find((n) => n.textContent.includes(']'));
        if (last) last.textContent = last.textContent.replace(/\]\s*$/, '');
      });
      blocks(m, /^columns/).forEach((t) => setVariants(t, ['columns-75-25', 'caption-serif']));
      // "Learn more about our COVID-19 response efforts HERE": the link a plain link after a
      // space, as in DA (stryker.com: the teal 21px "HERE" standalone link; a Bold + Underline
      // link in running text is the 14px gold one)
      const more = find(m, 'p', 'Learn more about our COVID-19');
      const link = more && more.querySelector('a');
      if (link) {
        const plain = d.createElement('a');
        plain.setAttribute('href', link.getAttribute('href'));
        plain.textContent = txt(link).toUpperCase();
        (link.closest('strong') || link).replaceWith(' ', plain);
        more.normalize();
        more.childNodes.forEach((n) => { if (n.nodeType === 3) n.textContent = n.textContent.replace(/\s+/g, ' '); });
      }
      // the article (title to the last story) → its fragment document, its Fragment block in a
      // section of its own under the page's spacer
      const lastRow = blocks(m, /^columns/).pop();
      if (title && lastRow) {
        const kids = [...m.children];
        const start = kids.indexOf(topOf(m, title));
        const lastSection = sectionOf(m, lastRow);
        const end = kids.indexOf(lastSection[lastSection.length - 1]);
        const part = d.createElement('div');
        part.setAttribute('data-fragment-document', '/us/en/fragments/stryker/corporate/en/about/news/features/from-behind-the-scenes-to-the-front-line/master');
        kids[start].before(part);
        part.append(...kids.slice(start, end + 1));
        part.before(WebImporter.Blocks.createBlock(d, { name: 'Section Metadata', cells: { style: 'spacer' } }), d.createElement('hr'));
      }
    },
  ],
  // technology-helps-improve-colonoscopy-safety-and-efficiency (article body: its shared XF
  // fragment .../technology-helps-imp/body-copy/master)
  'https://www.stryker.com/us/en/surgical-technologies/news/technology-helps-improve-colonoscopy-safety-and-efficiency.html': [
    (m, d) => {
      // the article sections in their 10/12 column (col-10): the `full-width` theme, as in DA
      m.setAttribute('data-meta-theme', 'full-width');
      // the title in Futura bold on phones too (stryker.com h1 > span.futura-bold), under a spacer
      const h1 = m.querySelector('h1');
      if (h1 && !h1.querySelector('strong')) boldAll(m, d, h1);
      if (h1 && !isSectionMetadata(prevOf(topOf(m, h1))?.previousElementSibling)) {
        const first = sectionOf(m, h1)[0];
        first.before(WebImporter.Blocks.createBlock(d, { name: 'Section Metadata', cells: { style: 'spacer' } }), d.createElement('hr'));
      }
      // the hero image from 600px only (stryker.com: the slide has no phone image, so phones
      // show none, from 841px the desktop image): `text-alone`
      const hero = blocks(m, /^hero[ -]corp/)[0];
      if (hero) addVariants(hero, 'text-alone');
    },
  ],
  // why-powered-fleet-is-key-ems-fire-departments
  'https://www.stryker.com/us/en/emergency-care/news/2025/why-powered-fleet-is-key-ems-fire-departments.html': [
    (m, d) => {
      tags(m, "stryker:business-unit/ems/news/articles, stryker:content-type/news, stryker:business-unit/ems/news");
      // body-l (17.5px copy) on the full-width layout; body-l sets the copy size, so the p-1-x styles go
      m.setAttribute('data-meta-theme', 'full-width, body-l');
      [...m.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => t.querySelectorAll('td').forEach((td) => { const v = txt(td).split(',').map((x) => x.trim()); if (!v.some((x) => /^p-1(-\d+)?$/.test(x))) return; const rest = v.filter((x) => !/^p-1(-\d+)?$/.test(x)); if (rest.length) td.textContent = rest.join(', '); else t.remove(); }));
      // a spacer section under the title (as in DA)
      const titleSection = sectionOf(m, m.querySelector('h1')); const afterTitle = titleSection[titleSection.length - 1].nextElementSibling;
      spacerBefore(m, d, afterTitle && afterTitle.nextElementSibling, 'spacer');
      // the gold banner above the form: a Heading 2 in a section of its own, `h2-1-5` with the `bg-gold` background (as the 12-lead ECG form page),
      // plus `h2-2-5`: 35px on phones (stryker.com p > span.fontsize-2em > span.fontsize-1-25em, not the h2 > 1.5em of the other banners)
      let banner = find(m, 'p', 'Want to learn more? Download the full eGuide'); if (banner) { breakBefore(m, d, banner, null); banner = retag(m, d, banner, 'h2'); const sec = sectionOf(m, banner); sec.filter(isSectionMetadata).forEach((t) => t.remove()); const rest = sectionOf(m, banner); rest[rest.length - 1].after(WebImporter.Blocks.createBlock(d, { name: 'Section Metadata', cells: { style: 'h2-1-5, h2-2-5', background: 'bg-gold' } })); }
      // the form section: `form-with-aside` (as in DA)
      style(m, d, blockTable(m, 'marketo form'), 'form-with-aside');
      // the banner's opening words in Italic (Egyptienne on stryker.com), the call to action Bold
      serifBanner(m, d);
    },
  ],
  // lifepak35-15-lead-ecg-integration
  'https://www.stryker.com/us/en/emergency-care/news/2026/lifepak35-15-lead-ecg-integration.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:business-unit/ems/news, stryker:business-unit/ems, stryker:business-unit/ems/news/case-studies");
      // body-l (17.5px copy) on the full-width layout; body-l sets the copy size, so the p-1-x styles go
      m.setAttribute('data-meta-theme', 'full-width, body-l');
      [...m.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => t.querySelectorAll('td').forEach((td) => { const v = txt(td).split(',').map((x) => x.trim()); if (!v.some((x) => /^p-1(-\d+)?$/.test(x))) return; const rest = v.filter((x) => !/^p-1(-\d+)?$/.test(x)); if (rest.length) td.textContent = rest.join(', '); else t.remove(); }));
      // a spacer section under the title (as in DA)
      const titleSection = sectionOf(m, m.querySelector('h1')); const afterTitle = titleSection[titleSection.length - 1].nextElementSibling;
      spacerBefore(m, d, afterTitle && afterTitle.nextElementSibling, 'spacer');
      // the gold box above the form: `h2-1-5` with the `bg-gold` background (as in DA)
      const box = [...m.querySelectorAll('h2')].find((h) => /learn(ing)? more\?/i.test(txt(h))); if (box) { const t = sectionOf(m, box).find(isSectionMetadata); if (t) t.remove(); const sec = sectionOf(m, box); sec[sec.length - 1].after(WebImporter.Blocks.createBlock(d, { name: 'Section Metadata', cells: { style: 'h2-1-5', background: 'bg-gold' } })); }
      // the form section: `form-with-aside` (as in DA)
      style(m, d, blockTable(m, 'marketo form'), 'form-with-aside');
      // the references label in the copy font (Humanist bold on stryker.com: Underline), the references a numbered list without typed numbers, small print `disclaimer`
      const refsLabel = [...m.querySelectorAll('p')].find((x) => txt(x) === 'References:'); if (refsLabel) { const b = refsLabel.querySelector('strong'); const u = d.createElement('u'); u.textContent = 'References:'; (b || refsLabel).replaceWith(u); if (!b) refsLabel.append(u); }
      stripListNumbers(m, find(m, 'li', '1. Thygesen'));
      style(m, d, find(m, 'li', 'Thygesen'), 'disclaimer');
      // the banner's opening words in Italic (Egyptienne on stryker.com), the call to action Bold
      serifBanner(m, d);
    },
  ],
  // close-the-gap-in-fecal-management
  'https://www.stryker.com/us/en/sage/news/2026/close-the-gap-in-fecal-management.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:business-unit/SAGE");
      // body-l (17.5px copy) on the full-width layout; body-l sets the copy size, so the p-1-x styles go
      m.setAttribute('data-meta-theme', 'full-width, body-l');
      [...m.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => t.querySelectorAll('td').forEach((td) => { const v = txt(td).split(',').map((x) => x.trim()); if (!v.some((x) => /^p-1(-\d+)?$/.test(x))) return; const rest = v.filter((x) => !/^p-1(-\d+)?$/.test(x)); if (rest.length) td.textContent = rest.join(', '); else t.remove(); }));
      // a spacer section under the title (as in DA)
      const titleSection = sectionOf(m, m.querySelector('h1')); const afterTitle = titleSection[titleSection.length - 1].nextElementSibling;
      spacerBefore(m, d, afterTitle && afterTitle.nextElementSibling, 'spacer');
      // the gold box above the form: `h2-1-5` with the `bg-gold` background (as in DA)
      const box = [...m.querySelectorAll('h2')].find((h) => /learn(ing)? more\?/i.test(txt(h))); if (box) { const t = sectionOf(m, box).find(isSectionMetadata); if (t) t.remove(); const sec = sectionOf(m, box); sec[sec.length - 1].after(WebImporter.Blocks.createBlock(d, { name: 'Section Metadata', cells: { style: 'h2-1-5', background: 'bg-gold' } })); }
      // the form section: `form-with-aside` (as in DA)
      style(m, d, blockTable(m, 'marketo form'), 'form-with-aside');
      // the banner's opening words in Italic (Egyptienne on stryker.com), the call to action Bold
      serifBanner(m, d);
    },
  ],
  // life-saving-journey-inspires-community
  'https://www.stryker.com/us/en/emergency-care/news/2024/life-saving-journey-inspires-community.html': [
    (m, d) => {
      tags(m, "stryker:business-unit/ems/news/articles, stryker:content-type/news, stryker:business-unit/ems/news");
      // a spacer section under the title (as in DA)
      const titleSection = sectionOf(m, m.querySelector('h1')); const afterTitle = titleSection[titleSection.length - 1].nextElementSibling;
      spacerBefore(m, d, afterTitle && afterTitle.nextElementSibling, 'spacer');
      // body-l (17.5px copy, 21px / 24.5px subheads) on the full-width layout; body-l sets the sizes, so the size styles go
      m.setAttribute('data-meta-theme', 'full-width, body-l');
      [...m.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => t.querySelectorAll('td').forEach((td) => { const v = txt(td).split(',').map((x) => x.trim()); if (!v.some((x) => BODY_L_REPLACES.includes(x))) return; const rest = v.filter((x) => !BODY_L_REPLACES.includes(x)); if (rest.length) td.textContent = rest.join(', '); else t.remove(); }));
      // a section break above each subhead, for space above it
      m.querySelectorAll('h2').forEach((h2) => breakBefore(m, d, h2, null));
      // the references: a numbered list without the typed numbers, small print `disclaimer`
      stripListNumbers(m, find(m, 'li', '1. Beseems'));
      style(m, d, find(m, 'li', 'Beseems'), 'disclaimer');
      // a spacer section above the small print
      spacerBefore(m, d, find(m, 'li', 'Beseems'), 'spacer');
      // the lead photo's caption at 14px, as on stryker.com: `p-1` on the photo section (body-l keeps it)
      style(m, d, find(m, 'p', 'Chasie Greathouse and Cherish Works'), 'p-1');
      // the caption in italic and a spacer above the Resources fragment (as in DA)
      const caption = find(m, 'p', 'Chasie Greathouse and Cherish Works'); if (caption && !caption.querySelector('em')) { const em = d.createElement('em'); em.append(...caption.childNodes); caption.append(em); }
      spacerBefore(m, d, blockTable(m, 'fragment'), 'spacer');
    },
  ],
  // acute-care-training-and-education-resources
  'https://www.stryker.com/us/en/acute-care/news/acute-care-training-and-education-resources.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:business-unit/acute-care/news, stryker:business-unit/acute-care/news/articles");
      // a spacer section under the title (as in DA)
      const titleSection = sectionOf(m, m.querySelector('h1')); const afterTitle = titleSection[titleSection.length - 1].nextElementSibling;
      spacerBefore(m, d, afterTitle && afterTitle.nextElementSibling, 'spacer');
      // body-l (17.5px copy, 21px / 24.5px subheads) on the full-width layout; body-l sets the sizes, so the size styles go
      m.setAttribute('data-meta-theme', 'full-width, body-l');
      [...m.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => t.querySelectorAll('td').forEach((td) => { const v = txt(td).split(',').map((x) => x.trim()); if (!v.some((x) => BODY_L_REPLACES.includes(x))) return; const rest = v.filter((x) => !BODY_L_REPLACES.includes(x)); if (rest.length) td.textContent = rest.join(', '); else t.remove(); }));
      // a section break above each subhead, for space above it
      m.querySelectorAll('h2').forEach((h2) => breakBefore(m, d, h2, null));
      // a spacer section above the small print
      spacerBefore(m, d, [...m.querySelectorAll('table')].filter(isSectionMetadata).find((t) => txt(t).includes('disclaimer')), 'spacer');
    },
  ],
  // nurse-led-innovation-and-the-power-of-partnership
  'https://www.stryker.com/us/en/acute-care/news/nurse-led-innovation-and-the-power-of-partnership.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:custom/acute-care/acute-care-bu-news");
      // a spacer section under the title (as in DA)
      const titleSection = sectionOf(m, m.querySelector('h1')); const afterTitle = titleSection[titleSection.length - 1].nextElementSibling;
      spacerBefore(m, d, afterTitle && afterTitle.nextElementSibling, 'spacer');
      // body-l (17.5px copy, 21px / 24.5px subheads) on the full-width layout; body-l sets the sizes, so the size styles go
      m.setAttribute('data-meta-theme', 'full-width, body-l');
      [...m.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => t.querySelectorAll('td').forEach((td) => { const v = txt(td).split(',').map((x) => x.trim()); if (!v.some((x) => BODY_L_REPLACES.includes(x))) return; const rest = v.filter((x) => !BODY_L_REPLACES.includes(x)); if (rest.length) td.textContent = rest.join(', '); else t.remove(); }));
      // a section break above each subhead, for space above it
      m.querySelectorAll('h2').forEach((h2) => breakBefore(m, d, h2, null));
      // a spacer section above the small print
      spacerBefore(m, d, [...m.querySelectorAll('table')].filter(isSectionMetadata).find((t) => txt(t).includes('disclaimer')), 'spacer');
      // the references: a numbered list without the typed numbers (as in DA)
      const refs = [...m.querySelectorAll('p')].filter((p) => /^\d+\s/.test(txt(p)) && sectionOf(m, p).some((n) => isSectionMetadata(n) && txt(n).includes('disclaimer'))); if (refs.length) { const ol = d.createElement('ol'); refs[0].before(ol); refs.forEach((p) => { const li = d.createElement('li'); li.append(...p.childNodes); li.normalize(); if (li.firstChild && li.firstChild.nodeType === 3) li.firstChild.textContent = li.firstChild.textContent.replace(/^\s*\d+\s+/, ''); ol.append(li); p.remove(); }); }
    },
  ],
  // stryker-highlights-commitment-to-advanced-digital-healthcare
  'https://www.stryker.com/us/en/about/news/2021/stryker-highlights-commitment-to-advanced-digital-healthcare.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/corporatenews, stryker:content-type/news/Features");
    },
  ],
  // fda-authorizes-production-of-non-sterile-hoods-and-togas
  'https://www.stryker.com/us/en/about/news/2020/fda-authorizes-production-of-non-sterile-hoods-and-togas.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news/product-bulletins, stryker:content-type/news, stryker:content-type/corporatenews, stryker:content-type/news/covid-19");
    },
  ],
  // stryker-is-a-gallup-exceptional-workplace-for-the-13th-year
  'https://www.stryker.com/us/en/about/news/2020/stryker-is-a-gallup-exceptional-workplace-for-the-13th-year.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
    },
  ],
  // people-magazine-names-stryker-as-one-of-its-companies-that-care
  'https://www.stryker.com/us/en/about/news/2021/people-magazine-names-stryker-as-one-of-its-companies-that-care-.html': [
    (m, d) => {
      tags(m, "stryker:content-type/awards, stryker:content-type/news, stryker:content-type/news/Features, stryker:content-type/corporatenews, stryker:content-type/news/cr");
      superscript(m, d);
      // the link in capitals, as in DA
      m.querySelectorAll('a[href="/us/en/about/corporate-responsibility"] u').forEach((u) => { u.textContent = u.textContent.toUpperCase(); });
    },
  ],
  // people-magazine-names-stryker-as-one-of-its-companies-that-care-2022
  'https://www.stryker.com/us/en/about/news/2022/people-magazine-names-stryker-as-one-of-its-companies-that-care-2022.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      superscript(m, d);
    },
  ],
  // stryker-announces-definitive-agreement-to-acquire-inari-medical-inc
  'https://www.stryker.com/us/en/about/news/2025/stryker-announces-definitive-agreement-to-acquire-inari-medical-inc.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      // no spacer below the title (as in DA)
      dropSpacerAfter(m, m.querySelector('h1'));
    },
  ],
  // stryker-signs-definitive-agreement-acquire-amplitude-vascular-systems
  'https://www.stryker.com/us/en/about/news/2026/stryker-signs-definitive-agreement-acquire-amplitude-vascular-systems.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      // the share buttons after the press release link (as in DA)
      socialShareAfter(m, d, find(m, 'p', 'Read full press release here'));
    },
  ],
  // rebuilding-what-s-been-broken
  'https://www.stryker.com/us/en/about/news/features/rebuilding-what-s-been-broken-.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/Features");
      // the references: no typed numbers, small print `disclaimer` (as in DA)
      m.querySelectorAll('ol > li').forEach((li) => { const t = li.firstChild; if (t && t.nodeType === 3) t.textContent = t.textContent.replace(/^\s*\d+:\s*/, ''); });
      style(m, d, m.querySelector('ol > li'), 'disclaimer');
    },
  ],
  // revealing-character-rebuilding-lives
  'https://www.stryker.com/us/en/about/news/features/revealing-character--rebuilding-lives-.html': [
    (m, d) => {
      tags(m, "stryker:Stryker-SEO-Tags/covid19, stryker:content-type/news, stryker:Stryker-SEO-Tags/coronavirus, stryker:Stryker-SEO-Tags/covid-19, stryker:content-type/news/Features, stryker:content-type/news/covid-19");
      // no `join` (as in DA)
      [...m.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => t.querySelectorAll('td').forEach((td) => { const v = txt(td).split(',').map((x) => x.trim()); if (v.includes('join')) { const rest = v.filter((x) => x !== 'join'); if (rest.length) td.textContent = rest.join(', '); else t.remove(); } }));
      // the `p-1-5` text is a Heading 3
      sizedTextToH3(m, d);
    },
  ],
  // trees-landfills-and-the-environment
  'https://www.stryker.com/us/en/about/news/features/trees--landfills-and-the-environment.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news/Features");
      // the title style without `date-above` (as in DA)
      style(m, d, m.querySelector('h1'), 'h1-42');
    },
  ],
  // bpci-a-team-last-but-not-least
  'https://www.stryker.com/us/en/joint-replacement/sps-blog/2018/_bpci_-a-team-_-last-but-not-least-.html': [
    (m, d) => {
      // the BACK link: a bold + underline link (teal Futura bold on stryker.com), no `[[color-teal]` text tag
      dropTextTag(m, d, 'color-teal');
      m.querySelectorAll('p > strong > a').forEach((a) => { if (/^(GO )?BACK$/.test(txt(a.parentElement.parentElement))) underlineLinks(a.parentElement, d); });
    },
  ],
  // bpci-advanced-calendar-updated
  'https://www.stryker.com/us/en/joint-replacement/sps-blog/2018/bpci-advanced-calendar--updated-.html': [
    (m, d) => {
      // the BACK link: a bold + underline link (teal Futura bold on stryker.com), no `[[color-teal]` text tag
      dropTextTag(m, d, 'color-teal');
      m.querySelectorAll('p > strong > a').forEach((a) => { if (/^(GO )?BACK$/.test(txt(a.parentElement.parentElement))) underlineLinks(a.parentElement, d); });
    },
  ],
  // meet-the-bpci-a-team-take-two
  'https://www.stryker.com/us/en/joint-replacement/sps-blog/2018/meet-the--bpci--a-team---take-two-.html': [
    (m, d) => {
      // the BACK link: a bold + underline link (teal Futura bold on stryker.com), no `[[color-teal]` text tag
      dropTextTag(m, d, 'color-teal');
      m.querySelectorAll('p > strong > a').forEach((a) => { if (/^(GO )?BACK$/.test(txt(a.parentElement.parentElement))) underlineLinks(a.parentElement, d); });
    },
  ],
  // meet-the-bpci-a-team-take-four
  'https://www.stryker.com/us/en/joint-replacement/sps-blog/2018/meet-the-_bpci_-a-team--take-four-.html': [
    (m, d) => {
      // the BACK link: a bold + underline link (teal Futura bold on stryker.com), no `[[color-teal]` text tag
      dropTextTag(m, d, 'color-teal');
      m.querySelectorAll('p > strong > a').forEach((a) => { if (/^(GO )?BACK$/.test(txt(a.parentElement.parentElement))) underlineLinks(a.parentElement, d); });
    },
  ],
  // meet-the-bpci-a-team-take-three
  'https://www.stryker.com/us/en/joint-replacement/sps-blog/2018/meet-the-_bpci_-a-team--take-three-.html': [
    (m, d) => {
      // the BACK link: a bold + underline link (teal Futura bold on stryker.com), no `[[color-teal]` text tag
      dropTextTag(m, d, 'color-teal');
      m.querySelectorAll('p > strong > a').forEach((a) => { if (/^(GO )?BACK$/.test(txt(a.parentElement.parentElement))) underlineLinks(a.parentElement, d); });
    },
  ],
  // target-tetra-gets-510k-clearance
  'https://www.stryker.com/us/en/neurovascular/news/target-tetra-gets-510k-clearance.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:custom/neurovascular/neurovascular-bu-news");
      // no `join` (as in DA)
      [...m.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => t.querySelectorAll('td').forEach((td) => { const v = txt(td).split(',').map((x) => x.trim()); if (v.includes('join')) { const rest = v.filter((x) => x !== 'join'); if (rest.length) td.textContent = rest.join(', '); else t.remove(); } }));
    },
  ],
  // stryker-receives-multi-million-dollar-grant-to-open-r-d-lab-in-a
  'https://www.stryker.com/us/en/about/news/2021/stryker-receives-multi-million-dollar-grant-to-open-r-d-lab-in-a.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news");
      // the photo columns: no empty third cell (as in DA)
      dropEmptyLastCells(m, 'columns');
    },
  ],
  // changing-the-course-of-healthcare-in-under-resourced-communities
  'https://www.stryker.com/us/en/about/news/features/changing-the-course-of-healthcare-in-under-resourced-communities.html': [
    (m, d) => {
      tags(m, "stryker:content-type/news, stryker:content-type/news/Features");
      // the photo pairs as two-column `columns` blocks, below the rule (as in DA)
      photoPairColumns(m, d, m.querySelector('a[href*="Rwanda%20surgical%20center%20img-2"]'));
      photoPairColumns(m, d, m.querySelector('a[href*="Jess%20F%20with%20baby%20Sandrine"]'));
      // the `p-1-5` text is a Heading 3
      sizedTextToH3(m, d);
    },
  ],
  // cns-impact-through-innovation-and-implementation-of-primafit-external-urine-management-system-for-females
  'https://www.stryker.com/us/en/sage/news/2021/cns-impact-through-innovation-and-implementation-of-primafit-external-urine-management-system-for-females.html': [
    (m, d) => {
      // the gold Futura bold labels on stryker.com are the subheads
      labelsToSubheads(m, d, ["Background", "Intervention", "Results", "Conclusion", "About the Clinicians"]);
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news/sage/4, stryker:content-type/news");
      // the small print: `disclaimer` as in DA
      [...m.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => t.querySelectorAll('td').forEach((td) => { if (txt(td) === 'disclaimer, references-body-lines') td.textContent = 'disclaimer'; }));
      // the references: the label on its own line, the entries as a numbered list (as in DA)
      inlineReferencesToList(m, d);
      // the serif lead-in is an italic Heading 2 (the Egyptienne headline convention), as in DA
      const uti = find(m, 'p', 'Urinary tract infections (UTIs) are one of the most common');
      style(m, d, uti, null);
      if (uti) { const em = d.createElement('em'); em.append(...uti.childNodes); uti.append(em); retag(m, d, uti, 'h2'); }
    },
  ],
  // new-safety-advisory-from-the-joint-commission
  'https://www.stryker.com/us/en/sage/news/2021/new-safety-advisory-from-the-joint-commission.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2");
    },
  ],
  // primafit-device-updates
  'https://www.stryker.com/us/en/sage/news/2021/primafit-device-updates.html': [
    (m, d) => {
      // the gold Futura bold labels on stryker.com are the subheads
      labelsToSubheads(m, d, ["Developed in partnership with clinicians for better outcomes", "New enhancements for better care", "Addressing the #1 CAUTI risk factor", "No catheter. No CAUTI.™"]);
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/1");
      // the small print: `disclaimer` as in DA
      [...m.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => t.querySelectorAll('td').forEach((td) => { if (txt(td) === 'disclaimer, references-body-lines') td.textContent = 'disclaimer'; }));
      // the closing link: bold + italic (the link convention), in one section with the line before it
      dropTextTag(m, d, 'color-teal');
      const more = find(m, 'p', 'To learn more about how Sage can help');
      if (more && !more.querySelector('em')) { const em = d.createElement('em'); em.append(...more.childNodes); more.append(em); }
      style(m, d, more, null);
      mergeWithPrevious(m, more);
      style(m, d, more, null);
      // the references: the label on its own line, the entries as a numbered list (as in DA)
      inlineReferencesToList(m, d);
    },
  ],
  // sage-supports-the-family-health-partnership-clinic-in-mchenry-co
  'https://www.stryker.com/us/en/sage/news/2021/sage-supports-the-family-health-partnership-clinic-in-mchenry-co.html': [
    (m, d) => {
      // the gold Futura bold labels on stryker.com are the subheads
      labelsToSubheads(m, d, ["Raising funds and awareness at the Care4Breast Cancer 5K", "Helping our neighbors", "Donate today – any amount makes a difference!"]);
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/3");
    },
  ],
  // can-brushing-your-teeth-keep-you-healthy-in-the-hospital
  'https://www.stryker.com/us/en/sage/news/2022/can-brushing-your-teeth-keep-you-healthy-in-the-hospital.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2");
    },
  ],
  // ecri-reports-nvhap-as-a-top-threat-to-patient-safety-in-2022
  'https://www.stryker.com/us/en/sage/news/2022/ecri-reports-nvhap-as-a-top-threat-to-patient-safety-in-2022.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2");
    },
  ],
  // evergreen-medical-uses-a-kinder-gentler-presurgical-skin-prep
  'https://www.stryker.com/us/en/sage/news/2022/evergreen-medical-uses-a-kinder-gentler-presurgical-skin-prep.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/4");
    },
  ],
  // focusrn-website-is-now-available
  'https://www.stryker.com/us/en/sage/news/2022/focusrn-website-is-now-available.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/1");
    },
  ],
  // health-affairs-urges-policy-makers-to-confront-pneumonia-threat
  'https://www.stryker.com/us/en/sage/news/2022/health-affairs-urges-policy-makers-to-confront-pneumonia-threat.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2");
      // the references: the label on its own line, the entries as a numbered list (as in DA)
      inlineReferencesToList(m, d);
    },
  ],
  // infection-control-today-article-about-waterborne-pathogens
  'https://www.stryker.com/us/en/sage/news/2022/infection-control-today-article-about-waterborne-pathogens.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2");
      // the references: the label on its own line, the entries as a numbered list (as in DA)
      inlineReferencesToList(m, d);
    },
  ],
  // joint-commission-barbara-quinn-interview-nv-hap-prevention
  'https://www.stryker.com/us/en/sage/news/2022/joint-commission-barbara-quinn-interview-nv-hap-prevention.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news");
      // the reference: no typed number in the list item; the small print is `disclaimer` (as in DA)
      stripListNumbers(m, find(m, 'li', '1. The Joint Commission'));
      style(m, d, find(m, 'li', 'The Joint Commission: Preventing'), 'disclaimer');
    },
  ],
  // poster-presented-at-wocn-shows-comfort-shield-reduces-iad
  'https://www.stryker.com/us/en/sage/news/2022/poster-presented-at-wocn-shows-comfort-shield-reduces-iad.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news/sage/4, stryker:content-type/news");
      // the references: the label on its own line, the entries as a numbered list (as in DA)
      inlineReferencesToList(m, d);
    },
  ],
  // preoperative-strategy-to-reduce-the-risk-of-surgical-site-infect
  'https://www.stryker.com/us/en/sage/news/2022/preoperative-strategy-to-reduce-the-risk-of-surgical-site-infect.html': [
    (m, d) => {
      // the gold Futura bold labels on stryker.com are the subheads
      labelsToSubheads(m, d, ["Surgical Technology International article recommends using chlorhexidine-impregnated cloths instead of a chlorhexidine solution"]);
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2");
    },
  ],
  // sage-launches-journey-to-zero-to-help-reduce-nurse-injury
  'https://www.stryker.com/us/en/sage/news/2022/sage-launches-journey-to-zero-to-help-reduce-nurse-injury.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/1");
    },
  ],
  // stryker-sea-and-mccd-help-clean-up-hickory-grove-highlands
  'https://www.stryker.com/us/en/sage/news/2022/stryker-sea-and-mccd-help-clean-up-hickory-grove-highlands.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/3");
    },
  ],
  // stryker-womens-network-at-sage-supports-international-womens-day
  'https://www.stryker.com/us/en/sage/news/2022/stryker-womens-network-at-sage-supports-international-womens-day.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/3");
    },
  ],
  // a-magical-celebration-in-cary
  'https://www.stryker.com/us/en/sage/news/2023/a-magical-celebration-in-cary.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/3");
    },
  ],
  // iu-health-decreases-urinary-catheter-usage-and-cauti-rates
  'https://www.stryker.com/us/en/sage/news/2023/iu-health-decreases-urinary-catheter-usage-and-cauti-rates.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/4");
    },
  ],
  // journey-to-zero-program-helps-protect-healthcare-workers
  'https://www.stryker.com/us/en/sage/news/2023/journey-to-zero-program-helps-protect-healthcare-workers.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/1");
    },
  ],
  // nyc-medical-center-implementation-of-external-female-catheter-av
  'https://www.stryker.com/us/en/sage/news/2023/nyc-medical-center-implementation-of-external-female-catheter-av.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news");
      // the references: the label on its own line, the entries as a numbered list (as in DA)
      inlineReferencesToList(m, d);
    },
  ],
  // shea-oral-care-reduction-in-non-ventilator-associated-pneumonia
  'https://www.stryker.com/us/en/sage/news/2023/shea-oral-care-reduction-in-non-ventilator-associated-pneumonia.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news/sage/4, stryker:content-type/news");
      // the references: the label on its own line, the entries as a numbered list (as in DA)
      inlineReferencesToList(m, d);
    },
  ],
  // study-shows-sepsis-occurred-in-20-percent-of-nv-hap-patients
  'https://www.stryker.com/us/en/sage/news/2023/study-shows-sepsis-occurred-in-20-percent-of-nv-hap-patients.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2");
      // the references: the label on its own line, the entries as a numbered list (as in DA)
      inlineReferencesToList(m, d);
    },
  ],
  // stryker-advances-urology-portfolio-launch-flexible-ureteroscope
  'https://www.stryker.com/us/en/endoscopy/news/stryker-advances-urology-portfolio-launch-flexible-ureteroscope.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:business-unit/endoscopy");
      // the col-8 layout as in DA
      style(m, d, [...m.querySelectorAll('p')].find((p) => txt(p) === 'F88 ureteroscope'), 'image-1-2, col-8');
      style(m, d, find(m, 'p', 'To learn more, visit Stryker'), 'col-8');
    },
  ],
  // sage-launches-new-multi-position-mats-to-help-or-nurses-safely-t
  'https://www.stryker.com/us/en/sage/news/2022/sage-launches-new-multi-position-mats-to-help-or-nurses-safely-t.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/1");
    },
  ],
  // sea-promotes-social-responsibility-with-tree-planting-event-
  'https://www.stryker.com/us/en/sage/news/2022/sea-promotes-social-responsibility-with-tree-planting-event-.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/3");
    },
  ],
  // the-journey-to-zero-program-supports-nurse-safety
  'https://www.stryker.com/us/en/sage/news/2022/the-journey-to-zero-program-supports-nurse-safety.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/1");
    },
  ],
  // study-validates-the-value-of-mobilty-for-older-patients
  'https://www.stryker.com/us/en/sage/news/2023/study-validates-the-value-of-mobilty-for-older-patients.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2");
    },
  ],
  // 2-percent-chlorhexidine-gluconate-cloth-ssi-prevention
  'https://www.stryker.com/us/en/sage/news/2024/2-percent-chlorhexidine-gluconate-cloth-ssi-prevention.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2, stryker:business-unit/SAGE");
    },
  ],
  // aeds-role-in-athletics
  'https://www.stryker.com/us/en/emergency-care/news/2024/aeds-role-in-athletics.html': [
    (m, d) => {
      // like the representative school safety page: body-l, bold H3 subheads, no size styles
      bodyLRepresentative(m, d);
      tags(m, "stryker:business-unit/ems/news/articles, stryker:content-type/news");
      // as in DA: a spacer before the Learn More links, the reference as a paragraph
      spacerBefore(m, d, [...m.querySelectorAll('h3')].find((h) => txt(h) === 'Learn More'), 'spacer');
      mergeWithPrevious(m, find(m, 'p', 'Knowing when to use an AED'));
      const refs = [...m.querySelectorAll('ol')].find((ol) => txt(ol).includes('Rothmier'));
      if (refs) refs.replaceWith(...[...refs.children].map((li) => { const p = d.createElement('p'); p.append(...li.childNodes); return p; }));
    },
  ],
  // introducing-ip-bravoe-a-new-standard-in-or-integration
  'https://www.stryker.com/us/en/endoscopy/news/introducing-ip-bravoe-a-new-standard-in-or-integration.html': [
    (m, d) => {
      // body-l theme: it sets the copy (17.5px) and the italic H2 (the Egyptienne subheads, 21px,
      // 24.5px from 600px), so no p-1-25 / p-1-5 / h2-1-25 size styles
      m.setAttribute('data-meta-theme', 'body-l');
      tags(m, 'stryker:content-type/news, stryker:business-unit/endoscopy');
      style(m, d, find(m, 'p', 'As surgical environments evolve'), null);
      // the closing line: bold only (black Futura bold on stryker.com; bold + italic would be
      // the gold label), its link keeps the link colour
      const close = find(m, 'p', 'The future of');
      style(m, d, close, null);
      close?.querySelectorAll('em').forEach((em) => em.replaceWith(...em.childNodes));
    },
  ],
  // school-safety-staff-communication
  'https://www.stryker.com/us/en/smart-care/news/school-safety-staff-communication.html': [
    (m, d) => {
      // body-l theme (17.5px copy, italic H2 at 21px / 24.5px from 600px); no p-1-25 section
      // size styles: the theme sets the copy size
      m.setAttribute('data-meta-theme', 'body-l');
      tags(m, 'stryker:content-type/news, stryker:business-unit/acute-care/news');
      style(m, d, find(m, 'p', 'In today'), null);
      // a section break before each Heading 3, for space above the subheads
      m.querySelectorAll('h3').forEach((h3) => breakBefore(m, d, h3, null));
      [...m.querySelectorAll('table')].filter(isSectionMetadata).forEach((t) => {
        const row = [...t.querySelectorAll('tr')].find((tr) => txt(tr.cells[0]).toLowerCase() === 'style');
        if (!row) return;
        const rest = txt(row.cells[1]).split(',').map((v) => v.trim()).filter((v) => v && v !== 'p-1-25');
        if (rest.length) row.cells[1].textContent = rest.join(', ');
        else if (t.querySelectorAll('tr').length <= 2) t.remove();
        else row.remove();
      });
    },
  ],
  // how-augmented-reality-can-help-care-teams-plan--design-and-const
  'https://www.stryker.com/us/en/about/news/2024/features/how-augmented-reality-can-help-care-teams-plan--design-and-const.html': [
    (m, d) => {
      // full width with the body-l theme (17.5px copy, italic H2 at 21px / 24.5px from 600px)
      m.setAttribute('data-meta-theme', 'full-width, body-l');
      tags(m, 'stryker:content-type/news/product-bulletins, stryker:content-type/news, stryker:content-type/news/Features, stryker:content-type/news/advanced-digital-healthcare');
      // the full-bleed image row on a light gray band, as in DA
      const cols = blockTable(m, 'columns');
      if (cols && !sectionOf(m, cols).some(isSectionMetadata)) {
        const section = sectionOf(m, cols);
        section[section.length - 1].after(WebImporter.Blocks.createBlock(d, { name: 'Section Metadata', cells: { style: 'full-bleed', background: 'light-gray' } }));
      }
    },
  ],
  // advancing-surgical-education-highlights-from-ispies-at-ircad
  'https://www.stryker.com/us/en/endoscopy/news/advancing-surgical-education-highlights-from-ispies-at-ircad.html': [
    (m, d) => {
      // full width with the body-l theme (17.5px copy); the copy and heading sizes come from the
      // theme and the template, not from size styles
      m.setAttribute('data-meta-theme', 'full-width, body-l');
      tags(m, 'stryker:business-unit/endoscopy, stryker:content-type/news');
      const body = find(m, 'p', 'In mid-October, Endoscopy');
      style(m, d, body, null);
      // the Egyptienne subheads: italic Heading 2
      m.querySelectorAll('h2').forEach((h2) => {
        if (h2.querySelector('em') || !txt(h2)) return;
        const em = d.createElement('em');
        em.append(...h2.childNodes);
        h2.append(em);
      });
      // as in DA: a small spacer, the social share block and a spacer under the title
      const spacer = sectionOf(m, m.querySelector('h1'))[0]?.nextElementSibling?.nextElementSibling;
      if (isSectionMetadata(spacer) && !blockTable(m, 'social share corp')) {
        style(m, d, spacer, 'spacer,small');
        socialShareAfter(m, d, spacer);
        spacerBefore(m, d, body, 'spacer');
      }
    },
  ],
  // ---- long-page-detail-corp ----
  ...Object.fromEntries(['april', 'may', 'december', 'january', 'february', 'march', 'june', 'july', 'november']
    .map((p) => [jr45(p), JR45_TITLE])),
  [jr45('october')]: [
    ...JR45_TITLE,
    (main) => blocks(main, /^columns \(gray-2, headline-serif-copy\)$/)
      .forEach((t) => setVariants(t, ['gray-2', 'headline-copy', 'serif'])),
  ],
  [page('about/corporate-responsibility/employee-benefits-and-resources')]: [
    (main) => setTheme(main, 'xlarge-copy, serif-copy'),
  ],
  [page('nse/products/heavy-duty-attachments/cutting-accessories')]: [
    (main) => setTheme(main, 'large-headlines, xlarge-copy, serif-copy'),
  ],
  [page('nse/products/mis-attachments/accessories')]: [
    (main) => replaceStyle(main, 'tabbed', 'tabbed, light-gray-titles'),
  ],
  [page('nse/products/mis-attachments/cutting-accessories')]: [
    (main) => blocks(main, /^columns \(columns 67 33, gray last, plain-bold\)$/)
      .forEach((t) => setVariants(t, ['columns 67 33', 'product-details'])),
    (main) => blocks(main, /^columns \(stack\)$/).forEach((t) => addVariants(t, 'product-names')),
  ],
  [page('training-and-education/medical-and-surgical-equipment--/endoscopy/medical-education/resources/colorectal-surgery')]: [
    (main) => blocks(main, /^columns \(product-names, xlarge-copy\)$/).forEach((t) => setVariants(t, ['xlarge-copy'])),
  ],
  [page('training-and-education/medical-and-surgical-equipment--/endoscopy/medical-education/resources/plastic-surgery')]: [
    // the video title on one heading ("The Ergonomics and Utility of SPY-PHI")
    (main) => withText(main, 'h3', 'The Ergonomics and Utility').forEach((h) => {
      const next = h.nextElementSibling;
      if (next?.tagName !== 'H3' || norm(next.textContent) !== 'of SPY-PHI') return;
      h.querySelector('strong').textContent = 'The Ergonomics and Utility of SPY-PHI';
      next.remove();
    }),
  ],
  [page('training-and-education/medical-and-surgical-equipment--/neurosurgical/medical-education/events')]: [
    (main) => blocks(main, /^columns$/).forEach((t) => addVariants(t, 'event-cards')),
  ],
  [page('training-and-education/orthopaedics/joint-replacement/OR_Staff')]: [
    (main) => withText(main, 'h5', 'Want more Mako educational information?')
      .forEach((h) => boldHeading(rename(h, 'h3'))),
    (main) => setTheme(main, 'large-headlines, xlarge-copy, or-staff'),
  ],
  ...Object.fromEntries(['accelerate', 'assist', 'assure'].map((p) => [
    page(`spine/products/bacs-balance-acs/index/${p}`), [
      (main) => heroes(main).forEach((t) => addVariants(t, 'fixed-title')),
      (main) => setTheme(main, 'bacs'),
    ]])),
  [page('training-and-education/orthopaedics/spine/spine-medical-education/on-demand-webinars')]: [
    (main) => named(main, 'local nav corp (border)').forEach((t) => setVariants(t, ['overlay'])),
    (main) => named(main, 'marketo form').forEach((t) => setVariants(t, ['two-thirds'])),
  ],
  [page('training-and-education/orthopaedics/trauma-extremities/teach/TEACH-Landing-Page/TEACH-Thank-You')]: [
    (main) => named(main, 'columns (columns 50 50)').forEach((t) => addVariants(t, 'page-title')),
    (main) => replaceStyle(main, 'separator, image-link, center', 'image-link, center'),
  ],
  [page('training-and-education/neurotechnology/neurovascular/skill/skill-connect')]: [
    (main) => heroes(main).forEach((t) => addVariants(t, 'fixed-title')),
    (main) => named(main, 'columns (columns 50 50, large-copy)').forEach((t) => addVariants(t, 'lowered-text')),
    (main) => setTheme(main, 'large-copy, skill'),
  ],
  [page('training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities')]: [
    // the hero section without a style, and no spacer section after it
    (main) => metaWithStyle(main, 'white-text').forEach((t) => t.remove()),
    (main) => metaWithStyle(main, 'spacer').slice(0, 1).forEach(removeEmptySection),
    (main) => named(main, 'columns (stack)').forEach((t) => addVariants(t, 'course-boxes')),
    (main) => setTheme(main, 'large-headlines, te-vlc'),
  ],
  // ---- step 3b pages (see the helpers above page()) ----
  // ThermaClear: the 43.75px Futura bold lines are headline-box Heading 3 lines (49px, the
  // nearest level), the 24.5px intro the theme `xxlarge-copy`, the dark gradient demo box
  // Panel `dark`, the cells' 28px Egyptienne lines Heading 3 + Italic
  [page('endoscopy/products/thermaclear')]: [
    (main, doc) => {
      const [first] = linesTo(main, ['Next generation fluid management', 'Designed for efficiency in urologic procedures'], 'h3');
      if (first) style(main, doc, first, 'headline-box, center');
    },
    (main, doc) => {
      const [first] = linesTo(main, ['Sleek.', 'Powerful.', 'Designed with you in mind.'], 'h3');
      if (first) style(main, doc, first, 'separator, headline-box');
    },
    (main, doc) => {
      const p = withText(main, 'p', 'Fluid management, made easy.')[0];
      if (!p) return;
      breakBefore(main, doc, p, 'headline-box');
      rename(p, 'h3');
    },
    (main) => blocks(main, /^panel \(left, large-titles\)$/).forEach((t) => addVariants(t, 'dark')),
    (main) => blocks(main, /^columns \(columns[- ]50[- ]50, large-titles/).forEach(cellSubtitles),
    // the source gaps (1440px): hero → first line 397px, the box → intro 107px, the demo box
    // 5% + 5% of the row above and below it (about 140px), the closing lines → the cells 122px
    (main) => dropSpacerAfter(main, heroes(main)[0]),
    (main) => dropSpacerAfter(main, withText(main, 'h3', 'Next generation fluid management')[0]),
    (main) => dropSpacerAfter(main, withText(main, 'h3', 'Sleek.')[0]),
    (main, doc) => blocks(main, /^panel \(/).slice(0, 1).forEach((t) => spacerBefore(main, doc, t, 'spacer, xxlarge')),
    (main, doc) => blocks(main, /^video\b/).slice(0, 1).forEach((t) => spacerBefore(main, doc, t, 'spacer, xxlarge')),
    formTwoPerRow,
    (main) => addThemes(main, 'large-headlines', 'xxlarge-copy'),
  ],
  // 1788 Platform (general surgery, thoracic, urology): the 35px lines (Egyptienne + gold
  // Futura) headline-box Heading 4 (2.5vw), the 28px Egyptienne paragraphs headline-box
  // Heading 2 (2vw), the cells' 28px two-tone titles Heading 2 in Columns `large-titles`
  [page('endoscopy/products/1788-platform/general-surgery')]: [
    (main) => deadAnchors(main, '#about'),
    (main, doc) => {
      const head = boxLine(main, doc, lineStarting(main, 'Experience a new wave of'), 'h4');
      // its Bold + Italic words on the second line, as on the source
      const bold = head && [...head.childNodes].find((n) => n.nodeType === 1 && n.querySelector?.('strong, em'));
      const strong = head && (bold || head.querySelector('strong, em'));
      // (the source's line break sits inside the Bold + Italic words, where the page drops it)
      head?.querySelectorAll('strong > br:first-child, em > br:first-child').forEach((br) => br.remove());
      if (strong && !head.querySelector('br')) {
        let top = strong;
        while (top.parentElement && top.parentElement !== head) top = top.parentElement;
        top.before(doc.createElement('br'));
        const w = doc.createTreeWalker(top, 4);
        const t = w.nextNode();
        if (t) t.textContent = t.textContent.trimStart();
      }
      boxLine(main, doc, lineStarting(main, 'Equipped with the ability'), 'h2');
    },
    (main, doc) => ['Fluorescence Imaging,', '1788 Platform: laparoscopic', '1788 Platform: clinical footage']
      .forEach((t) => boxLine(main, doc, lineStarting(main, t), 'h4', ['no-arrow'])),
    (main, doc) => boxLine(main, doc, lineStarting(main, 'The use of fluorescence imaging'), 'h2'),
    (main) => blocks(main, /^columns \(columns[- ]50[- ]50, xlarge-serif-copy\)$/).forEach((t) => {
      t.querySelectorAll('td > p').forEach((el) => {
        if (el.querySelector(':scope > em > strong, :scope > strong > em') && el.querySelector('br')) rename(el, 'h2');
      });
      addVariants(t, 'large-titles');
    }),
    formTwoPerRow,
    (main) => addThemes(main, 'large-headlines'),
  ],
  [page('endoscopy/products/1788-platform/thoracic')]: [
    (main, doc) => ['The 1788 Platform is cleared', 'CYTALUX, manufactured by']
      .forEach((t) => boxLine(main, doc, lineStarting(main, t), 'h2', ['spacer'])),
    (main) => blocks(main, /^columns \(columns[- ]50[- ]50\)$/).forEach((t) => addVariants(t, 'xlarge-serif-copy')),
    formTwoPerRow,
    (main) => addThemes(main, 'large-headlines'),
  ],
  [page('endoscopy/products/1788-platform/urology')]: [
    (main, doc) => {
      const intro = lineStarting(main, 'Introducing the 1788 Platform, now equipped');
      const cta = intro && sectionOf(main, intro).find((el) => el.tagName === 'P' && el !== intro);
      boxLine(main, doc, intro, 'h2', ['cta-inset']);
      if (cta) breakBefore(main, doc, cta, 'cta-inset');
    },
    (main, doc) => ['Now Available:', 'The future,', 'Introducing Tone Mode']
      .forEach((t) => boxLine(main, doc, lineStarting(main, t), 'h4')),
    formTwoPerRow,
    (main) => addThemes(main, 'large-headlines', 'xlarge-copy', 'serif-copy'),
  ],
  // iSuite (Connected OR, ProCare, room design): the 35px lines headline-box Heading 4, the
  // 42px (3vw) title Heading 3; the 8vw counters the cells' gold Heading 1 stat numbers (9vw);
  // the purple / teal / navy / grey titles in the text colour (no accent colour layer)
  [page('communications/systems/-isuite-experience/connected-or-operating-system')]: [
    (main, doc) => boxLine(main, doc, lineStarting(main, 'Our Connected OR platform optimizes'), 'h4'),
    (main) => {
      const h = lineStarting(main, 'Innovation that empowers outcomes');
      if (h) rename(h, 'h3');
    },
    (main) => blocks(main, /^columns \(xlarge-copy\)$/).forEach((t) => t.querySelectorAll('td > h2').forEach((h) => {
      if (/^[\d.]+$/.test(norm(h.textContent)) && h.querySelector('em, strong')) rename(h, 'h1');
    })),
    // the 24.5px Egyptienne line before the 3D experience link: Heading 2 + Italic
    (main, doc) => {
      const p = lineStarting(main, 'Your customized integrated OR ecosystem');
      if (!p) return;
      const h = rename(p, 'h2');
      const em = doc.createElement('em');
      em.append(...h.childNodes);
      h.append(em);
      while (em.lastChild?.nodeName === 'BR') em.lastChild.remove();
    },
    (main, doc) => {
      const title = lineStarting(main, 'Contact a Communications Sales Rep');
      const form = named(main, 'marketo form')[0];
      if (!title || !form) return;
      breakBefore(main, doc, form, '');
      boxLine(main, doc, title, 'h2');
    },
  ],
  [page('communications/systems/-isuite-experience/procare-services')]: [
    (main) => blocks(main, /^columns$/).forEach((t) => {
      if (t.querySelector('td > h3')) addVariants(t, 'plain-bold');
    }),
    (main, doc) => boxLine(main, doc, lineStarting(main, 'Learn more about out ProCare'), 'h4'),
    formTwoPerRow,
  ],
  [page('communications/systems/-isuite-experience/room-design')]: [
    (main, doc) => {
      const head = boxLine(main, doc, lineStarting(main, 'Design your OR with Stryker'), 'h4');
      const next = head && lineStarting(main, 'We know the importance of OR design');
      if (next) breakBefore(main, doc, next, '');
    },
    (main, doc) => boxLine(main, doc, lineStarting(main, 'Streamlined OR design process'), 'h4'),
    formTwoPerRow,
    (main) => addThemes(main, 'large-headlines', 'xlarge-copy', 'serif-copy'),
  ],
  // Mako SmartRobotics overview: the 2vw intro lines headline-box Heading 2; the line above the
  // hero image ("Are you ready for more?", the source carousel slide's own text, not imported)
  // a Heading 2 + Italic of its own; the gold bands' 31.5px white titles Heading 2 in the text
  // colour; "Mako 4" (3vw) headline-box Heading 3, "One system…" (2vw) Heading 2, "Integrated
  // with the Q Guidance System" (2.5vw) Heading 4; the 21px copy `xlarge-copy` (the fragment
  // keeps `large-copy`); the 24.5px Egyptienne title Heading 2 + Italic; the gold "MICS 3" title
  // Heading 3 (24.5px: no Columns level, the nearest)
  [page('joint-replacement/systems/Mako_SmartRobotics_Overview')]: [
    (main, doc) => {
      const first = lineStarting(main, 'More procedures.');
      boxLine(main, doc, first, 'h2');
      boxLine(main, doc, lineStarting(main, 'The next generation of Mako'), 'h2');
    },
    (main, doc) => {
      const hero = heroes(main)[0];
      if (!hero || withText(main, 'h2', 'Are you ready for more?').length) return;
      const h = doc.createElement('h2');
      const em = doc.createElement('em');
      em.textContent = 'Are you ready for ';
      const strong = doc.createElement('strong');
      strong.textContent = 'more';
      h.append(em, strong, '?');
      hero.before(h, doc.createElement('hr'));
    },
    (main) => ['More applications in a single system', 'More innovation to help improve your experience',
      'More integrated technologies'].forEach((t) => withText(main, 'h3', t).forEach((h) => rename(h, 'h2'))),
    (main) => {
      const h = lineStarting(main, 'Introducing the latest advancements in SmartRobotics');
      if (h && !h.querySelector(':scope > em:only-child')) {
        const em = h.ownerDocument.createElement('em');
        em.append(...h.childNodes);
        h.append(em);
      }
    },
    (main, doc) => {
      const mako4 = withText(main, 'p', 'Mako 4')[0];
      const one = lineStarting(main, 'One system.');
      const cells = mako4 && blocks(main, /^columns \(columns[- ]33[- ]67\)$/)[0];
      const q = lineStarting(main, 'Integrated with the');
      const qText = lineStarting(main, 'The Q Guidance System - an advanced');
      if (!mako4 || !one || !cells || !q || !qText) return;
      breakBefore(main, doc, cells, 'full-bleed');
      breakBefore(main, doc, q, 'full-bleed, headline-box');
      breakBefore(main, doc, qText, 'full-bleed');
      boxLine(main, doc, mako4, 'h3');
      rename(one, 'h2');
      // all Futura bold on the source: its plain words Bold too
      const h4 = rename(q, 'h4');
      [...h4.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).forEach((n) => wrap(n, 'strong'));
      addVariants(cells, 'xlarge-copy');
    },
    (main) => withText(main, 'h2', 'MICS 3').forEach((h) => rename(h, 'h3')),
    // the Mako Spine / MICS 3 cells' 17.5px copy
    (main) => blocks(main, /^columns \(columns[- ]50[- ]50\)$/)
      .filter((t) => /MICS 3/.test(t.textContent)).forEach((t) => addVariants(t, 'large-copy')),
    (main) => addThemes(main, 'large-headlines', 'large-copy', 'xlarge-copy'),
  ],
  // step 3b (2026-12-03): the commitments fragment's Large Headlines (the 2.5vw "Together with
  // our customers…" box, the 3vw gold `gold-titles` Heading 3) need the page theme
  // `large-headlines`: a fragment has no page metadata of its own
  [page('about/corporate-responsibility/overview')]: [
    (main) => setTheme(main, [main.getAttribute('data-semantic-theme'), 'large-headlines'].filter(Boolean).join(', ')),
  ],
  [page('about/corporate-responsibility/giving-back')]: [
    // the intro: a paragraph, the Bold Heading 3 "Stryker’s global support", a paragraph
    (main, doc) => [...main.querySelectorAll('p')].filter((el) => [...el.querySelectorAll(':scope > strong')]
      .some((b) => norm(b.textContent) === 'Stryker’s global support')).forEach((para) => {
      const bold = [...para.querySelectorAll(':scope > strong')].find((b) => norm(b.textContent) === 'Stryker’s global support');
      const before = doc.createElement('p');
      const after = doc.createElement('p');
      const kids = [...para.childNodes];
      const at = kids.indexOf(bold);
      before.append(...kids.slice(0, at));
      after.append(...kids.slice(at + 1));
      [before, after].forEach((el) => {
        el.querySelectorAll(':scope > br').forEach((br) => br.remove());
        el.normalize();
        el.childNodes.forEach((n) => {
          if (n.nodeType === 3) n.textContent = n.textContent.trim();
        });
      });
      const h3 = doc.createElement('h3');
      h3.append(bold);
      para.replaceWith(before, h3, after);
    }),
  ],
  [page('surgical-technologies/services/instruments/contact-information')]: [
    (main) => posterSize(main, 'AdobeStock_275515599-AVS', 1464, 824),
    (main) => named(main, 'columns (blue all)').forEach((t) => {
      setVariants(t, ['blue-all', 'contact-boxes']);
      t.querySelectorAll('td > p').forEach((para) => {
        if (/Opt\. 2 Then Opt\. [23]\s*\S+@stryker\.com$/.test(norm(para.textContent))) splitLastLine(para);
      });
    }),
  ],
  [page('surgical-technologies/services/instruments/new-accounts')]: [
    (main) => posterSize(main, 'AdobeStock_313522943-AVS', 1464, 824),
    // the headline box: the title, then its line as a paragraph (plain)
    (main) => [...main.querySelectorAll('h3')].filter((h) => norm(h.textContent).startsWith('New Accounts To Request'))
      .forEach((h) => {
        const kids = [...h.childNodes];
        const br = h.querySelector(':scope > br');
        const line = kids.slice(kids.indexOf(br) + 1).find((n) => norm(n.textContent));
        if (line?.nodeName === 'EM') line.replaceWith(...line.childNodes);
        splitFirstLine(h, 'h3');
      }),
    (main) => replaceStyle(main, 'headline-box, blue', 'headline-box, blue, gold-titles'),
  ],
  [page('surgical-technologies/services/instruments/tech-support')]: [
    (main) => posterSize(main, 'AdobeStock_280821945-AVS', 1464, 824),
    (main) => named(main, 'columns (columns 67 33, blue all, headline-copy)').forEach((t) => {
      setVariants(t, ['columns 67 33', 'blue-all', 'contact-boxes']);
      const cells = t.querySelectorAll('tr:nth-child(2) > td');
      // the first cell: the Heading 2 title (Bold "Tech", plain "Support"), then its text
      const lead = cells[0]?.querySelector(':scope > p');
      if (lead) splitFirstLine(lead, 'h2', unItalic);
      cells[1]?.querySelectorAll(':scope > p').forEach((para) => {
        if (/Opt\. 2 Then Opt\. 3\s*\S+@stryker\.com$/.test(norm(para.textContent))) splitLastLine(para);
      });
    }),
    (main) => withText(main, 'h2', 'Products').forEach((h) => {
      const em = h.querySelector(':scope > em');
      if (em) rename(em, 'u');
    }),
  ],
  [page('training-and-education/neurotechnology/neurovascular/skill/skill-assist-max')]: [
    (main) => heroes(main).forEach((t) => addVariants(t, 'fixed-title')),
    (main) => named(main, 'panel (gold)').forEach((t) => addVariants(t, 'spaced')),
    (main) => named(main, 'accordion (large-copy)').forEach((t) => addVariants(t, 'blue-titles')),
    (main) => setTheme(main, 'large-copy, skill'),
  ],
  [page('training-and-education/orthopaedics/spine/spine-medical-education/events')]: [
    (main) => named(main, 'local nav corp (border)').forEach((t) => setVariants(t, ['overlay'])),
    // the MedEd banner title without the source's blank lines and "\" lines
    (main) => [...main.querySelectorAll('h2')].filter((h) => norm(h.textContent) === '\\ MedEd Events')
      .forEach((h) => {
        h.querySelectorAll(':scope > br').forEach((br) => br.remove());
        [...h.querySelectorAll(':scope > strong')].filter((b) => norm(b.textContent) === '\\').forEach((b) => b.remove());
        h.normalize();
        [...h.childNodes].filter((n) => n.nodeType === 3 && !norm(n.textContent)).forEach((n) => {
          if (n === h.firstChild || n === h.lastChild) n.remove();
        });
        const next = h.nextElementSibling;
        if (next?.tagName === 'P' && norm(next.textContent) === '\\') next.remove();
      }),
    (main) => setTheme(main, 'spine-meded'),
  ],
  [page('training-and-education/orthopaedics/spine/spine-medical-education/contact')]: [
    (main) => named(main, 'local nav corp (border)').forEach((t) => setVariants(t, ['overlay'])),
    (main) => named(main, 'marketo form').forEach((t) => setVariants(t, ['with-aside'])),
    (main) => [...main.querySelectorAll(':scope > p')].filter((el) => norm(el.textContent).startsWith('Questions? Contact'))
      .forEach((el) => addSectionStyle(el, 'p-2')),
    (main) => setTheme(main, 'xlarge-copy, serif-copy, spine-meded'),
  ],
  [page('training-and-education/orthopaedics/joint-replacement/Medical_Education_Landing_Page/Mako_Refreshers_Page')]: [
    // the title, then its text as a paragraph (plain)
    (main) => [...main.querySelectorAll('h1')].filter((h) => norm(h.textContent).startsWith('Join us for one'))
      .forEach((h) => splitFirstLine(h, 'h1', (n) => n)),
    (main) => [...main.querySelectorAll('p')].filter((el) => norm(el.textContent).startsWith('Each virtual course'))
      .forEach((el) => [...el.querySelectorAll(':scope > em')].forEach((em) => em.replaceWith(...em.childNodes))),
    (main) => named(main, 'columns (dark lead, large-titles, large-subtitles, large-copy)')
      .forEach((t) => setVariants(t, ['dark-lead', 'course-cards'])),
    (main) => [...main.querySelectorAll('p')].filter((el) => norm(el.textContent) === 'Together with our customers, we are driven to make healthcare better.')
      .forEach((el) => {
        const h3 = rename(el, 'h3');
        const em = h3.ownerDocument.createElement('em');
        em.textContent = norm(h3.textContent);
        h3.replaceChildren(em);
      }),
    (main) => setTheme(main, 'large-headlines, mako-refreshers'),
  ],
  [page('nse/products/heavy-duty-attachments/accessories')]: [
    (main) => named(main, 'columns (columns 67 33, left border bottom)').forEach((t) => {
      addVariants(t, 'product-intro');
      const first = t.querySelector('tr:nth-child(2) > td > p');
      if (first && norm(first.textContent) === norm(first.querySelector(':scope > strong')?.textContent)) rename(first, 'h2');
    }),
  ],
  [page('training-and-education/neurotechnology/neurovascular/skill/training-centers')]: [
    (main) => heroes(main).forEach((t) => addVariants(t, 'fixed-title')),
    (main) => [...main.querySelectorAll(':scope > h2')].filter((h) => norm(h.textContent) === 'Advancing your procedural skills')
      .forEach((h) => sectionBefore(h, 'spacer, large')),
    (main) => named(main, 'columns (columns 50 50, large-copy)').forEach((t) => addVariants(t, 'lowered-text-m')),
    (main) => replaceStyle(main, 'center', 'center, p-1-5', 0),
    (main) => withText(main, 'h4', 'Salt Lake City, UT').filter((h) => h.parentElement === main)
      .forEach((h) => sectionBefore(h, 'spacer')),
    (main) => setTheme(main, 'large-headlines, large-copy, skill'),
  ],
  [page('training-and-education/neurotechnology/neurovascular/skill/centers-of-excellence')]: [
    (main) => heroes(main).forEach((t) => addVariants(t, 'fixed-title')),
    (main) => named(main, 'video').slice(0, 1).forEach((t) => sectionBefore(t, 'spacer, large')),
    (main) => posterSize(main, 'SKILL%20COE_V3-1-AVS', 1380, 776),
    (main) => named(main, 'columns (columns 50 50, large-copy)').forEach((t) => addVariants(t, 'lowered-text')),
    (main) => named(main, 'panel (gold)').filter((t) => norm(t.textContent).includes('These days, young neurointerventionalists'))
      .forEach((t) => addVariants(t, 'quote')),
    (main) => withText(main, 'p', 'Contact your local representative to find out more!').forEach((el) => rename(el, 'h2')),
    (main) => setTheme(main, 'large-copy, skill'),
  ],
  [page('training-and-education/neurotechnology/neurovascular/skill/neuroelite-fellows-program')]: [
    (main) => heroes(main).forEach((t) => addVariants(t, 'fixed-title')),
    (main) => replaceStyle(main, 'separator', 'separator, h2-1-25', 0),
    (main) => named(main, 'panel (gold)').forEach((t) => addVariants(t, 'spaced')),
    (main) => named(main, 'columns (columns 50 50, large-copy)').forEach((t) => addVariants(t, 'lowered-text')),
    // the gold-lead row a section of its own
    (main, doc) => named(main, 'columns (columns 50 50, gold lead, large-copy)').forEach((t) => {
      setVariants(t, ['columns 50 50', 'gold-lead-copy', 'lowered-text-m']);
      if (t.previousElementSibling?.tagName === 'TABLE') t.before(doc.createElement('hr'));
    }),
    // "SKILL MedEd curriculum" and its image in sections of their own
    (main, doc) => withText(main, 'h2', 'SKILL MedEd curriculum').filter((h) => h.parentElement === main)
      .forEach((h) => { if (h.nextElementSibling?.tagName === 'P') h.after(doc.createElement('hr')); }),
    (main) => setTheme(main, 'large-headlines, large-copy, skill'),
  ],
  [page('training-and-education/neurotechnology/neurovascular/skill/e-lab')]: [
    (main) => heroes(main).forEach((t) => {
      setVariants(t, ['banner', 'third-text', 'fixed-xlarge-title']);
      t.querySelectorAll('h2').forEach((h) => {
        if (norm(h.textContent) !== 'e-Lab') return;
        const title = rename(h, 'h1');
        title.querySelectorAll('br').forEach((br) => br.remove());
        dropBlankText(title);
      });
    }),
    (main) => [...main.querySelectorAll(':scope > h1')].filter((h) => norm(h.textContent) === 'A 24/7 online training platform')
      .forEach((h) => rename(h, 'h2')),
    (main) => named(main, 'columns (columns 50 50, large-copy)').forEach((t) => addVariants(t, 'lowered-text-s')),
    (main, doc) => named(main, 'columns (columns 50 50, gold lead, large-copy)').forEach((t) => {
      if (t.previousElementSibling?.tagName === 'TABLE') t.before(doc.createElement('hr'));
    }),
    (main) => withText(main, 'h3', 'The SKILL e-Lab offers what you need').forEach((h) => {
      const b = h.querySelector(':scope > strong');
      if (b && !b.querySelector('em')) {
        const em = h.ownerDocument.createElement('em');
        em.append(...b.childNodes);
        b.append(em);
      }
    }),
    (main) => setTheme(main, 'large-headlines, large-copy, skill'),
  ],
  [page('training-and-education/orthopaedics/foot-and-ankle/patient-marketing-toolkit/bunion')]: TOOLKIT('Bunion'),
  [page('training-and-education/orthopaedics/foot-and-ankle/patient-marketing-toolkit/total-ankle-replacement')]:
    TOOLKIT('Total Ankle Replacement'),
  [page('training-and-education/medical-and-surgical-equipment--/endoscopy/medical-education/ispies')]: [
    // the title row: the Heading 1, its date a plain Heading 2 (Columns `large-headline`, `title`)
    (main) => named(main, 'columns (columns 50 50)').forEach((t) => {
      setVariants(t, ['columns 50 50', 'large-headline', 'title']);
      t.querySelectorAll('h1').forEach((h) => {
        splitFirstLine(h, 'h1');
        const date = t.querySelector('h1 + p');
        if (!date) return;
        const h2 = rename(date, 'h2');
        h2.querySelectorAll('em').forEach((em) => em.replaceWith(...em.childNodes));
      });
    }),
    // the "Where: … | When: …" lines as Heading 2 headline boxes
    (main) => [...main.querySelectorAll(':scope > p')].filter((el) => norm(el.textContent).startsWith('Where: IRCAD'))
      .forEach((el) => addSectionStyle(rename(el, 'h2'), 'headline-box')),
    (main) => setTheme(main, 'large-headlines, xxlarge-copy, serif-copy'),
  ],
  [page('training-and-education/orthopaedics/spine/spine-medical-education/resources')]: [
    (main) => named(main, 'local nav corp (border)').forEach((t) => setVariants(t, [])),
    (main) => named(main, 'columns (columns-67-33, gold-first, large-serif-copy)').forEach((t, i) => {
      setVariants(t, ['columns-67-33', 'gold-headline-first', 'large-serif-copy']);
      if (i === 0) addSectionStyle(t, 'spaced-items');
    }),
    (main) => replaceStyle(main, 'spacer', 'spacer, large', 0),
    (main) => [...main.querySelectorAll('p')].filter((el) => norm(el.textContent).startsWith('The goal of this program'))
      .forEach((el) => {
        const b = el.querySelector(':scope > strong');
        if (!b || b.querySelector('em')) return;
        const em = el.ownerDocument.createElement('em');
        em.append(...b.childNodes);
        b.append(em);
      }),
    // the two S2S list titles: Heading 2 lines, the plain words Italic (Columns `large-titles`)
    (main) => named(main, 'columns (columns-50-50, large-serif-copy)').forEach((t) => {
      addVariants(t, 'large-titles');
      [...t.querySelectorAll('p')].filter((el) => /^(Highlights of each interactive|Routine) S2S/.test(norm(el.textContent)))
        .forEach((el) => {
          const h2 = rename(el, 'h2');
          [...h2.childNodes].filter((n) => n.nodeType === 3 && norm(n.textContent)).forEach((n) => {
            n.textContent = norm(n.textContent);
            wrap(n, 'em');
          });
        });
    }),
    (main) => setTheme(main, 'large-headlines, spine-meded'),
  ],
  [page('about/corporate-responsibility/environmental-programs')]: [
    (main) => named(main, 'columns (columns 50 50, boxed all, serif)')
      .forEach((t) => setVariants(t, ['columns 50 50', 'boxed-all', 'goal-cards'])),
    (main) => blocks(main, /^columns \(stack, image border(, large-copy)?\)$/)
      .forEach((t) => setVariants(t, ['image-border', 'large-copy'])),
    // the section titles teal (`teal-titles`)
    (main) => [...main.querySelectorAll(':scope > h3')].filter((h) => /^(Stryker’s locations using renewable energy|Design for sustainability)/.test(norm(h.textContent)))
      .forEach((h) => addSectionStyle(h, 'teal-titles')),
    // the five procurement items: one Columns row (`product-names`, `large-copy`)
    (main, doc) => {
      const first = [...main.querySelectorAll(':scope > p')].find((el) => el.querySelector('a[href*="/hydro-V2"]'));
      if (!first) return;
      const cells = [];
      let node = first;
      while (node && node.tagName === 'P' && cells.length < 5) {
        const image = node;
        const label = node.nextElementSibling;
        node = label?.nextElementSibling;
        cells.push([image, label]);
      }
      const table = lpdBlockTable(doc, 'Columns (product-names, large-copy)', [...cells, []]);
      (node || first).before(table);
    },
    // one `spacer, large` section before "Design for sustainability" and before "Employee
    // engagement on sustainability"
    (main) => [...main.querySelectorAll(':scope > h3')].filter((h) => /^(Design for sustainability|Employee engagement on sustainability)/.test(norm(h.textContent)))
      .forEach((h) => {
        const [nearest, next] = spacerSectionsBefore(h);
        if (!nearest || !next) return;
        if (norm(h.textContent).startsWith('Design')) {
          nearest.querySelector('tr:nth-child(2) > td:last-child').textContent = 'spacer, large';
          removeEmptySection(next);
        } else {
          next.querySelector('tr:nth-child(2) > td:last-child').textContent = 'spacer, large';
          removeEmptySection(nearest);
        }
      }),
    // "Doing more with less…": a Bold Heading 4 subtitle above the rule line
    (main) => [...main.querySelectorAll(':scope > p')].filter((el) => norm(el.textContent).startsWith('Doing more with less through additive manufacturing'))
      .forEach((el) => {
        const b = el.querySelector(':scope > strong');
        const br = el.querySelector(':scope > br');
        if (!b || !br) return;
        const h4 = el.ownerDocument.createElement('h4');
        h4.append(b);
        dropBlankText(el);
        br.remove();
        el.before(h4);
      }),
  ],
  [page('training-and-education/orthopaedics/joint-replacement/Mako_surgeon_campaign')]: [
    // the hero: the two title lines, then the text as a paragraph (plain)
    (main, doc) => [...main.querySelectorAll('h1')].filter((h) => norm(h.textContent).startsWith('Know more. Cut less.'))
      .forEach((h) => {
        const brs = [...h.querySelectorAll(':scope > br')];
        const second = brs.find((br) => br.nextSibling?.nodeName === 'BR');
        if (!second) return;
        const para = doc.createElement('p');
        const kids = [...h.childNodes];
        const rest = kids.slice(kids.indexOf(second) + 2);
        second.nextSibling.remove();
        second.remove();
        rest.forEach((n) => {
          if (n.nodeName === 'EM') para.append(...n.childNodes);
          else if (norm(n.textContent)) para.append(n);
          else n.remove();
        });
        para.normalize();
        para.childNodes.forEach((n) => { if (n.nodeType === 3) n.textContent = n.textContent.replace(/\s+/g, ' '); });
        trimLead(para);
        if (h.lastChild?.nodeType === 3 && !norm(h.lastChild.textContent)) h.lastChild.remove();
        h.after(para);
      }),
    (main) => posterSize(main, 'JR_2021_Dig_Media_campaign_video_banner-1', 1380, 776),
    (main) => ['MAKTKA_VA_39-1', 'MKOTHA_VA_20-1', 'MAKPKA_VA_32-1'].forEach((v) => posterSize(main, v, 440, 248)),
    // the section titles Heading 3 (Bold), the training academy line a Heading 2
    (main) => ['Know more', 'Cut less', 'See Mako in action', 'Turn data into insights and insights into action']
      .forEach((text) => withText(main, 'h4', text).forEach((h) => boldHeading(rename(h, 'h3')))),
    (main) => [...main.querySelectorAll('h4')].filter((h) => norm(h.textContent).startsWith('For more procedural videos'))
      .forEach((h) => rename(h, 'h2')),
    // the key clinical studies accordions (`large-titles`): a Total Knee / Total Hip panel's
    // title is one Heading 2 (the gold product, Bold "key clinical studies", the topic on its own
    // line; Partial Knee keeps its two paragraphs), the study labels Heading 4
    (main, doc) => named(main, 'accordion (large-copy)').forEach((t) => {
      addVariants(t, 'large-titles');
      [...t.querySelectorAll('p')].filter((el) => /^Mako Total (Knee|Hip) key clinical studies$/.test(norm(el.textContent))
        && el.nextElementSibling?.tagName === 'P' && el.nextElementSibling.querySelector(':scope > strong')
        && norm(el.nextElementSibling.textContent) === norm(el.nextElementSibling.querySelector(':scope > strong').textContent))
        .forEach((el) => {
          const topic = el.nextElementSibling;
          const h2 = doc.createElement('h2');
          h2.append(...el.childNodes, doc.createElement('br'), topic.querySelector(':scope > strong'));
          topic.remove();
          el.replaceWith(h2);
        });
      t.querySelectorAll('h5').forEach((h) => rename(h, 'h4'));
    }),
    (main) => setTheme(main, 'large-headlines, xlarge-copy, mako-campaign'),
  ],
  ...Object.fromEntries(['august', 'september', 'season-2/december', 'season-2/february',
    'season-2/november', 'season-2/october', 'season-2/september', 'season-3/april',
    'season-3/february', 'season-3/january', 'season-3/july', 'season-3/june', 'season-3/march']
    .map((p) => [jr45(p), JR45_BOX])),
};

const FRAGMENT_CORRECTIONS = {
  // '<fragment document path, e.g. fragments/authors/jane-doe>': [(fragment, document) => { ... }],
};

const pageKey = (u) => {
  try { const { origin, pathname } = new URL(u); return `${origin}${pathname.replace(/\/$/, '')}`; }
  catch { return u; }
};

// The fragment's document path as the import saves it: no `.`, empty or trailing segments.
const fragmentKey = (p) => String(p).replace(/\\/g, '/').replace(/\.plain\.html$/, '').split('/')
  .reduce((parts, part) => {
    if (part === '..') parts.pop();
    else if (part && part !== '.') parts.push(part);
    return parts;
  }, [])
  .join('/');

/* ---- patient-story video pages: the theme of their video row (in the page or its article
   fragment). news-video-quote: the row in the Jesse structure (plain `video-text`, the intro
   an italic Heading 3, the gold quote marks Bold + Italic); news-video: the rows with a title
   or a plain intro in the grey box, or a blue quote box, which news-video-quote does not
   style yet ---- */
const NEWS_VIDEO_THEMES = {
  'about/news/2023/features/carolyn-s-mako-total-hip-surgery-story': 'full-width, news-video-quote',
  'about/news/2023/features/restoring-form--function-and-hope---emily-s-jaw-replacement': 'full-width, news-video-quote',
  'about/news/2022/features/springing-into-action---andy-s-sudden-cardiac-arrest-story': 'full-width, news-video-quote',
  'about/news/2023/features/celebrating-four-years-jordans-sudden-cardiac-arrest-story': 'full-width, news-video',
  'about/news/features/committed-to-advancing-care-for-sarcoma': 'full-width, news-video',
  'about/news/2023/features/knowing-the-warning-signs-of-sudden-cardiac-arrest-helped-saved-': 'full-width, news-video-quote',
  'about/news/2023/features/defying-the-odds': 'full-width, news-video',
  'about/news/2023/features/katherine-s-catastrophic-stroke-survivor-story': 'full-width, news-video-quote',
  'about/news/2023/features/taking-action': 'full-width, news-video',
};
Object.entries(NEWS_VIDEO_THEMES).forEach(([path, theme]) => {
  const url = `${SRC}${path}.html`;
  CORRECTIONS[url] = [...(CORRECTIONS[url] || []), (m) => {
    m.setAttribute('data-meta-theme', theme);
    // a video row in the page itself sets its own theme (news-detail-sections.js): this one
    m.setAttribute('data-news-theme', theme);
  }];
});
// Sarcoma: its video row keeps the blue quote box (`quote-blue`, as in DA)
CORRECTIONS[`${SRC}about/news/features/committed-to-advancing-care-for-sarcoma.html`].push((m) => {
  const t = [...m.querySelectorAll('table')].filter(isSectionMetadata).find((x) => txt(x).includes('video-text'));
  const row = t && [...t.querySelectorAll('tr')].find((tr) => txt(tr.cells[0]).toLowerCase() === 'style');
  if (row && !txt(row.cells[1]).includes('quote-blue')) row.cells[1].textContent = `${txt(row.cells[1])}, quote-blue`;
});
// Carolyn: the small print in the body font's bold (as in DA)
CORRECTIONS[`${SRC}about/news/2023/features/carolyn-s-mako-total-hip-surgery-story.html`].push((m, d) => {
  const t = [...m.querySelectorAll('table')].filter(isSectionMetadata).find((x) => /disclaimer/.test(txt(x)));
  const row = t && [...t.querySelectorAll('tr')].find((tr) => txt(tr.cells[0]).toLowerCase() === 'style');
  if (row && !/bold-body/.test(txt(row.cells[1]))) row.cells[1].textContent = `${txt(row.cells[1])}, bold-body`;
});
// Andy: a large spacer above the spacer under the title (as in DA)
CORRECTIONS[`${SRC}about/news/2022/features/springing-into-action---andy-s-sudden-cardiac-arrest-story.html`].push((m) => {
  const t = [...m.querySelectorAll('table')].filter(isSectionMetadata).find((x) => /spacer/.test(txt(x)));
  const row = t && [...t.querySelectorAll('tr')].find((tr) => txt(tr.cells[0]).toLowerCase() === 'style');
  if (row && txt(row.cells[1]) === 'spacer') t.before(WebImporter.Blocks.createBlock(m.ownerDocument, { name: 'Section Metadata', cells: { style: 'spacer, large' } }), m.ownerDocument.createElement('hr'));
});

function applyCorrections(element, payload, pageCorrections, fragmentCorrections) {
  const { document, params } = payload || {};
  if (!document || !params) return;
  if (element === document.body) {
    if (!params.originalURL) return;
    (pageCorrections[pageKey(params.originalURL)] || []).forEach((fix) => fix(element, document));
    return;
  }
  const fragment = (params.fragments || []).find((f) => f.element === element);
  if (!fragment || typeof fragment.path !== 'string') return;
  (fragmentCorrections[fragmentKey(fragment.path)] || []).forEach((fix) => fix(element, document));
}

export default function transform(hookName, element, payload) {
  if (hookName !== 'afterTransform') return;
  applyCorrections(element, payload, CORRECTIONS, FRAGMENT_CORRECTIONS);
}
