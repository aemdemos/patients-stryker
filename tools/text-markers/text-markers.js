/*
 * Text style — an Experience Workspace / DA sidebar extension for the text markers
 * (scripts/span-markers.js). Authors pick a colour, font, size and spacing from the panel
 * instead of remembering the marker words; the panel builds `:start-<words>:` and either
 * wraps the selected text with it (… `:end:`) or inserts it at the caret. A live preview
 * renders the choice with the site's own styles.
 *
 * The word lists come from scripts/span-markers.js, so the panel always offers exactly the
 * words the site understands.
 */
import {
  COLOURS, FONTS, SIZES, DECORATIONS, SPACING,
} from '../../scripts/span-markers.js';
import libraryOptions, { labelOf } from '../library-options.js';
import { REVIEW_NOTE, documentPath, outsideReview } from '../review-pages.js';
import { colourGroupOf, colourRows, paintSwatches } from '../colour-groups.js';

const SDK_URL = 'https://da.live/nx/utils/sdk.js';

const LABELS = {
  blue: 'Blue',
  gold: 'Gold',
  purple: 'Purple',
  teal: 'Teal',
  grey: 'Grey',
  white: 'White',
  'light-gray': 'Light grey',
  serif: 'Serif (Egyptienne)',
  sans: 'Sans (Futura)',
  body: 'Body (Humanist)',
  s: 'Small (0.8×)',
  l: 'Large (1.25×)',
  xl: 'X-large (1.5×)',
  xxl: 'XX-large (1.75×)',
  'rule-gold': 'Gold rule under a heading',
  'box-gold': 'Box: gold',
  'box-blue': 'Box: blue',
  'box-purple': 'Box: purple',
  'box-teal': 'Box: teal',
  'box-dark': 'Box: dark grey (news: dark quote box)',
  'box-dark-blue-gradient': 'Box: dark slate gradient',
  'box-dark-purple-gradient': 'Box: dark purple gradient',
  'box-dark-gold': 'Box: dark gold',
  'box-gold-gradient': 'Box: gold gradient',
  'box-gray-gradient': 'Box: grey gradient',
  'box-teal-gradient': 'Box: dark teal gradient',
  'box-orange-gradient': 'Box: dark orange gradient',
  'box-mid-gray': 'Box: mid grey',
  'box-pale-gray': 'Box: pale grey',
  'box-black': 'Box: black',
};
// words the site still reads (older content) but the panel doesn't offer: they style no text on
// stryker.com (content export, styled runs): navy and capitals have no use, and no single line
// sits in a white or light grey box (those are cell or card boxes). The dark blue gradient box
// is offered: ASC "Build your ASC" puts it round its phase titles
const NOT_OFFERED = new Set(['navy', 'upper', 'box-white', 'box-gray']);
const offered = (words) => words.filter((w) => !NOT_OFFERED.has(w));

// the choices per group: built in, or set by the library sheet (tools/library-options.js)
const lists = {
  colour: offered(COLOURS),
  font: offered(FONTS),
  size: offered(SIZES),
  look: offered(DECORATIONS),
};
const BUILT_IN = {
  colour: COLOURS, font: FONTS, size: SIZES, look: DECORATIONS,
};

/**
 * Reads the library sheet's text-style rows (sheet panel-options). A new word must be one word
 * (letters and digits) that is not a spacing word: the site gives it the class ts-<word>,
 * styled in styles-corp.css.
 */
async function loadLists() {
  const groups = await libraryOptions('text-style');
  Object.keys(lists).forEach((key) => {
    if (!groups.has(key)) return;
    const words = groups.get(key).filter(([word]) => !NOT_OFFERED.has(word)
      && (BUILT_IN[key].includes(word) || (/^[a-z0-9]+$/.test(word) && !SPACING[word])));
    if (!words.length) return;
    lists[key] = words.map(([word]) => word);
    words.forEach(([word, label]) => { if (label) LABELS[word] = label; });
  });
}

// spacing (padding, margin) is not a Text style choice: on stryker.com it belongs to the box
// (Block options) or the block's standard gap; the site still reads older spacing words
const state = {
  colour: '', font: '', size: '', look: '',
};

const el = (tag, attrs = {}, ...children) => {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v !== false && v !== undefined) node.setAttribute(k, v === true ? '' : v);
  });
  node.append(...children.filter((c) => c !== null && c !== undefined));
  return node;
};

/** the marker words for the current choice, in the order the site reads them */
function markerWords() {
  const words = [];
  if (state.colour) words.push(state.colour);
  if (state.font) words.push(state.font);
  const digits = /\d/.test(state.size || '');
  if (state.size && !digits) words.push(state.size);
  if (state.look) words.push(state.look);
  // a word with digits (the headline sizes hl15, hl2, hl3, hl45) goes last: EDS reads `:name:` as a
  // marker only when its digits end the name
  if (state.size && digits) words.push(state.size);
  return words;
}

const startMarker = () => (markerWords().length ? `:start-${markerWords().join('-')}:` : '');
const END_MARKER = ':end:';
// EDS skips a `:name:` right after a word holding "http" or "urn" (its guard for addresses,
// e.g. "journey.:end:" stays as text): a space before the marker keeps it a marker
const ADDRESS_GUARD = /((?:https?|urn)\S*?)(:(?:start-[a-z0-9-]+|end):)/gi;
const readable = (text) => text.replace(ADDRESS_GUARD, '$1 $2');

let sdk = null;
let statusEl;
let codeEl;
let previewFrame;
let applyButtons = [];
let endButton;
let previewNote;
let moreOptions;
let noticeEl;
let removeButton;
let columnsNote;

function setStatus(text, kind = 'info') {
  statusEl.textContent = text;
  statusEl.dataset.kind = kind;
}

/*
 * Preview: tools/text-markers/preview.html in a frame, rendering with the site's own code.
 * Words inside a block are shown in that block (its background, image, box …) at desktop or
 * phone width, scaled to the panel; other words in their line.
 */
const VIEWS = { desktop: 1200, phone: 375 };
let view = 'desktop';
let previewReady = false;
let previewHeight = 160;
let viewToggle;

// the selection being previewed: its line { tag, html, words, old } and, when it sits in a
// block, that block { block: HTML, sectionStyles, name }
let previewLine = null;
let previewBlock = null;
let lastSelection = '';

function sizePreview() {
  const box = previewFrame.parentElement;
  const width = previewBlock ? VIEWS[view] : box.clientWidth;
  const scale = Math.min(1, box.clientWidth / width);
  // all of the render up to 45% of the panel's height; a taller one (a block stacked on
  // phones) scrolls inside the preview page itself
  const visible = Math.min(Math.ceil(previewHeight * scale), Math.round(window.innerHeight * 0.45));
  previewFrame.style.width = `${width}px`;
  previewFrame.style.height = `${Math.ceil(visible / scale)}px`;
  previewFrame.style.transform = `scale(${scale})`;
  box.style.height = `${visible}px`;
  viewToggle.hidden = !previewBlock;
}

