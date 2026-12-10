/*
 * The standardisation pass's rules (std-layer, 10 Dec 2026): what every value of the 1:1
 * readable form becomes in the standard vocabulary, and how far it moves. The vocabulary is the
 * one of the standardisation work (branch standardisation-next): block and section choices and
 * their aliases come from tools/block-options/options.js itself; text style words from
 * scripts/span-markers.js and the words the import adds (corp-text-markers.js). The limits are
 * applied in full: every value joins one of the choices, however far it is (the 1:1 page keeps
 * the exact value; the breadcrumb says what changed).
 */
import { BLOCK_OPTIONS, SECTION_OPTIONS } from '../block-options/options.js';

/** every choice a block (or the section) offers, and its aliases (old name → new names) */
const vocab = (def) => {
  const values = new Set();
  (def.groups || []).forEach((g) => {
    (g.options || []).forEach((o) => o[0] && values.add(o[0]));
    (g.flags || []).forEach((f) => values.add(Array.isArray(f) ? f[0] : f.value || f.id || f));
  });
  return { values, aliases: def.aliases || {} };
};
export const BLOCKS = Object.fromEntries(Object.entries(BLOCK_OPTIONS).map(([k, d]) => [k, vocab(d)]));
export const SECTION = vocab(SECTION_OPTIONS);

/* ---------- values → steps ---------- */

const ratioNearest = (v, steps) => steps.reduce((a, b) => (Math.abs(Math.log(b / v)) < Math.abs(Math.log(a / v)) ? b : a));
const pctOff = (v, to) => `${Math.round(Math.abs(v / to - 1) * 100)}%`;
const change = (exact, near) => (exact ? 'renamed' : near ? 'snapped' : 'moved');

/** a size × the surrounding text → a Text style size word */
const TEXT_STEPS = {
  0.8: 's', 1.25: 'l', 1.5: 'xl', 1.75: 'xxl', 2: 'xxxl', 2.5: 'xxxxl',
};
export function textSizeWord(x) {
  if (Math.abs(x - 1) < 0.001) return { word: '', change: 'renamed', after: 'normal size' };
  const to = ratioNearest(x, Object.keys(TEXT_STEPS).map(Number));
  const off = Math.abs(x / to - 1);
  return {
    word: TEXT_STEPS[to], change: change(off < 0.001, off <= 0.1), after: `${to}× (${TEXT_STEPS[to]})`, delta: pctOff(x, to),
  };
}
/** a size in vw → a headline size word (S hl15, M hl2, L hl3, XL hl45) */
const HEAD_STEPS = {
  1.5: 'hl15', 2: 'hl2', 3: 'hl3', 4.5: 'hl45',
};
const HEAD_NAMES = {
  hl15: 'S', hl2: 'M', hl3: 'L', hl45: 'XL',
};
export function headlineWord(vw) {
  const to = ratioNearest(vw, Object.keys(HEAD_STEPS).map(Number));
  const off = Math.abs(vw / to - 1);
  const word = HEAD_STEPS[to];
  return {
    word, change: change(off < 0.001, off <= 0.125), after: `${HEAD_NAMES[word]} (${to}vw)`, delta: pctOff(vw, to),
  };
}

/* the 1:1 form's text style names (rs-code/scripts/corp-settings.js TEXT_STYLES) */
const NAMED_VW = {
  display: 3, headline: 2.5, title: 2, lead: 1.5, fluid: 1,
};
const NAMED_X = { large: 1.25, small: 0.8, 'x-large': 1.5 };
// colours by value: the same site tokens on both sides (gray is the pale grey #dfe1de on the 1:1
// side; the standard "gray" is an alias of grey, a different colour)
const COLOURS = {
  gold: 'gold',
  white: 'white',
  blue: 'blue',
  purple: 'purple',
  teal: 'teal',
  grey: 'grey',
  navy: 'navy',
  'light-gray': 'light-gray',
  black: 'black',
  gray: 'palegrey',
  silver: 'midgrey',
  'dark-gold': 'darkgold',
};
const FONTS = { serif: 'serif', sans: 'body', futura: 'sans' };

/**
 * One text style of the 1:1 form (a marker name or a settings word) → its standard word.
 * @param {string} name e.g. Gold, x1p5, vw4p5, Lead, Serif
 * @returns {{word: string, kind: string, change: string, after: string, delta?: string}|null}
 *   null: not a text style (an icon, a social logo…)
 */
