/*
 * The checks the report applies to the measurements (measure.mjs), shared by validate.mjs and
 * report.mjs so the console summary and the report always agree.
 */

/**
 * A page's short name in file names: its `slug` in the config, else the last part of its path.
 * @param {{ slug?: string, url: string }} page The page
 * @returns {string} The slug
 */
export const slugOf = (page) => page.slug || new URL(page.url).pathname.replace(/\/$/, '').split('/').pop() || 'index';

/**
 * The file name of one page's measurements: its slug, which version (before: the page without
 * the grid) and the width.
 * @param {object} page The page
 * @param {string} version 'after' or 'before'
 * @param {number} width The viewport width
 * @returns {string} The file name
 */
export const resultName = (page, version, width) => `${slugOf(page)}${version === 'before' ? '.before' : ''}-${width}.json`;

/**
 * What the validator does not measure: the site frame, embedded media, forms and widgets, the
 * disclaimer section (small print and reference lists), which keeps its own spacing by decision,
 * and quotes (`grid-quote`), which keep their size and line spacing by decision.
 */
export const DEFAULT_SKIP = 'header, footer, nav, .sticky-nav, .carousel-corp-dots, .widget, .marketo-form, form, .dm-video-wrapper, video, .section.disclaimer, .grid-quote';

/**
 * Class names of large text: the Text style sizes that take the heading multiplier (X-large and
 * larger, and the Headline sizes), as in the baseline-grid theme.
 */
export const DEFAULT_LARGE_TEXT = '\\bts-(xl|xxl|xxxl|xxxxl|hl\\d+)\\b';

/** Display text in blocks that takes the heading multiplier too: the statistics numbers. */
export const DEFAULT_LARGE_BLOCKS = '.statistics .statistics-value';

/**
 * Whether a paragraph's line spacing follows the formula: every baseline-to-baseline distance is a
 * whole number of steps, and in a paragraph set in one font it is the formula's line height (or
 * a whole multiple of it, where a line is left empty).
 * @param {object} b A baseline record (measure.mjs)
 * @param {number} unit The grid step in px
 * @returns {boolean} True when the line spacing follows the formula
 */
export function lineSpacingOnFormula(b, unit) {
  const onGrid = b.pitches.every((p) => Math.abs(p / unit - Math.round(p / unit)) < 0.13);
  const onLineHeight = b.pitches.every((p) => Math.round(p / b.step) >= 1
    && Math.abs(p / b.step - Math.round(p / b.step)) < 0.03);
  return onGrid && (onLineHeight || b.runs.length > 1);
}

/**
 * Why a paragraph's line spacing does not follow the formula.
 * @param {object} b A baseline record
 * @param {number} unit The grid step in px
 * @returns {string} The reason, in plain words
 */
export function lineSpacingReason(b, unit) {
  if (b.runs.length > 1) return 'two fonts or sizes in one paragraph';
  if (b.pitches.every((p) => Math.abs(p / unit - Math.round(p / unit)) < 0.13)) {
    return `on the grid, but at the paragraph's own line spacing (${b.paraFont}), not the text's`;
  }
  return `the text's font differs from the paragraph's own (${b.paraFont})`;
}

/**
 * A page's counts: line heights on the formula, spaces on the grid, paragraphs whose line
 * spacing follows the formula, and the share of line heights and spaces that are whole steps.
 * @param {object} d The measurements of one page at one width
 * @param {number} unit The grid step in px
 * @returns {object} The counts
 */
export function summarise(d, unit) {
  const steps = [...d.texts.map((t) => t.onUnit), ...d.spaces.map((s) => s.onUnit)];
  return {
    lineHeights: [d.texts.filter((t) => t.formula).length, d.texts.length],
    spaces: [d.spaces.filter((s) => s.onUnit).length, d.spaces.length],
    lineSpacing: [
      d.baselines.filter((b) => lineSpacingOnFormula(b, unit)).length,
      d.baselines.length,
    ],
    onStep: steps.length ? Math.round((100 * steps.filter(Boolean).length) / steps.length) : 100,
    height: d.height,
  };
}