// the block as the change would leave it (styledBlock, set below with the change's code)
let blockForPreview = (html) => html;

function updatePreview() {
  const marker = startMarker();
  codeEl.textContent = marker ? `${marker}Your text${END_MARKER}` : 'Pick a style below';
  applyButtons.forEach((b) => { b.disabled = !marker || !sdk; });
  if (endButton) endButton.disabled = !sdk;
  const kind = previewLine && (previewLine.tag === 'P' ? 'paragraph' : `heading ${previewLine.tag.slice(1)}`);
  let note = 'Select words in the document to preview them here.';
  if (previewLine) note = `Previewing your selection (${kind}${previewBlock ? ` in ${previewBlock.name}` : ''}).`;
  if (previewLine?.old) note = `${note.slice(0, -1)}, now styled :start-${previewLine.old}:.`;
  previewNote.textContent = note;
  if (columnsNote) columnsNote.hidden = previewBlock?.name !== 'columns';
  if (!previewReady) return;
  const message = { action: 'tm-preview-render', marker, words: previewLine?.words || '' };
  if (previewLine && previewBlock) {
    // the block as the change would leave it (the old style replaced, not stacked)
    Object.assign(message, previewBlock, {
      tag: previewLine.tag, block: blockForPreview(previewBlock.block, previewLine.words, marker), words: '',
    });
  } else if (previewLine) Object.assign(message, { tag: previewLine.tag, html: previewLine.html });
  sizePreview();
  previewFrame.contentWindow.postMessage(message, window.location.origin);
}

/** the preview page reports when it is ready and the height of each render */
function listenToPreview(choices) {
  window.addEventListener('message', (e) => {
    if (e.origin !== window.location.origin || e.source !== previewFrame.contentWindow) return;
    if (e.data?.action === 'tm-preview-ready') {
      previewReady = true;
      // the swatches take their colour from the site's own styles (text colours, line boxes)
      paintSwatches(choices, previewFrame);
      updatePreview();
    }
    if (e.data?.action === 'tm-preview-rendered') {
      previewHeight = Math.max(60, e.data.height);
      sizePreview();
    }
  });
}

/**
 * One group of choices (radio buttons); colours (text colours, line boxes) show their swatch dot,
 * in the Light · Accent · Dark · Gradients rows (tools/colour-groups.js).
 */
function choiceGroup(title, options, current, onPick, { swatch = false } = {}) {
  const group = el('fieldset', { class: 'tm-group' }, el('legend', {}, title));
  const rows = el('div', { class: 'tm-choice-rows', role: 'radiogroup', 'aria-label': title });
  const buttons = [];
  const select = (value) => {
    onPick(value);
    buttons.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.value === value)));
    updatePreview();
  };
  const items = [['', 'None'], ...options.map((o) => [o, LABELS[o] || labelOf(o)])].map(([value, label]) => {
    const colour = swatch && colourGroupOf(value);
    const button = el('button', {
      type: 'button',
      role: 'radio',
      class: `tm-choice${colour ? ' tm-swatch' : ''}`,
      'data-value': value,
      'data-swatch': colour ? value : undefined,
      'aria-checked': String(value === current),
      title: value ? `${label} — word “${value}”` : 'No change',
      onclick: () => select(value),
    }, colour ? el('span', { class: 'tm-dot', 'aria-hidden': 'true' }) : null, label);
    buttons.push(button);
    return [swatch ? value : '', button];
  });
  rows.append(...colourRows(items, (list) => el('div', { class: 'tm-choices' }, ...list), el));
  group.append(rows);
  group.select = select;
  return group;
}

/*
 * Special looks fit only some text, as Block options fit only some blocks: the gold rule draws
 * a rule under a heading, and a box goes around a whole line (on part of a sentence it would
 * break the sentence apart). The panel shows the looks only while words are selected, and only
 * those that fit them (a look the words already have always shows); a look's tooltip says what
 * it does.
 */
const LOOK_HINTS = {
  'rule-gold': 'A gold rule under the heading (stryker.com feature titles)',
};
const boxHint = (word) => `The whole line in a ${(LABELS[word] || labelOf(word)).replace(/^Box: /, '').replace(/ \(.*\)$/, '').toLowerCase()} box`;

// what the panel knows about the selection: its line's tag, whether it is the whole line
// (null when the document can't be read), and the marker words it already has
let selectionFacts = null;
let lookGroup;

// the colour, font and size groups (the look group is lookGroup), to show a style as chosen
const styleGroups = {};

/**
 * The choices of an existing style (`:start-gold-serif-l:` → gold, serif, l), the longest known
 * word first so that multi-word choices (light-gray, box-dark-purple-gradient) are read whole.
 * @param {string} name The marker words, e.g. "gold-serif-l"
 * @returns {{colour: string, font: string, size: string, look: string}} The choices ('' = none)
 */
function readStyle(name) {
  const found = {
    colour: '', font: '', size: '', look: '',
  };
  const words = name.split('-');
  for (let i = 0; i < words.length;) {
    const hit = [4, 3, 2, 1].map((n) => words.slice(i, i + n).join('-')).map((w, k) => [w, 4 - k])
      .find(([w]) => Object.keys(found).some((key) => lists[key].includes(w)));
    if (hit) {
      const [word, n] = hit;
      const key = Object.keys(found).find((k) => lists[k].includes(word));
      found[key] = word;
      i += n;
    } else {
      i += 1;
    }
  }
  return found;
}

/** shows an existing style as the current choice in every group */
function showStyle(name) {
  const found = readStyle(name);
  Object.entries({ ...styleGroups, look: lookGroup }).forEach(([key, group]) => {
    if (group && state[key] !== found[key]) group.select(found[key]);
  });
}

/**
 * Why a look doesn't fit the selection, or '' when it does.
 * @param {string} word The look's marker word
 * @returns {string} The reason
 */
function lookUnfit(word) {
  if (!selectionFacts) return 'select the words in the document first';
  if (`-${selectionFacts.old}-`.includes(`-${word}-`)) return '';
  if (word === 'rule-gold' && !/^H[1-6]$/.test(selectionFacts.tag)) return 'it goes under a heading (the selection is in a paragraph or list)';
  if (word.startsWith('box-') && selectionFacts.whole === false) return 'select the whole line: the box goes around the whole line';
  return '';
}

/** shows the looks that fit the selection (none without one); drops a picked look that no
 * longer fits */
