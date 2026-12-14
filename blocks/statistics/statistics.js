// Per-stat color is authored as a keyword in the row's first cell (real content,
// so it persists through DA → preview → publish, unlike an editor-only class).
// Map each keyword to its CSS class; the cell is consumed during decoration.
const COLOR_CLASSES = {
  teal: 'statistics-teal',
  gold: 'statistics-gold',
  'dark-gold': 'statistics-dark-gold',
  navy: 'statistics-navy',
  sage: 'statistics-sage',
  purple: 'statistics-purple',
};

// default color when the authored keyword is missing or unrecognized (e.g. an
// author typed it wrong in DA); mirrors the model's default option
const DEFAULT_COLOR_CLASS = 'statistics-teal';

// read the authored column count from the `cols-N` variant class (default 3);
// rows are not set — the grid flows them automatically from the item count
function readColumns(block) {
  const match = [...block.classList]
    .map((c) => c.match(/^cols-(\d+)$/))
    .find(Boolean);
  return match ? Number(match[1]) : 3;
}

// count-up animation duration in ms (from 0 to each stat's authored value)
const COUNTUP_DURATION = 2000;

// parse the first numeric token out of a stat value, keeping any surrounding
// text (e.g. "$", "%", "x", "M"). Returns null when there is no number to animate.
function parseStatNumber(text) {
  const match = text.match(/-?\d[\d,]*(?:\.\d+)?/);
  if (!match) return null;
  const raw = match[0];
  const decimals = raw.includes('.') ? raw.split('.')[1].length : 0;
  return {
    prefix: text.slice(0, match.index),
    suffix: text.slice(match.index + raw.length),
    target: parseFloat(raw.replace(/,/g, '')),
    decimals,
    grouped: raw.includes(','),
  };
}

// format an in-progress value back into the original shape (prefix/suffix,
// decimal places, and thousands grouping if the source used it)
function formatStatNumber(value, {
  prefix, suffix, decimals, grouped,
}) {
  const safe = value + 0 === 0 ? 0 : value; // normalize -0 → 0
  const number = grouped
    ? safe.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : safe.toFixed(decimals);
  return `${prefix}${number}${suffix}`;
}

/**
 * Wires up the count-up animation for a statistics block: each stat's number
 * counts from 0 to its value over COUNTUP_DURATION whenever the block scrolls
 * into view, resetting to 0 when it leaves so it replays on return.
 * Also used by other blocks (Columns `large-numbers`): `selector` finds the stats and
 * `targetOf` the element whose text is the number.
 * @param {Element} block the decorated block
 * @param {string} [selector] the stats in the block
 * @param {function(Element): Element} [targetOf] the element holding a stat's number text
 */
export function setupCountUp(block, selector = '.statistics-value', targetOf = (el) => el.querySelector('.statistics-number') || el.querySelector('p') || el) {
  // honor reduced-motion: leave the authored values untouched, no animation
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // collect only the stats that actually contain a number
  const stats = [...block.querySelectorAll(selector)]
    .map((el) => {
      const target = targetOf(el);
      const parsed = parseStatNumber(target.textContent.trim());
      return parsed ? { target, parsed } : null;
    })
    .filter(Boolean);
  if (!stats.length) return;

  let raf = null;

  const render = (progress) => {
    stats.forEach(({ target, parsed }) => {
      const value = progress >= 1 ? parsed.target : progress * parsed.target;
      target.textContent = formatStatNumber(value, parsed);
    });
  };

  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
  };

  const run = () => {
    stop();
    const start = performance.now();
    const tick = (now) => {
      // clamp to [0, 1] — the lower guard avoids a first-frame negative progress
      // (which would render "-0") if `now` is marginally before `start`
      const progress = Math.max(0, Math.min((now - start) / COUNTUP_DURATION, 1));
      render(progress);
      raf = progress < 1 ? requestAnimationFrame(tick) : null;
    };
    raf = requestAnimationFrame(tick);
  };

  // hold at 0 until the block first enters the viewport
  render(0);

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        run();
      } else {
        stop();
        render(0);
      }
    });
  });
  observer.observe(block);
}