export function styleWord(name) {
  const n = name.toLowerCase();
  const x = n.match(/^x(\d+)(?:p(\d+))?$/);
  if (x) return { kind: 'text size', ...textSizeWord(Number(`${x[1]}.${x[2] || 0}`)) };
  const vw = n.match(/^vw(\d+)(?:p(\d+))?$/);
  if (vw) return { kind: 'headline size', ...headlineWord(Number(`${vw[1]}.${vw[2] || 0}`)) };
  if (NAMED_VW[n]) return { kind: 'headline size', ...headlineWord(NAMED_VW[n]) };
  if (NAMED_X[n]) return { kind: 'text size', ...textSizeWord(NAMED_X[n]) };
  if (COLOURS[n]) {
    return {
      kind: 'text colour', word: COLOURS[n], change: 'renamed', after: COLOURS[n],
    };
  }
  if (FONTS[n]) {
    return {
      kind: 'font', word: FONTS[n], change: 'renamed', after: FONTS[n],
    };
  }
  if (n === 'center') {
    return {
      kind: 'alignment', word: '', change: 'moved', after: 'left (centred text is a section or block choice)',
    };
  }
  if (n === 'right') {
    return {
      kind: 'alignment', word: '', change: 'moved', after: 'left (no right alignment)',
    };
  }
  if (n === 'indent') {
    return {
      kind: 'indent', word: '', change: 'moved', after: 'no indent (no spacing around words)',
    };
  }
  return null;
}

/** the words of one marker, in the order the server reads them (a word with digits last) */
export const markerName = (words) => {
  const list = [...new Set(words.filter(Boolean))];
  const plain = list.filter((w) => !/\d/.test(w));
  const digits = list.filter((w) => /\d/.test(w));
  // only one size and one colour per marker: the last given wins
  return [...plain, ...digits.slice(-1)].join('-');
};

/* ---------- spacing ---------- */

/** an inner spacing in % → the block's space step (none / s / default medium / l) */
export function spaceStep(v) {
  const steps = {
    0: 'space-none', 3: 'space-s', 5: '', 10: 'space-l',
  };
  const to = Object.keys(steps).map(Number).reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
  const d = Math.abs(to - v);
  return {
    option: steps[to], change: d === 0 ? 'renamed' : d <= 2 ? 'snapped' : 'moved', after: `${steps[to] || 'medium (default)'} (${to}%)`, delta: `${Math.round(d * 10) / 10} points`,
  };
}

/* ---------- columns, cards, hero ---------- */

const LAYOUTS = {
  '50/50': 'columns-50-50', '33/67': 'columns-33-67', '67/33': 'columns-67-33', '33/33/33': 'columns-3-cols', '25/25/25/25': 'columns-4-cols', '75/25': 'columns-75-25',
};
/** column widths in % → the nearest Columns layout */
export function columnLayout(widths) {
  const key = widths.map((w) => Math.round(w)).join('/');
  if (LAYOUTS[key]) return { option: LAYOUTS[key], change: 'renamed', after: LAYOUTS[key] };
  const same = Object.entries(LAYOUTS).filter(([k]) => k.split('/').length === widths.length);
  if (!same.length) {
    const n = Math.min(4, Math.max(2, widths.length));
    const name = { 2: 'columns-50-50', 3: 'columns-3-cols', 4: 'columns-4-cols' }[n];
    return { option: name, change: 'moved', after: `${name} (no layout with ${widths.length} columns)` };
  }
  const cost = (k) => k.split('/').reduce((s, w, i) => s + Math.abs(w - widths[i]), 0);
  const [k, name] = same.sort((a, b) => cost(a[0]) - cost(b[0]))[0];
  const d = Math.max(...k.split('/').map((w, i) => Math.abs(w - widths[i])));
  return {
    option: name, change: d <= 2 ? 'snapped' : 'moved', after: name, delta: `${Math.round(d)} points`,
  };
}
/** cards per row (12 / grid width) → the Cards per-row choice */
export function perRow(n) {
  const steps = {
    2: 'two-up', 3: 'three-up', 5: 'five-up', 6: 'six-up',
  };
  if (n === 4) return { option: 'three-up', change: 'moved', after: 'three-up (no four per row)' };
  const to = Object.keys(steps).map(Number).reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));
  return { option: steps[to], change: to === n ? 'renamed' : 'moved', after: steps[to] };
}
/** banner headline position (% of the slide) → hero-corp column and height */
const SIDES = { 'text-left': [6, 50], 'text-right': [55, 5], 'text-wide': [5, 5] };
const HEIGHTS = {
  'text-top': 5, 'text-upper': 18, 'text-middle': 30, 'text-lower': 45,
};
export function heroPosition(left, right, top) {
  const [side, [l, r]] = Object.entries(SIDES).sort((a, b) => (Math.abs(a[1][0] - left) + Math.abs(a[1][1] - right)) - (Math.abs(b[1][0] - left) + Math.abs(b[1][1] - right)))[0];
  const [height, t] = Object.entries(HEIGHTS).sort((a, b) => Math.abs(a[1] - top) - Math.abs(b[1] - top))[0];
  const shift = Math.max(Math.abs(l - left), Math.abs(r - right), Math.abs(t - top));
  return {
    options: [side, height], change: shift === 0 ? 'renamed' : shift <= 10 ? 'snapped' : 'moved', after: `${side}, ${height}`, delta: `${shift} points`,
  };
}