function updateLooks() {
  if (!lookGroup) return;
  const buttons = [...lookGroup.querySelectorAll('.tm-choice')].filter((b) => b.dataset.value);
  buttons.forEach((button) => {
    const word = button.dataset.value;
    const reason = lookUnfit(word);
    const label = button.textContent.trim();
    const hint = LOOK_HINTS[word] || (word.startsWith('box-') ? boxHint(word) : '');
    button.hidden = !!reason;
    button.title = [hint ? `${hint}.` : '', `${label} — word “${word}”`].filter(Boolean).join(' ');
    if (reason && state.look === word) lookGroup.select('');
  });
  // a row of colours with none shown goes too; the group shows only with fitting looks
  lookGroup.querySelectorAll('.tm-swatch-row').forEach((row) => {
    row.hidden = !row.querySelector('.tm-choice:not([hidden])');
  });
  lookGroup.hidden = !buttons.some((b) => !b.hidden);
}

// containers the editor wraps a selection in (a selection inside a block comes back inside
// its table, row and cell) and the lines that hold text
const WRAPPERS = /^(TABLE|THEAD|TBODY|TR|TD|TH|DIV|UL|OL|BLOCKQUOTE)$/;
const LINES = /^(P|H[1-6]|LI)$/;

/**
 * Parses document or selection HTML with every style code as text, the way authors see it:
 * Experience Workspace hands the document and the selection over in page form, where a code is
 * an EDS icon (<span class="icon icon-start-gold"></span>, <span class="icon icon-end"></span>).
 * @param {string} html The HTML
 * @returns {Document} The parsed document
 */
function parseDoc(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('span.icon').forEach((icon) => {
    const name = [...icon.classList].find((c) => /^icon-(start-[a-z0-9-]+|end)$/.test(c));
    if (name) icon.replaceWith(doc.createTextNode(`:${name.slice(5)}:`));
  });
  return doc;
}

/**
 * The line a selection sits in: its tag (P, H1 … H6, LI) and the selected inline HTML,
 * found below the table / cell / list wrappers the editor returns around it. Null when the
 * selection spans several lines (markers style part of one line).
 * @param {string} html The selection as the editor returns it
 * @returns {{tag: string, html: string}|null} The line
 */
function readLine(html) {
  // parsed in an inert document: nothing is rendered or run
  const { body } = parseDoc(html.trim());
  let node = body;
  for (;;) {
    const elements = [...node.children];
    const loose = [...node.childNodes]
      .some((c) => c.nodeType === Node.TEXT_NODE && c.textContent.trim());
    if (elements.length === 1 && !loose && WRAPPERS.test(elements[0].tagName)) {
      [node] = elements;
    } else break;
  }
  const lines = [...node.children].filter((c) => LINES.test(c.tagName) || WRAPPERS.test(c.tagName));
  if (lines.length > 1) return null;
  if (lines.length === 1 && node.children.length === 1 && LINES.test(lines[0].tagName)) {
    return { tag: lines[0].tagName, html: lines[0].innerHTML };
  }
  if (lines.length === 1) return null;
  return { tag: 'P', html: node.innerHTML };
}

// inline formatting the editor keeps on text it inserts in place of a selection: only
// formatting that covers the whole selection survives (it is taken from where it starts)
const FORMATTING = 'strong, b, em, i, u, s, sub, sup';

/**
 * The selection as the editor returns it, or '' when nothing is selected. The DA editor
 * answers an empty selection with an error; a host without selection support may not answer
 * at all, so the wait is short.
 * @returns {Promise<string>} The selected HTML
 */
async function readSelection() {
  try {
    const html = await Promise.race([
      sdk.actions.getSelection(),
      new Promise((resolve) => { setTimeout(() => resolve(''), 1500); }),
    ]);
    return html || '';
  } catch {
    return '';
  }
}

// the markers as authors see them in the document text
const MARKER_TEXT = /:(?:start-[a-z0-9-]+|end):/g;
const HAS_MARKER = /:(?:start-[a-z0-9-]+|end):/;

/**
 * Whether the selection can be rewritten as plain text without losing anything: no links or
 * line breaks, and any bold / italic covering all of it.
 * @param {string} inner The selection's inline HTML
 * @returns {{text: string, ok: boolean}} Its text, and whether rewriting it is safe
 */
function analyseSelection(inner) {
  const { body } = parseDoc(`<p>${inner}</p>`);
  const line = body.firstElementChild;
  const text = line.textContent;
  if (line.querySelector('a, br, img')) return { text, ok: false };
  const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
  const formats = new Set();
  let markersApart = false;
  while (walker.nextNode()) {
    const markersOnly = !walker.currentNode.textContent.replace(MARKER_TEXT, '').trim();
    if (markersOnly && walker.currentNode.textContent.trim()) markersApart = true;
    if (!markersOnly) {
      const marks = [];
      let node = walker.currentNode.parentElement;
      while (node && node !== line) {
        if (node.matches(FORMATTING)) marks.push(node.tagName.replace(/^B$/, 'STRONG').replace(/^I$/, 'EM'));
        node = node.parentElement;
      }
      formats.add(marks.sort().join(','));
    }
  }
  return { text, ok: formats.size <= 1, markersApart };
}

// the document, when the editor shares it (Experience Workspace's live document)
let liveHtml = '';
let liveText = '';
// the block holding the cursor in that document (null outside a block) and whether it's editable
let liveBlockIndex = null;
let liveEditable = true;
// the DA editor's saved source, read at most every few seconds
let sourceCache = { at: 0, html: '' };

// spaces and punctuation at the edges of a styled run: a selection without them is the whole run
const RUN_EDGE = /^[\s.,;:!?…'"“”‘’()[\]-]*$/;

/**
 * Where the selected words are in a text: every occurrence, with the text as it is there (a
 * line break or a run of spaces in the document may be one space, or none, in the selection).
 * @param {string} text The text to search
 * @param {string} words The selected words
 * @returns {{index: number, matched: string}[]} The occurrences
 */
function matchesOf(text, words) {
  const parts = words.trim().split(/\s+/).filter(Boolean)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!parts.length) return [];
  const lead = words.match(/^\s*/)[0].length ? '\\s*' : '';
  const re = new RegExp(`${lead}${parts.join('\\s*')}`, 'g');
  return [...text.matchAll(re)].map((m) => ({ index: m.index, matched: m[0] }));
}

/**
 * The innermost styled run around the selected words in the document text (markers as text):
 * its marker words, the run's text before and after the selection, and where the selection
 * sits in it (`whole`: only spaces or punctuation around it; `start`, `end` or `middle`).
 * Null when the words are not inside a run, or sit in runs of different styles on the page.
 * @param {string} words The selected words (without markers)
 * @param {string} text The document text
 * @returns {{name: string, before: string, after: string, at: string}|null} The run
 */
