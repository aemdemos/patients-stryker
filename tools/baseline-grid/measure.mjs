/*
 * The measurement that runs inside a page (passed to Playwright's page.evaluate, so it must be
 * self-contained: no imports, no outside variables). For one page at one width it records:
 * - every text element in <main> (headings, paragraphs, list items, quotes, Text style runs):
 *   its size, its line height and the line height the formula gives for it;
 * - every margin and padding of sections, blocks, rows, cells and text elements, and every row gap
 *   between items stacked in a flex or grid layout;
 * - for each paragraph of two lines or more, the position of each line's baseline (where the
 *   letters stand), measured with zero-size markers, and the distance from one line to the next.
 * The formula: line height = size × 1.5 (text) or × 1.125 (headings and large text), rounded up to
 * the step; every space a whole number of steps. See README.md.
 */

/**
 * Measures the current page against the baseline-grid formula.
 * @param {{ unit: number, skip: string, largeText: string, largeBlocks: string }} options The grid
 *   step in px, a selector for what not to measure, a regular expression source for the class
 *   names of large text (Text style sizes that take the heading multiplier), and a selector for
 *   display text in blocks that takes it too (statistics numbers)
 * @returns {object} The measurements (texts, spaces, baselines, page size)
 */
export default function measure({
  unit, skip, largeText, largeBlocks,
}) {
  const U = unit;
  const LARGE = new RegExp(largeText);
  const on = (v) => Math.abs(v / U - Math.round(v / U)) < 0.02;
  const main = document.querySelector('main');
  const skipped = (el) => !!el.closest(skip);
  const label = (el) => (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const lineHeightOf = (cs) => (cs.lineHeight === 'normal' ? parseFloat(cs.fontSize) * 1.2 : parseFloat(cs.lineHeight));
  const texts = [];
  const spaces = [];
  const baselines = [];
  const paragraphs = [];
  const SPACE_PROPS = ['marginTop', 'marginBottom', 'paddingTop', 'paddingBottom'];

  // text: size, line height, and the formula's line height
  main.querySelectorAll('h1, h2, h3, h4, h5, h6, p, li, blockquote, span.text-marker').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.height < 1 || !el.textContent.trim() || skipped(el)) return;
    const cs = getComputedStyle(el);
    const isSpan = el.tagName === 'SPAN';
    // a Text style run with its parent's size and spacing is part of the parent's line
    if (isSpan) {
      const pcs = getComputedStyle(el.parentElement);
      if (pcs.fontSize === cs.fontSize && pcs.lineHeight === cs.lineHeight) return;
    }
    const size = parseFloat(cs.fontSize);
    const lh = lineHeightOf(cs);
    const sized = el.closest('span.text-marker[class*="ts-"]') || el;
    const heading = /^H[1-6]$/.test(el.tagName) || !!el.closest('h1, h2, h3, h4, h5, h6')
      || LARGE.test(sized.className) || !!(largeBlocks && el.closest(largeBlocks));
    const expected = Math.ceil((size * (heading ? 1.125 : 1.5)) / U - 1e-6) * U;
    texts.push({
      tag: el.tagName.toLowerCase(),
      cls: typeof el.className === 'string' ? el.className : '',
      text: label(el),
      fontSize: +size.toFixed(2),
      lineHeight: +lh.toFixed(2),
      rule: heading ? 'heading' : 'text',
      expected: +expected.toFixed(2),
      formula: Math.abs(lh - expected) < 0.05,
      onUnit: on(lh),
    });
    if (!isSpan) {
      SPACE_PROPS.forEach((k) => {
        const v = parseFloat(cs[k]);
        if (v > 0) {
          spaces.push({
            el: el.tagName.toLowerCase(), cls: el.className || '', text: label(el), prop: k, value: +v.toFixed(2), onUnit: on(v),
          });
        }
      });
      if (/^(P|LI|H[1-6]|BLOCKQUOTE)$/.test(el.tagName) && !el.querySelector('p, li')) paragraphs.push(el);
    }
  });

  // spaces of sections, blocks, rows and cells
  main.querySelectorAll('.section, .section > div, .block, .block > div, .block > div > div').forEach((el) => {
    if (skipped(el)) return;
    const cs = getComputedStyle(el);
    SPACE_PROPS.forEach((k) => {
      const v = parseFloat(cs[k]);
      if (v > 0) {
        spaces.push({
          el: 'div', cls: (el.className || '').slice(0, 80), text: '', prop: k, value: +v.toFixed(2), onUnit: on(v),
        });
      }
    });
  });

  // gaps between items of a flex or grid layout, where the items sit above each other
  main.querySelectorAll('*').forEach((el) => {
    if (skipped(el)) return;
    const cs = getComputedStyle(el);
    if (!/flex|grid/.test(cs.display)) return;
    const v = parseFloat(cs.rowGap);
    if (!(v > 0)) return;
    const tops = new Set([...el.children]
      .filter((k) => k.getBoundingClientRect().height > 0)
      .map((k) => Math.round(k.getBoundingClientRect().top)));
    if (tops.size < 2) return;
    const block = el.closest('.block') || el;
    spaces.push({
      el: 'gap',
      cls: (typeof el.className === 'string' ? el.className : '').slice(0, 80),
      block: (typeof block.className === 'string' ? block.className : '').split(' ').slice(0, 3).join(' '),
      text: '',
      prop: 'rowGap',
      value: +v.toFixed(2),
      onUnit: on(v),
    });
  });

  // baselines: a zero-size marker after every space stands on its line's baseline; text raised
  // or lowered off the line on purpose (footnote numbers: sup, sub) is left out
  paragraphs.forEach((el) => {
    const onLine = (node) => {
      let x = node.parentElement;
      while (x && x !== el.parentElement) {
        const xc = getComputedStyle(x);
        if (/^(SUP|SUB)$/.test(x.tagName) || xc.verticalAlign !== 'baseline'
          || (xc.position === 'relative' && parseFloat(xc.top) !== 0)) return false;
        x = x.parentElement;
      }
      return true;
    };
    const textNodes = () => {
      const list = [];
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node) {
        if (node.textContent.trim() && onLine(node)) list.push(node);
        node = walker.nextNode();
      }
      return list;
    };
    const nodes = textNodes();
    const runs = new Set();
    const runLineHeights = [];
    nodes.forEach((node) => {
      const rcs = getComputedStyle(node.parentElement);
      runs.add(`${rcs.fontFamily.split(',')[0].replace(/"/g, '')} ${rcs.fontWeight} ${parseFloat(rcs.fontSize).toFixed(1)}px / ${lineHeightOf(rcs).toFixed(1)}px`);
      runLineHeights.push(lineHeightOf(rcs));
    });
    const marks = [];
    nodes.forEach((node) => {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(?<=\s)/).forEach((part) => {
        const m = document.createElement('span');
        m.style.cssText = 'display:inline-block;width:0;height:0;margin:0;padding:0;vertical-align:baseline';
        frag.append(m, document.createTextNode(part));
        marks.push(m);
      });
      node.replaceWith(frag);
    });
    // each marker's baseline on the page, to the half pixel
    const baselineOf = (m) => {
      const y = m.getBoundingClientRect().bottom + window.scrollY;
      return Math.round(y * 2) / 2;
    };
    const ys = [...new Set(marks.map(baselineOf))].sort((a, b) => a - b);
    marks.forEach((m) => m.remove());
    el.normalize();
    const lines = ys.reduce((acc, y) => {
      if (!acc.length || y - acc[acc.length - 1] > 2) acc.push(y);
      return acc;
    }, []);
    if (lines.length < 2) return;
    const pitches = lines.slice(1).map((y, i) => +(y - lines[i]).toFixed(1));
    const step = Math.max(...runLineHeights);
    const pcs = getComputedStyle(el);
    baselines.push({
      text: label(el),
      paraFont: `${parseFloat(pcs.fontSize)}px / ${lineHeightOf(pcs)}px`,
      step,
      lines: lines.length,
      pitches,
      runs: [...runs],
    });
  });

  return {
    url: window.location.href,
    width: window.innerWidth,
    height: document.documentElement.scrollHeight,
    texts,
    spaces,
    baselines,
  };
}