/* ---------- section styles ---------- */

// the 1:1 form's section looks that become Text style on the section's lines
export const SECTION_TEXT = {
  'h-serif': { on: 'h2, h3', words: ['serif'] },
  serif: { on: 'p, li', words: ['serif'] },
  'h1-medium': { on: 'h1', words: ['serif'] },
};
const SPACING_STYLE = /^(padding|margin)-|^(no-gap|pull-up|ps-\d)$/;
export const COPY_SIZE_STYLE = /^p-(\d+)(?:-(\d+))?$/;
export const LABEL_SIZE_STYLE = /^label-(\d+)(?:-(\d+))?$/;

/**
 * A section style of the 1:1 form → what it becomes.
 * @param {string} token The style name
 * @param {Set<string>} known Section style names the standard CSS styles (kept as they are)
 * @returns {{to: string[], change: string, after: string, text?: object}}
 */
export function sectionStyle(token, known) {
  if (SECTION.aliases[token]) {
    const to = SECTION.aliases[token];
    return { to, change: 'renamed', after: to.join(', ') || '(none)' };
  }
  if (SECTION.values.has(token)) return { to: [token], change: 'same', after: token };
  if (SECTION_TEXT[token]) {
    return {
      to: [], change: 'recarried', after: `Text style ${SECTION_TEXT[token].words.join('-')} on its ${SECTION_TEXT[token].on}`, text: SECTION_TEXT[token],
    };
  }
  if (token === 'center') return { to: ['text-center'], change: 'renamed', after: 'text-center' };
  if (token === 'divider' || /^separator/.test(token)) return { to: ['line-above'], change: 'renamed', after: 'line-above' };
  if (token === 'continued' || token === 'join') return { to: [], change: 'dropped', after: 'its own section, the standard gap above it' };
  if (SPACING_STYLE.test(token)) return { to: [], change: 'dropped', after: 'the standard gap' };
  if (COPY_SIZE_STYLE.test(token) || LABEL_SIZE_STYLE.test(token)) return { to: [], change: 'recarried', after: 'Text style size on its lines' };
  if (known.has(token)) return { to: [token], change: 'same', after: token };
  return { to: [token], change: 'unmapped', after: `${token} (kept: no rule, the standard CSS doesn't style it)` };
}

/**
 * A block option of the 1:1 form → what it becomes for that block.
 * @param {string} block The block name
 * @param {string} token The option
 * @param {Set<string>} known Option names the standard CSS / JS of the block reads
 */
export function blockOption(block, token, known) {
  const v = BLOCKS[block];
  if (v?.aliases[token]) {
    const to = v.aliases[token];
    return { to, change: 'renamed', after: to.join(', ') || '(none: the standard look)' };
  }
  if (v?.values.has(token)) return { to: [token], change: 'same', after: token };
  if (known.has(token)) return { to: [token], change: 'same', after: token };
  return { to: [token], change: 'unmapped', after: `${token} (kept: no rule)` };
}