function findRun(words, text = liveText) {
  if (!text || !words.trim()) return null;
  const runs = [];
  const open = [];
  [...text.matchAll(MARKER_TEXT)].forEach((m) => {
    if (m[0] === END_MARKER) {
      const start = open.pop();
      if (start) runs.push({ ...start, contentEnd: m.index });
    } else {
      open.push({ name: m[0].slice(7, -1), contentStart: m.index + m[0].length });
    }
  });
  const found = [];
  matchesOf(text, words).forEach(({ index: i, matched }) => {
    const end = i + matched.length;
    const run = runs.filter((r) => r.contentStart <= i && end <= r.contentEnd)
      .sort((a, b) => b.contentStart - a.contentStart)[0];
    if (run) {
      const before = text.slice(run.contentStart, i);
      const after = text.slice(end, run.contentEnd);
      // the run's own text only: a nested run inside it is left alone
      if (!HAS_MARKER.test(before + after)) {
        const edgeBefore = RUN_EDGE.test(before);
        const edgeAfter = RUN_EDGE.test(after);
        let at = 'middle';
        if (edgeBefore && edgeAfter) at = 'whole';
        else if (edgeBefore) at = 'start';
        else if (edgeAfter) at = 'end';
        found.push({
          name: run.name, before, after, at, matched,
        });
      }
    }
  });
  const differs = found.some((f) => f.name !== found[0].name || f.at !== found[0].at);
  if (!found.length || differs) return null;
  return found[0];
}

/**
 * The document's HTML: Experience Workspace shares it live; the DA editor does not, so it is
 * read from the document's saved source (the editor saves as the author types).
 * @returns {Promise<string>} The HTML, or '' when it cannot be read
 */
async function documentHtml() {
  if (liveHtml) return liveHtml;
  if (Date.now() - sourceCache.at < 4000) return sourceCache.html;
  const ctx = sdk.context || sdk.project || {};
  if (!ctx.org || !ctx.repo || !ctx.path || typeof sdk.actions.daFetch !== 'function') return '';
  let html = '';
  try {
    const resp = await Promise.race([
      sdk.actions.daFetch(`https://admin.da.live/source/${ctx.org}/${ctx.repo}${ctx.path}.html`),
      new Promise((resolve) => { setTimeout(() => resolve(null), 3000); }),
    ]);
    if (resp?.ok) html = await resp.text();
  } catch {
    html = '';
  }
  sourceCache = { at: Date.now(), html };
  return html;
}

async function documentText() {
  if (liveText) return liveText;
  const html = await documentHtml();
  return html ? parseDoc(html).body.textContent : '';
}

const plain = (text) => text.replace(MARKER_TEXT, '').replace(/\s+/g, ' ').trim();
// for finding words: a line break in the document may be one space, or none, in the selection
const squash = (text) => text.replace(MARKER_TEXT, '').replace(/\s+/g, '');
const toClassName = (s) => s.trim().toLowerCase().replace(/[^0-9a-z]+/g, '-').replace(/^-|-$/g, '');

// the lines and blocks of the live document (the lines outside blocks; blocks other than metadata)
const LIVE_LINES = ':scope > div > :is(p, h1, h2, h3, h4, h5, h6, ul, ol, blockquote)';
const LIVE_SKIP = /^(section-metadata|metadata|da-metadata|library-metadata)$/;

/**
 * The text to look for the selection's styled run in: in Experience Workspace the block
 * holding the cursor, or outside blocks the one line holding the words (the same words can be
 * elsewhere on the page with another style, e.g. a nav or a heading); else the whole document.
 * @param {string} words The selected words
 * @returns {Promise<string>} The text, markers as text
 */
async function runContext(words) {
  if (!liveHtml) return documentText();
  const doc = parseDoc(liveHtml);
  const root = doc.querySelector('main') || doc.body;
  if (liveBlockIndex !== null) {
    const block = [...root.querySelectorAll(':scope > div > div[class]')]
      .filter((b) => !LIVE_SKIP.test(b.classList[0]))[liveBlockIndex];
    if (block && squash(block.textContent).includes(squash(words))) return block.textContent;
  }
  const lines = [...root.querySelectorAll(LIVE_LINES)]
    .filter((l) => squash(l.textContent).includes(squash(words)));
  return lines.length === 1 ? lines[0].textContent : liveText;
}

/**
 * The block the selected words sit in, from the document's markup (sections hold blocks as
 * <div class="name options">), with its section's styles (Section Metadata "style").
 * @param {string} words The selected words
 * @returns {Promise<{block: string, sectionStyles: string[], name: string}|null>} The block
 */
async function findBlock(words) {
  const html = await documentHtml();
  const target = plain(words);
  if (!html || !target) return null;
  const doc = parseDoc(html);
  const root = doc.querySelector('main') || doc.body;
  const blocks = [...root.querySelectorAll(':scope > div > div[class]')]
    .filter((b) => !/^(section-metadata|metadata)$/.test(b.classList[0]));
  const holds = (b) => squash(b.textContent).includes(squash(words));
  // the block holding the cursor first (the same words can be in other blocks, e.g. a nav)
  const atCursor = liveHtml && liveBlockIndex !== null ? blocks[liveBlockIndex] : null;
  const block = (atCursor && holds(atCursor) ? atCursor : null) || blocks.find(holds);
  if (!block) return null;
  const meta = block.parentElement.querySelector(':scope > .section-metadata');
  const styleRow = meta && [...meta.children]
    .find((row) => row.children[0]?.textContent.trim().toLowerCase() === 'style');
  const sectionStyles = styleRow
    ? styleRow.children[1].textContent.split(',').map(toClassName).filter(Boolean) : [];
  return { block: block.outerHTML, sectionStyles, name: block.classList[0] };
}

/**
 * Whether the selected words are their whole line, from the document (null when unknown).
 * @param {string} words The selected words
 * @returns {Promise<boolean|null>} The answer
 */