/**
 * A stryker.com (corp) row, in review on draft pages (docs/standardisation/statistics.md):
 * [number, text] with an optional colour keyword first and an optional image cell anywhere
 * (shown where it is authored). In the number cell, the paragraph with the number is the
 * number; other lines (stryker.com's "in", "served by") are small lines above or below it.
 * A row without a keyword takes the block's Number colour option.
 * @param {Element} row The authored row
 * @param {Element} item The list item to fill
 */
function decorateStdRow(row, item) {
  const cells = [...row.children];
  const first = cells[0];
  const keyword = first && !first.querySelector('picture') && cells.length >= 3
    && COLOR_CLASSES[first.textContent.trim().toLowerCase()];
  if (keyword) {
    item.classList.add(keyword);
    cells.shift().remove();
  }
  let texts = 0;
  cells.forEach((cell) => {
    if (cell.querySelector('picture') && !cell.textContent.trim()) {
      cell.className = 'statistics-image';
    } else {
      cell.className = texts === 0 ? 'statistics-value' : 'statistics-desc';
      texts += 1;
    }
    item.append(cell);
  });
  const value = item.querySelector('.statistics-value');
  const paragraphs = value ? [...value.querySelectorAll(':scope > p')] : [];
  const number = paragraphs.find((p) => /\d/.test(p.textContent));
  if (number && paragraphs.length > 1) {
    number.classList.add('statistics-number');
    paragraphs.filter((p) => p !== number).forEach((p) => p.classList.add('statistics-line'));
  }
}

/**
 * loads and decorates the statistics block
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const std = document.body.classList.contains('corp') && document.body.classList.contains('standardised');
  block.style.setProperty('--statistics-columns', readColumns(block));

  const list = document.createElement('ul');
  list.className = 'statistics-list';

  [...block.children].forEach((row) => {
    const item = document.createElement('li');
    item.className = 'statistics-item';
    if (std) {
      decorateStdRow(row, item);
      list.append(item);
      return;
    }

    const cells = [...row.children];
    // A full stat row is [color, value, description] (3 cells). The first cell is
    // the color keyword — consume it and apply the matching class, falling back
    // to the default color for a missing/mistyped keyword. Rows with only 2 cells
    // (no color authored) keep the default color and are treated as [value, desc].
    if (cells.length >= 3) {
      const keyword = cells[0].textContent.trim().toLowerCase();
      item.classList.add(COLOR_CLASSES[keyword] || DEFAULT_COLOR_CLASS);
      cells.shift().remove();
    } else {
      item.classList.add(DEFAULT_COLOR_CLASS);
    }

    // `icons` variant (www.stryker.com Mako global statistics): a 4th cell holds the stat's
    // icon, shown left of its number and description (statistics-corp.css). Without the
    // variant the block keeps its 2 / 3-cell model; an extra cell is left out as before.
    if (block.classList.contains('icons')) {
      const iconCell = cells.find((cell) => cell.querySelector('picture, img'));
      if (iconCell) {
        cells.splice(cells.indexOf(iconCell), 1);
        iconCell.className = 'statistics-icon';
        item.append(iconCell);
      }
    }

    const [value, desc] = cells;
    if (value) {
      value.className = 'statistics-value';
      item.append(value);
    }
    if (desc) {
      desc.className = 'statistics-desc';
      item.append(desc);
    }

    list.append(item);
  });

  block.replaceChildren(list);

  // optional count-up animation, enabled via the `count-up` authoring variant
  // (always on for the stryker.com numbers in review, except numbers beside their text)
  const countUp = block.classList.contains('count-up') || (std && !block.classList.contains('inline'));
  if (countUp) setupCountUp(block);
}
