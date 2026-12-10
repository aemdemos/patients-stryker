/*
 * Text styles of one line (a heading, paragraph, list item or block cell): the 1:1 form's colon
 * markers (`:Gold::x1p5:text` to `:end:` or the end of the line, rs-code/scripts/colon-tags.js)
 * plus the section's own text style on the line (a section style or settings row of the 1:1
 * form that the standard carries as Text style) → standard Text style markers
 * (`:start-gold-xl:text:end:`, scripts/span-markers.js).
 *
 * Every stretch of text gets one marker pair with its whole style (the line's, then the runs
 * open around it: sizes multiply, as the 1:1 renderer's nested spans do; the inner colour and
 * font win), inside its own text node. So pairs never cut through bold or italic, never nest and
 * never stand directly against each other, which the standard renderer reads one way only (the
 * inner pair, the outer dropped).
 */
import { styleWord, markerName, textSizeWord } from './rules.mjs';

const TOKEN = /:([a-z][a-z0-9-]*):/gi;
const INLINE = new Set(['A', 'B', 'BR', 'DEL', 'EM', 'I', 'S', 'SPAN', 'STRONG', 'SUB', 'SUP', 'U']);
const SIZE = {
  s: 0.8, l: 1.25, xl: 1.5, xxl: 1.75, xxxl: 2, xxxxl: 2.5,
};
const COLOURS = ['gold', 'white', 'blue', 'purple', 'teal', 'grey', 'navy', 'light-gray', 'black', 'palegrey', 'midgrey', 'darkgold'];
const FONTS = ['serif', 'body', 'sans'];
const isStyle = (name) => name.toLowerCase() === 'end' || !!styleWord(name);

/** text nodes of a line (not those of a nested line or code) */
function textNodesOf(line) {
  const out = [];
  const walk = (el) => el.childNodes.forEach((n) => {
    if (n.nodeType === 3) out.push(n);
    else if (n.nodeType === 1 && INLINE.has(n.tagName)) walk(n);
  });
  walk(line);
  return out;
}

/** the style of a stretch: the word sets around it, outer first, merged */
export function mergeAll(sets) {
  let factor = 1;
  let head = '';
  let colour = '';
  let font = '';
  const other = [];
  sets.flat().forEach((w) => {
    if (SIZE[w]) factor *= SIZE[w];
    else if (/^hl\d+$/.test(w)) { head = w; factor = 1; } else if (COLOURS.includes(w)) colour = w;
    else if (FONTS.includes(w)) font = w;
    else if (!other.includes(w)) other.push(w);
  });
  const size = head || (Math.abs(factor - 1) > 0.001 ? textSizeWord(factor).word : '');
  return [colour, font, ...other, size].filter(Boolean);
}

/**
 * Converts the markers of one line, in place.
 * @param {Element} line The line
 * @param {string[]} lineWords The section's text style for this line ([] = none)
 * @param {(crumb: object) => void} crumb Records a breadcrumb
 * @param {{boldBody?: boolean, sectionFont?: boolean}} [opts] boldBody: bold text keeps the body
 *   font (`body` on it); sectionFont: the line's font words skip its bold text
 * @returns {number} the marker pairs written
 */
export function convertLine(line, lineWords, crumb, opts = {}) {
  const nodes = textNodesOf(line);
  const where = () => line.textContent.replace(TOKEN, '').replace(/\s+/g, ' ').trim().slice(0, 70);
  const stack = []; // the 1:1 runs open: their words
  let pairs = 0;
  let adjacent = false; // the last token was a style marker (a group of them is one run)
  nodes.forEach((node) => {
    const src = node.nodeValue;
    const bold = opts.boldBody && node.parentElement.closest('strong, b')
      && !node.parentElement.closest('em, i, h1, h2, h3, h4, h5, h6');
    let out = '';
    let last = 0;
    const emit = (text) => {
      if (!text) return;
      if (!text.trim()) { out += text; adjacent = false; return; }
      adjacent = false;
      // (the section's font is the line's, not its bold words': stryker.com's bold stays Futura
      // bold, as in the 1:1 renderer, where the section font is set on the line and bold sets
      // its own)
      const inBold = node.parentElement.closest('strong, b');
      const own = opts.sectionFont && inBold ? lineWords.filter((w) => !FONTS.includes(w)) : lineWords;
      const words = mergeAll([own, ...stack, bold ? ['body'] : []]);
      if (!words.length) { out += text; return; }
      // (spaces at either end stay outside the pair)
      const lead = text.match(/^\s*/)[0];
      const trail = text.match(/\s*$/)[0];
      out += `${lead}:start-${markerName(words)}:${text.trim()}:end:${trail}`;
      pairs += 1;
    };
    [...src.matchAll(TOKEN)].forEach((m) => {
      if (!isStyle(m[1])) return;
      emit(src.slice(last, m.index));
      last = m.index + m[0].length;
      if (m[1].toLowerCase() === 'end') { stack.pop(); adjacent = false; return; }
      const w = styleWord(m[1]);
      if (w.change !== 'renamed' || !w.word) {
        crumb({
          where: where(),
          property: w.kind,
          before: m[1],
          after: w.after,
          rule: {
            alignment: 'alignment', indent: 'alignment', 'headline size': 'headline-size', 'text size': 'text-size',
          }[w.kind] || 'text-colour',
          change: w.change,
          delta: w.delta,
        });
      }
      if (adjacent && stack.length) stack[stack.length - 1].push(w.word);
      else stack.push([w.word]);
      adjacent = true;
    });
    emit(src.slice(last));
    node.nodeValue = out;
  });
  return pairs;
}