async function isWholeLine(words) {
  const html = await documentHtml();
  const target = plain(words);
  if (!html || !target) return null;
  const doc = parseDoc(html);
  const lines = [...doc.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li')]
    .filter((line) => squash(line.textContent).includes(squash(target)));
  if (!lines.length) return null;
  return lines.some((line) => squash(line.textContent) === squash(target));
}

/*
 * Experience Workspace: the markers go in through a guarded replace of the block holding the
 * selection (outside blocks: its paragraph, heading or list), the way Block options changes a
 * block, so the canvas re-renders the styled text at once. Typed text (sendText) changes the
 * document but leaves the canvas as it was.
 */

/** the text nodes of an element that hold `text` */
function textNodesWith(root, text) {
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const hits = [];
  while (walker.nextNode()) {
    if (walker.currentNode.textContent.includes(text)) hits.push(walker.currentNode);
  }
  return hits;
}

/**
 * Puts the markers around the one occurrence of `find` in the target: when the words fill
 * their bold / italic / underline, the markers go outside it (EDS then reads both markers).
 * @returns {boolean} false when the words are not exactly once in one text node
 */
function markInTarget(target, find, words, marker) {
  const count = target.textContent.split(find).length - 1;
  const hits = textNodesWith(target, find);
  if (count !== 1 || hits.length !== 1) return false;
  const [node] = hits;
  const doc = target.ownerDocument;
  if (node.textContent === find) {
    let outer = node;
    while (outer.parentElement !== target && outer.parentElement.matches(FORMATTING)
      && outer.parentElement.childNodes.length === 1) outer = outer.parentElement;
    node.textContent = words;
    outer.before(doc.createTextNode(marker));
    outer.after(doc.createTextNode(END_MARKER));
    return true;
  }
  const at = node.textContent.indexOf(find);
  const before = node.textContent.slice(0, at);
  const after = node.textContent.slice(at + find.length);
  node.textContent = readable(`${before}${marker}${words}${END_MARKER}${after}`);
  return true;
}

/**
 * Applies the markers through the live document.
 * @param {string} find The selected text as it is in the document (with any old markers)
 * @param {string} words The words to style
 * @param {string} marker The start marker
 * @returns {Promise<boolean>} true when the canvas took the change
 */
/**
 * The live document and the element a replace targets: the block holding the cursor, or
 * outside blocks the one paragraph / heading / list whose text holds `find`.
 * @returns {{html: string, blockIndex: number|null, target: Element}|null}
 */
function liveTarget(find) {
  if (!liveHtml || !liveEditable || sdk.capabilities?.sendHTMLReplace !== 1) return null;
  const html = liveHtml;
  const blockIndex = liveBlockIndex;
  const doc = parseDoc(html);
  const root = doc.querySelector('main') || doc.body;
  let target;
  if (blockIndex !== null) {
    target = [...root.querySelectorAll(':scope > div > div[class]')]
      .filter((b) => !LIVE_SKIP.test(b.classList[0]))[blockIndex];
  } else {
    const lines = [...root.querySelectorAll(LIVE_LINES)]
      .filter((l) => l.textContent.includes(find));
    if (lines.length === 1) [target] = lines;
  }
  return target ? { html, blockIndex, target } : null;
}

/** the text node and offset at a character position of an element's text */
function textAt(root, pos) {
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let start = 0;
  let last = null;
  while (walker.nextNode()) {
    const { length } = walker.currentNode.textContent;
    if (pos < start + length) return { node: walker.currentNode, offset: pos - start };
    start += length;
    last = walker.currentNode;
  }
  return last && pos === start ? { node: last, offset: last.textContent.length } : null;
}

/** sends the changed target as a guarded replace; true when the canvas took it */
// why the editor last refused a change ('' when it took it)
let liveRefusal = '';

async function sendLive({ html, blockIndex, target }) {
  let result;
  // the editor guards a replace only inside a block (its check needs the block's number):
  // a line outside blocks goes without it; the editor replaces the line holding the cursor
  const options = { replace: true };
  if (blockIndex !== null) options.expected = { html, blockIndex };
  try {
    result = await sdk.actions.sendHTML(target.outerHTML, options);
  } catch (error) {
    liveRefusal = error.message || 'the editor did not answer';
    return false;
  }
  liveRefusal = result?.ok ? '' : (result?.message || result?.error || 'the editor refused the change');
  if (!result?.ok) return false;
  if (typeof result.html === 'string') {
    liveHtml = result.html;
    liveText = parseDoc(liveHtml).body.textContent;
  }
  return true;
}

/**
 * A restyle through the live document: only the start marker of the styled run changes, so
 * the words keep their formatting wherever the old markers sit (inside or outside it).
 * @param {string} oldName The marker words of the current style
 * @param {string} words The styled words, or '' when only the start marker is selected
 * @param {string} marker The new start marker
 * @returns {Promise<boolean>} true when the canvas took the change
 */
async function swapInLive(oldName, words, marker) {
  const oldMarker = `:start-${oldName}:`;
  const run = words ? `${oldMarker}${words}${END_MARKER}` : oldMarker;
  const live = liveTarget(run);
  if (!live) return false;
  const text = live.target.textContent;
  const pos = text.indexOf(run);
  if (pos < 0 || text.indexOf(run, pos + 1) >= 0) return false;
  const hit = textAt(live.target, pos);
  if (!hit || !hit.node.textContent.startsWith(oldMarker, hit.offset)) return false;
  const value = hit.node.textContent;
  hit.node.textContent = `${value.slice(0, hit.offset)}${marker}${value.slice(hit.offset + oldMarker.length)}`;
  return sendLive(live);
}

/**
 * Gives the selected words a style in an element (its text holds the markers as text), the
 * way the panel applies it: inside a styled run the new style replaces the run's old one (the
 * whole run gets the new start marker; its start, middle or end is split off), elsewhere the
 * words are wrapped in the new markers. Used for the change and for the preview alike.
 * @param {Element} root The block or line
 * @param {string} words The selected words
 * @param {string} marker The new start marker
 * @param {{name: string, before: string, after: string, at: string, matched: string}|null} run
 *   The styled run around the words (findRun), or null
 * @returns {boolean} false when the words are not exactly once in the element
 */
function styleIn(root, words, marker, run) {
  const text = root.textContent;
  const oldMarker = run ? `:start-${run.name}:` : '';
  const find = run ? `${oldMarker}${run.before}${run.matched}${run.after}${END_MARKER}` : '';
  const hits = run ? matchesOf(text, find) : matchesOf(text, words);
  if (hits.length !== 1) return false;
  const [{ index, matched }] = hits;
  const from = run ? index + oldMarker.length + run.before.length : index;
  const to = run ? from + run.matched.length : index + matched.length;
  // [where, how many characters it replaces, what goes in], applied from the end backwards
  const edits = [];
  if (!run) edits.push([to, 0, END_MARKER], [from, 0, marker]);
  if (run?.at === 'whole' || run?.at === 'start') edits.push([index, oldMarker.length, marker]);
  if (run?.at === 'start' || run?.at === 'middle') edits.push([to, 0, `${END_MARKER}${oldMarker}`]);
  if (run?.at === 'end' || run?.at === 'middle') edits.push([from, 0, `${END_MARKER}${marker}`]);
  edits.sort((x, y) => y[0] - x[0]);
  return edits.every(([at, length, insert]) => {
    const hit = textAt(root, at);
    if (!hit || (length && !hit.node.textContent.startsWith(oldMarker, hit.offset))) return false;
    const value = hit.node.textContent;
    hit.node.textContent = readable(`${value.slice(0, hit.offset)}${insert}${value.slice(hit.offset + length)}`);
    return true;
  });
}

/**
 * Restyles selected words inside a styled run through the live document (styleIn), so the new
 * style replaces the old one instead of stacking on it.
 * @returns {Promise<boolean>} true when the canvas took the change
 */
async function restyleInLive(run, words, marker) {
  const live = liveTarget(`:start-${run.name}:${run.before}${run.matched}${run.after}${END_MARKER}`);
  if (!live || !styleIn(live.target, words, marker, run)) return false;
  return sendLive(live);
}

/**
 * The selected words in their block with the chosen style, as applying it would give them
 * (styleIn), for the preview; the block as it is when nothing is chosen or the words aren't
 * found in it.
 * @param {string} blockHtml The block (markers as text)
 * @param {string} words The selected words
 * @param {string} marker The chosen start marker
 * @returns {string} The block's HTML
 */
function styledBlock(blockHtml, words, marker) {
  if (!marker || !words.trim()) return blockHtml;
  const block = parseDoc(`<body>${blockHtml}</body>`).body.firstElementChild;
  if (!block) return blockHtml;
  const run = findRun(words, block.textContent);
  return styleIn(block, words, marker, run) ? block.outerHTML : blockHtml;
}
blockForPreview = styledBlock;

async function replaceInLive(find, words, marker) {
  const live = liveTarget(find);
  if (!live || !markInTarget(live.target, find, words, marker)) return false;
  return sendLive(live);
}

/*
 * Remove style: the selected words lose their markers and keep their words and formatting.
 * Experience Workspace: both markers of the run are cut out of the live document (a guarded
 * replace, as a restyle swaps its start marker). Elsewhere, a selection of the whole run
 * (markers and words, one formatting) is retyped as its words; otherwise the panel says which
 * two markers to delete.
 */
const cut = (value, at, length) => `${value.slice(0, at)}${value.slice(at + length)}`;
const TAGS = /<[^>]+>/g;

/** why Remove style can't be used for the selection ('' when it can) */
function removeUnfit() {
  if (!selectionFacts) return 'select the styled words in the document first';
  if (!selectionFacts.old) return 'the selected words have no Text style';
  return '';
}

function updateRemove() {
  if (!removeButton) return;
  const reason = removeUnfit();
  removeButton.classList.toggle('tm-unfit', !!reason);
  if (reason) removeButton.setAttribute('aria-disabled', 'true');
  else removeButton.removeAttribute('aria-disabled');
  removeButton.title = reason
    ? `Not available here: ${reason}.`
    : `Takes :start-${selectionFacts.old}: and :end: off the words; the words and their bold or italic stay.`;
}

async function unwrapInLive(oldName, words) {
  const oldMarker = `:start-${oldName}:`;
  const run = `${oldMarker}${words}${END_MARKER}`;
  const live = liveTarget(run);
  if (!live) return false;
  const text = live.target.textContent;
  const pos = text.indexOf(run);
  if (pos < 0 || text.indexOf(run, pos + 1) >= 0) return false;
  // the end marker first: cutting it leaves the start marker's place as it was
  const end = textAt(live.target, pos + oldMarker.length + words.length);
  if (!end || !end.node.textContent.startsWith(END_MARKER, end.offset)) return false;
  end.node.textContent = cut(end.node.textContent, end.offset, END_MARKER.length);
  const start = textAt(live.target, pos);
  if (!start || !start.node.textContent.startsWith(oldMarker, start.offset)) return false;
  start.node.textContent = cut(start.node.textContent, start.offset, oldMarker.length);
  return sendLive(live);
}

async function removeStyle() {
  if (!sdk || removeButton.getAttribute('aria-disabled') === 'true') return;
  const selected = await readSelection();
  const line = selected ? readLine(selected) : null;
  if (!line || !line.html.replace(TAGS, '').trim()) {
    setStatus('Select the styled words (with or without their markers), then “Remove style”.', 'error');
    return;
  }
  const { text, ok, markersApart } = analyseSelection(line.html);
  const inSelection = text.match(/:start-([a-z0-9-]+):/);
  const words = text.replace(MARKER_TEXT, '');
  const run = inSelection ? null : findRun(words, await runContext(words));
  const old = inSelection ? inSelection[1] : run?.name;
  if (!old) {
    setStatus('These words have no Text style to remove.', 'error');
    return;
  }
  if (run && run.at !== 'whole') {
    setStatus(`Only part of the style :start-${old}: is selected: select all of “${`${run.before}${words}${run.after}`.trim()}” to remove it.`, 'info');
    return;
  }
  if (!words.trim()) {
    setStatus('Select the styled words too, not only the marker.', 'error');
    return;
  }
  const finish = () => {
    setStatus(`Removed the style :start-${old}: from “${words.trim()}”. The words keep their formatting.`, 'ok');
    previewLine = null;
    previewBlock = null;
    selectionFacts = null;
    lastSelection = '';
    updateLooks();
    updateRemove();
    updatePreview();
  };
  if (await unwrapInLive(old, run ? `${run.before}${words}${run.after}` : words)) {
    finish();
    return;
  }
  // the whole run selected, markers inside one formatting: typing its words over it keeps them
  const trimmed = text.trim();
  const whole = inSelection && trimmed.startsWith(`:start-${old}:`) && trimmed.endsWith(END_MARKER);
  if (whole && ok && !markersApart && (text.match(MARKER_TEXT) || []).length === 2) {
    sdk.actions.sendText(words);
    finish();
    return;
  }
  setStatus(`To remove the style, delete “:start-${old}:” before the words and “:end:” after them. The words keep their formatting.`, 'info');
}

/**
 * Styles a selection that typing over would spoil (a line break, a link, mixed formatting)
 * through the live document: the old style of a styled run is replaced, other words are
 * wrapped (styleIn). Reports the result; false when the live document can't take it.
 * @param {string} text The selection's text (with any markers)
 * @param {string} marker The new start marker
 * @returns {Promise<boolean>} true when the change was made
 */
async function styleWithLineBreaks(text, marker) {
  if (!liveText || HAS_MARKER.test(text)) return false;
  const run = findRun(text, await runContext(text));
  const hits = run ? [] : matchesOf(liveText, text);
  if (!run && hits.length !== 1) return false;
  const find = run
    ? `:start-${run.name}:${run.before}${run.matched}${run.after}${END_MARKER}` : hits[0].matched;
  const live = liveTarget(find);
  if (!live || !styleIn(live.target, text, marker, run) || !(await sendLive(live))) return false;
  setStatus(run ? `Changed the style of “${text.trim()}” from :start-${run.name}: to ${marker}`
    : `Styled “${text.trim()}” with ${marker} … ${END_MARKER}`, 'ok');
  previewLine = null;
  previewBlock = null;
  lastSelection = '';
  updatePreview();
  return true;
}

async function applyToSelection() {
  const marker = startMarker();
  if (!marker || !sdk) return;
  const selected = await readSelection();
  const line = selected ? readLine(selected) : { tag: 'P', html: '' };
  const inner = line && line.html;
  if (line === null) {
    setStatus('Select text within one paragraph or heading: markers style part of a single line.', 'error');
    return;
  }
  if (!inner || !inner.replace(/<[^>]+>/g, '').trim()) {
    setStatus('Nothing is selected. Select the words to style, or use “Insert at caret” (More options).', 'error');
    moreOptions.open = true;
    return;
  }
  const { text, ok, markersApart } = analyseSelection(inner);
  // a link, a line break or mixed formatting would be lost by typing over the selection;
  // Experience Workspace changes the line or block instead, so it keeps them
  if (!ok && !(await styleWithLineBreaks(text, marker))) {
    setStatus('The selection has a link, a line break or mixed formatting, which rewriting it would lose. Use “Insert start” before the words and “Insert end” after them instead (More options).', 'error');
    moreOptions.open = true;
    return;
  }
  if (!ok) return;
  // a restyle: the selection includes the old markers, which the new ones replace
  const old = text.match(/:start-([a-z0-9-]+):/);
  const words = text.replace(MARKER_TEXT, '');
  const done = (from) => {
    setStatus(`Changed the style${words.trim() ? ` of “${words.trim()}”` : ''} from :start-${from}: to ${marker}`, 'ok');
    previewLine = null;
    previewBlock = null;
    lastSelection = '';
    updatePreview();
  };
  // only the start marker selected: it is swapped for the new one
  if (old && !words.trim() && /^\s*:start-[a-z0-9-]+:\s*$/.test(text)) {
    if (!(await swapInLive(old[1], '', marker))) sdk.actions.sendText(marker);
    done(old[1]);
    return;
  }
  if (!words.trim()) {
    setStatus('Only markers are selected. Select the words too.', 'error');
    return;
  }
  // the words alone, inside a styled run on the page: the new style replaces the run's old one
  // for these words (the whole run, or a split at its start, middle or end) instead of
  // stacking a second style inside it
  const run = !old && findRun(words, await runContext(words));
  if (run) {
    if (await restyleInLive(run, words, marker)) {
      done(run.name);
      return;
    }
    // the DA editor changes only the selected text: at the end or in the middle of the run the
    // split goes inside the selection; the old start marker sits outside it otherwise
    if (run.at === 'end' || run.at === 'middle') {
      const tail = run.at === 'middle' ? `${END_MARKER}:start-${run.name}:` : '';
      sdk.actions.sendText(readable(`${END_MARKER}${marker}${words}${tail}`));
      done(run.name);
      return;
    }
    const all = `${run.before}${words}${run.after}`.trim();
    const why = liveHtml && liveRefusal
      ? `The editor refused the change (${liveRefusal}): click in the line and try again, or select`
      : 'This editor lets the panel change only the selected text, so select';
    setStatus(`“${words.trim()}” has the style :start-${run.name}: (on “${all}”). ${why} from “:start-${run.name}:” to “:end:” and click again.`, 'error');
    return;
  }
  if (old) {
    if (await swapInLive(old[1], words, marker)) {
      done(old[1]);
      return;
    }
    // markers outside the words' bold / italic: typing over the run would drop that
    // formatting, so only the start marker is swapped
    if (markersApart) {
      setStatus(`These words keep their bold / italic: to change the style, select only the start code “:start-${old[1]}:” (the preview stays on this line), pick the new style, then click “Style selected text”.`, 'info');
      return;
    }
  }
  // Experience Workspace: a guarded replace of the block / line, so the canvas re-renders;
  // otherwise plain text replaces the selection inside its line (HTML would be inserted as a
  // new paragraph); bold / italic covering the whole selection is kept by the editor
  const live = await replaceInLive(text, words, marker);
  if (!live) sdk.actions.sendText(readable(`${marker}${words}${END_MARKER}`));
  setStatus(old
    ? `Changed the style of “${words.trim()}” from :start-${old[1]}: to ${marker}`
    : `Styled “${words.trim()}” with ${marker} … ${END_MARKER}`, 'ok');
  previewLine = null;
  previewBlock = null;
  lastSelection = '';
  updatePreview();
}

/**
 * Inserts text at the caret, refusing when words are selected (they would be replaced).
 * @param {string} text The text to insert
 * @param {string} done The status message on success
 */
async function insertText(text, done) {
  if (!sdk) return;
  if ((await readSelection()).replace(/<[^>]+>/g, '').trim()) {
    setStatus('Words are selected and would be replaced. Click where the markers go, with nothing selected.', 'error');
    return;
  }
  sdk.actions.sendText(text);
  setStatus(done, 'ok');
}

function insertAtCaret() {
  const marker = startMarker();
  if (!marker) return;
  insertText(`${marker}Your text${END_MARKER}`, 'Inserted the markers at the caret: replace “Your text” with your words.');
}

function insertStart() {
  const marker = startMarker();
  if (!marker) return;
  insertText(marker, `Inserted ${marker}. Now click after the words and use “Insert end”.`);
}

function insertEnd() {
  insertText(END_MARKER, `Inserted ${END_MARKER}. The words between the markers are styled on the page.`);
}

async function copyCode() {
  const marker = startMarker();
  if (!marker) return;
  try {
    await navigator.clipboard.writeText(`${marker}Your text${END_MARKER}`);
    setStatus('Copied. Paste it into the document and replace “Your text”.', 'ok');
  } catch {
    setStatus(`Copy this into the document: ${marker}Your text${END_MARKER}`, 'info');
  }
}

function render() {
  const root = document.querySelector('.tm');
  statusEl = el('p', { class: 'tm-status', role: 'status' });
  codeEl = el('code', { class: 'tm-code' });
  previewNote = el('p', { class: 'tm-hint' });
  previewFrame = el('iframe', { class: 'tm-preview', title: 'Preview', src: `/tools/text-markers/preview.html?v=${Date.now()}` });
  const frameBox = el('div', { class: 'tm-frame' }, previewFrame);
  const viewButtons = Object.keys(VIEWS).map((name) => el('button', {
    type: 'button',
    class: 'tm-choice',
    role: 'radio',
    'aria-checked': String(name === view),
    onclick: () => {
      view = name;
      viewButtons.forEach((b) => b.setAttribute('aria-checked', String(b.textContent.toLowerCase() === name)));
      updatePreview();
    },
  }, name === 'desktop' ? 'Desktop' : 'Phone'));
  viewToggle = el('div', { class: 'tm-choices', role: 'radiogroup', 'aria-label': 'Preview width' }, ...viewButtons);

  lookGroup = choiceGroup('Special look', lists.look, state.look, (v) => { state.look = v; }, { swatch: true });
  const choices = el(
    'div',
    { class: 'tm-choices-wrap' },
    styleGroups.colour = choiceGroup('Colour', lists.colour, state.colour, (v) => { state.colour = v; }, { swatch: true }),
    styleGroups.font = choiceGroup('Font', lists.font, state.font, (v) => { state.font = v; }),
    styleGroups.size = choiceGroup('Size (relative to the text around it)', lists.size, state.size, (v) => { state.size = v; }),
    lookGroup,
    el('p', { class: 'tm-hint' }, 'Special looks show when words are selected: the gold rule for a heading, a box for a whole line. Bold and italic stay normal editor formatting.'),
  );

  const apply = el('button', { type: 'button', class: 'tm-primary', onclick: applyToSelection }, 'Style selected text');
  const insert = el('button', { type: 'button', onclick: insertAtCaret }, 'Insert at caret');
  const start = el('button', { type: 'button', onclick: insertStart }, 'Insert start');
  const end = el('button', { type: 'button', onclick: insertEnd }, 'Insert end');
  const copy = el('button', { type: 'button', onclick: copyCode }, 'Copy code');
  removeButton = el('button', { type: 'button', class: 'tm-remove', onclick: removeStyle }, 'Remove style');
  noticeEl = el('p', { class: 'tm-hint tm-notice', hidden: true }, REVIEW_NOTE);
  columnsNote = el('p', { class: 'tm-hint tm-pointer', hidden: true }, 'In Columns, a look for the whole row’s text (large headline, serif lead, pull quotes) is in Block options → Text look.');
  applyButtons = [apply, insert, start];
  endButton = end;
  // the less common ways in: opened by the panel when it points the author to one of them
  moreOptions = el(
    'details',
    { class: 'tm-more' },
    el('summary', {}, 'More options'),
    el('div', { class: 'tm-actions' }, insert, copy),
    el('p', { class: 'tm-hint' }, '“Insert at caret” adds :start-…:Your text:end: where the cursor is (nothing selected); type over “Your text”. “Copy code” copies it to paste yourself.'),
    el('div', { class: 'tm-actions' }, start, end),
    el('p', { class: 'tm-hint' }, 'Words with a link or mixed formatting: click before them and use “Insert start”, then after them and use “Insert end”. Their formatting stays as it is.'),
  );

  root.append(
    el('h1', {}, 'Text style'),
    noticeEl,
    // pinned at the top while the author scrolls the choices: the style, the words, the preview
    el(
      'div',
      { class: 'tm-result tm-sticky' },
      codeEl,
      previewNote,
      viewToggle,
      frameBox,
      el('div', { class: 'tm-actions' }, apply, removeButton),
    ),
    statusEl,
    moreOptions,
    choices,
    el('p', { class: 'tm-hint tm-pointer' }, 'Changing the whole block (box colour, layout, spacing)? Use Block options.'),
    columnsNote,
  );
  listenToPreview(choices);
  window.addEventListener('resize', sizePreview);
  updateLooks();
  updateRemove();
  updatePreview();
}

/**
 * Keeps the preview on the author's selection: the editor has no selection-change event for
 * extensions, so the panel asks for the selection about once a second while it is visible.
 */
function watchSelection() {
  let busy = false;
  const check = async () => {
    if (busy || document.hidden || !sdk) return;
    busy = true;
    const html = await readSelection();
    busy = false;
    if (html === lastSelection) return;
    lastSelection = html;
    const line = html ? readLine(html) : null;
    if (line) {
      // a selection that includes old markers is previewed without them
      const selectedText = line.html.replace(/<[^>]+>/g, '');
      line.old = (line.html.match(/:start-([a-z0-9-]+):/) || [])[1]
        || findRun(selectedText, await runContext(selectedText))?.name || '';
      line.html = line.html.replace(MARKER_TEXT, '');
      line.words = parseDoc(`<p>${line.html}</p>`).body.textContent;
    }
    // only a start marker selected (the way to restyle words whose markers sit outside their
    // bold / italic): the line it starts stays in the preview
    const onlyStart = line && !line.words.trim()
      && (html.replace(/<[^>]+>/g, '').match(/^\s*:start-([a-z0-9-]+):\s*$/) || [])[1];
    if (onlyStart && previewLine?.old === onlyStart) {
      previewLine = { ...previewLine };
    } else {
      previewLine = line && line.words.trim() ? line : null;
    }
    const keptBlock = onlyStart && previewBlock;
    previewBlock = previewLine ? keptBlock || await findBlock(previewLine.words) : null;
    const whole = previewLine ? await isWholeLine(previewLine.words) : null;
    if (html !== lastSelection) return; // the selection moved on while the block was read
    selectionFacts = previewLine ? { tag: previewLine.tag, whole, old: previewLine.old || '' } : null;
    // words that already have a style: the panel shows that style as the current choice
    if (previewLine?.old) showStyle(previewLine.old);
    updateLooks();
    updateRemove();
    updatePreview();
  };
  setInterval(check, 1000);
  window.addEventListener('focus', check);
  document.addEventListener('pointerenter', check);
  check();
}

async function connect() {
  setStatus('Connecting to the editor…');
  try {
    const { default: DA_SDK } = await import(SDK_URL);
    const resolved = await Promise.race([
      DA_SDK,
      new Promise((resolve) => { setTimeout(() => resolve(null), 4000); }),
    ]);
    if (!resolved?.actions) {
      setStatus('Open this panel from the editor to apply styles. You can still build and copy the code here.', 'info');
      return;
    }
    sdk = resolved;
    noticeEl.hidden = !outsideReview(documentPath(sdk));
    // Experience Workspace shares the document: used to spot words that already have a style
    if (sdk.capabilities?.liveDocument === 1 && typeof sdk.actions.subscribeLiveDocument === 'function') {
      sdk.actions.subscribeLiveDocument(({ html, selection, editable }) => {
        liveHtml = html || '';
        liveText = parseDoc(liveHtml).body.textContent;
        liveBlockIndex = Number.isInteger(selection?.blockIndex) ? selection.blockIndex : null;
        liveEditable = editable !== false;
      });
    }
    watchSelection();
    setStatus('Select words in the document, pick a style, then “Style selected text”.');
    updatePreview();
  } catch (error) {
    setStatus(`Could not connect to the editor: ${error.message}. You can still copy the code.`, 'error');
  }
}

await loadLists();
render();
connect();
