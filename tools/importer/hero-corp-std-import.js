/*
 * In review (staging build only, STD_DRAFT_IMPORT; docs/standardisation/hero-corp.md): the
 * stryker.com slide values → the named hero-corp options and Text style.
 *   position     slide margin-left / width / top → text-left / -right / -wide and text-top /
 *                -upper / -middle / -lower (slide-position.js, the nearest of each)
 *   box          the headline's bg-* class → box-white / -gold / -blue / -gray / -dark /
 *                -gold-gradient / -purple-gradient / -blue-gradient
 *   title colour the colour of most bold runs (black = none) → title-gold / -white /
 *                -light-gray / -blue; subline colour: the same for the plain runs
 *   phone        mobile_Bottom → mobile-below; mobile-text-black stays
 *   text sizes   each fontsize-N-vw / fontsize-Nem run → a bracket tag ([[size-N-vw]…]),
 *                which corp-text-markers.js turns into its Text style marker (hl15 … hl45,
 *                l … xxxxl)
 */
import { slidePosition } from './slide-position.js';
import { STD_DRAFT_IMPORT, stdProductPage } from './transformers/corp-text-markers.js';

const BOXES = {
  'bg-white': 'box-white',
  'bg-gold': 'box-gold',
  'bg-blue': 'box-blue',
  'bg-light-gray': 'box-gray',
  'bg-dark-gray': 'box-dark',
  'bg-golden-gradient': 'box-gold-gradient',
  'bg-dark-purple-gradient': 'box-purple-gradient',
  'bg-dark-blue-gradient': 'box-blue-gradient',
  'bg-purple': 'box-purple',
  'bg-teal': 'box-teal',
  'bg-black': 'box-black',
  'bg-lighter-gray': 'box-pale-gray',
  'bg-gray': 'box-mid-gray',
  'bg-orange': 'box-dark-gold',
  'bg-gray-gradient': 'box-gray-gradient',
  'bg-dark-teal-gradient': 'box-teal-gradient',
  'bg-dark-orange-gradient': 'box-orange-gradient',
};

// stryker.com colour values → the title / subline colour names (black = the default)
const COLOURS = [
  [/^(#ffb500|rgba?\(\s*255\s*,\s*181\s*,\s*0\s*(,\s*1\s*)?\))$/i, 'gold'],
  [/^(#fff(fff)?|white|rgba?\(\s*255\s*,\s*255\s*,\s*255\s*(,\s*1\s*)?\))$/i, 'white'],
  [/^(#edeeec|rgba?\(\s*237\s*,\s*238\s*,\s*236\s*(,\s*1\s*)?\))$/i, 'light-gray'],
  [/^(#1c5687|rgba?\(\s*28\s*,\s*86\s*,\s*135\s*(,\s*1\s*)?\))$/i, 'blue'],
];
const CLASS_COLOURS = {
  'color-gold': 'gold', 'color-white': 'white', 'color-light-gray': 'light-gray', 'color-blue': 'blue',
};

function colourOf(node, stop) {
  let el = node.nodeType === 1 ? node : node.parentElement;
  while (el && el !== stop) {
    const style = (el.getAttribute && el.getAttribute('style')) || '';
    const m = style.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
    if (m) {
      const value = m[1].trim();
      const hit = COLOURS.find(([re]) => re.test(value));
      return hit ? hit[1] : 'other';
    }
    const cls = [...(el.classList || [])].find((c) => CLASS_COLOURS[c]);
    if (cls) return CLASS_COLOURS[cls];
    el = el.parentElement;
  }
  return '';
}

/**
 * The title / subline colour options of a headline: the colour most of its bold (title) or
 * plain (subline) text has, when it is one of the four named colours.
 * @param {Element} headline the source .c-largeheadline (or overlay)
 * @returns {string[]} the options
 */
export function colourOptions(headline) {
  const counts = { title: {}, subline: {} };
  const doc = headline.ownerDocument;
  const walker = doc.createTreeWalker(headline, 4);
  let node = walker.nextNode();
  while (node) {
    const len = node.textContent.trim().length;
    if (len) {
      const bold = !!node.parentElement.closest('.futura-bold, b, strong');
      const role = bold ? 'title' : 'subline';
      const colour = colourOf(node, headline) || 'black';
      counts[role][colour] = (counts[role][colour] || 0) + len;
    }
    node = walker.nextNode();
  }
  // in review (product pages): a title / subline colour only when every such run has it (each
  // run keeps its own colour as Text style otherwise)
  const uniform = STD_DRAFT_IMPORT && stdProductPage(doc);
  return ['title', 'subline'].flatMap((role) => {
    const entries = Object.entries(counts[role]).sort((a, b) => b[1] - a[1]);
    const [top] = entries;
    if (uniform && entries.length > 1) return [];
    return top && ['gold', 'white', 'light-gray', 'blue'].includes(top[0]) ? [`${role}-${top[0]}`] : [];
  });
}

/**
 * Wraps the text of each sized run (span.fontsize-N-vw / span.fontsize-Nem) in a bracket tag
 * of its size, for corp-text-markers.js. Call before the spans are unwrapped.
 * @param {Element} root a copy of the headline line
 */
export function sizeBrackets(root) {
  const doc = root.ownerDocument;
  root.querySelectorAll('span[class*="fontsize-"]').forEach((span) => {
    if (!span.textContent.trim()) return;
    const cls = [...span.classList].find((c) => /^fontsize-/.test(c));
    let tag = '';
    let m = cls.match(/^fontsize-(\d+(?:-\d+)?)-?vw$/);
    if (m) tag = `size-${m[1]}-vw`;
    m = cls.match(/^fontsize-(\d+(?:-\d+)?)em$/);
    if (m) tag = `text-${m[1]}`;
    if (!tag || span.querySelector('span[class*="fontsize-"]')) return;
    span.prepend(doc.createTextNode(`[[${tag}]`));
    span.append(doc.createTextNode(']'));
  });
}

/**
 * The named options of a slide.
 * @param {object} slide the source values
 * @param {number|null} slide.left margin-left in %
 * @param {number|null} slide.right the right inset in %
 * @param {number|null} slide.top top in %
 * @param {Element|null} slide.overlay the .overlayparsys (phone layout, mobile-text-black)
 * @param {Element|null} slide.headline the .c-largeheadline (box, colours)
 * @param {number} [slide.inset] the headline's own left padding in % (slide-position.js)
 * @returns {string[]} the options after image-slide
 */
export function slideOptions({
  left, right, top, overlay, headline, inset = 0,
}) {
  const options = [...slidePosition(left, right, top, inset).options];
  const boxed = headline && headline.querySelector('.has-background[class*="bg-"]');
  // the box colour noted before the page steps unwrapped a rich-text box (sections transformer)
  const bg = (boxed && [...boxed.classList].find((c) => BOXES[c]))
    || (overlay && BOXES[overlay.getAttribute('data-std-box')] && overlay.getAttribute('data-std-box'));
  if (bg) options.push(BOXES[bg]);
  if (headline) options.push(...colourOptions(headline));
  if (overlay && overlay.classList.contains('mobile_Bottom')) options.push('mobile-below');
  if (overlay && (overlay.classList.contains('mobile-text-black') || overlay.querySelector('.mobile-text-black'))) options.push('mobile-text-black');
  return options;
}

/**
 * Removes the colour of bracket tags that only repeat what the options already give: the
 * title / subline colour of the slide, or white on a dark headline box. Other classes of a
 * tag stay; a tag left without classes goes (its text stays).
 * @param {Element[]} lines the headline lines
 * @param {Set<string>} colours the colour names to drop (gold, white …)
 */
export function dropColourTags(lines, colours) {
  if (!colours.size) return;
  const TOKEN = /\[\[([^\][]+)\]|\]/g;
  lines.forEach((line) => {
    const doc = line.ownerDocument;
    const walker = doc.createTreeWalker(line, 4);
    const nodes = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
    const stack = [];
    const edits = [];
    nodes.forEach((node) => {
      TOKEN.lastIndex = 0;
      let m = TOKEN.exec(node.nodeValue);
      while (m) {
        if (m[1] !== undefined) {
          const classes = m[1].split(',').map((c) => c.trim());
          const kept = classes.filter((c) => !colours.has((c.match(/^color-(.+)$/) || [])[1]));
          const token = {
            node,
            start: m.index,
            end: m.index + m[0].length,
            kept,
            changed: kept.length !== classes.length,
          };
          stack.push(token);
          if (token.changed) edits.push(token);
        } else if (stack.length) {
          const open = stack.pop();
          if (open.changed && !open.kept.length) {
            edits.push({
              node, start: m.index, end: m.index + 1, kept: null, changed: true,
            });
          }
        }
        m = TOKEN.exec(node.nodeValue);
      }
    });
    // last first, so the offsets in each node stay valid
    edits.reverse().forEach((e) => {
      let out = '';
      if (e.kept && e.kept.length) out = `[[${e.kept.join(',')}]`;
      e.node.nodeValue = e.node.nodeValue.slice(0, e.start) + out + e.node.nodeValue.slice(e.end);
    });
  });
}

/**
 * The empty gold or gold-gradient band right after a slide (stryker.com c-full-bleed-panel):
 * the stripe option; the band itself is removed.
 * @param {Element} element the slide's carousel
 * @returns {string} stripe-gold, stripe-gradient or ''
 */
export function takeStripe(element) {
  // (found before the page is rebuilt into sections: markStripes)
  const marked = element.closest('[data-std-stripe]') || element.querySelector('[data-std-stripe]');
  if (marked) return marked.getAttribute('data-std-stripe');
  let el = element;
  for (let i = 0; el && i < 6; i += 1) {
    let next = el.nextElementSibling;
    // (an empty component between them, e.g. an unset Full Width Image: ProCuity article)
    while (next && !next.matches('.fullbleedpanel') && !next.textContent.trim()
      && !next.querySelector('img, iframe, [data-asset-path]')) next = next.nextElementSibling;
    if (next) {
      const panel = next.matches('.fullbleedpanel') ? next.querySelector('.c-full-bleed-panel') : null;
      if (!panel || panel.textContent.replace(/[\s\u00a0]+/g, '') || panel.querySelector('img, iframe')) return '';
      let stripe = '';
      if (panel.classList.contains('bg-gold')) stripe = 'stripe-gold';
      else if (panel.classList.contains('bg-golden-gradient')) stripe = 'stripe-gradient';
      if (stripe) next.remove();
      return stripe;
    }
    el = el.parentElement;
  }
  return '';
}

/**
 * The slide's background video (a Dynamic Media standalone video in the slide) as the link the
 * video block reads, with its poster.
 * @param {Element} slide the carousel slide
 * @returns {string} the video URL, or ''
 */
export function slideVideo(slide) {
  const asset = slide.querySelector('.c-standalone-video [data-asset-path], [data-asset-type^="video"][data-asset-path]');
  const path = asset && asset.getAttribute('data-asset-path');
  if (!path || path.startsWith('/content/dam/')) return '';
  const base = 'https://media-assets.stryker.com/is';
  return `${base}/content/${path}.m3u8?poster=${base}/image/${path}?fit=constrain,1&wid=909&hei=511`;
}

/*
 * A single slide whose image is a product cut-out in the right half of the grid
 * (.standaloneimage with aem-GridColumn--offset--default--6 / --default--6, on a white XF) and
 * the text on the left: stryker.com's page intro, not a banner, so the Hero Corp (page-hero)
 * layout, text left, image right (Isolibrium, LIFEPAK 35).
 * @param {Element} slide The .carouselslide
 * @param {Element|null} overlay Its .overlayparsys
 * @returns {boolean} Whether it is a page intro
 */
export function productSlide(slide, overlay) {
  const ef = slide.querySelector('.experienceFragment-ef');
  const col = ef && ef.querySelector('.standaloneimage');
  if (!overlay || !col) return false;
  let offset = Number((col.className.match(/aem-GridColumn--offset--default--(\d+)/) || [])[1] || 0);
  let width = Number((col.className.match(/aem-GridColumn--default--(\d+)/) || [])[1] || 0);
  // the image in a building block of its own (ProCuity: a 6-column image in a block at offset
  // 6 of 12): the block's place in the 12-column grid
  const block = col.parentElement && col.parentElement.parentElement;
  const inner = Number(((col.parentElement && col.parentElement.className) || '').match(/aem-Grid--default--(\d+)/)?.[1] || 0);
  if (block && block.matches('.buildingblock') && inner) {
    const blockOffset = Number((block.className.match(/aem-GridColumn--offset--default--(\d+)/) || [])[1] || 0);
    const blockWidth = Number((block.className.match(/aem-GridColumn--default--(\d+)/) || [])[1] || 0);
    if (blockWidth) {
      offset = blockOffset + (offset * blockWidth) / inner;
      width = (width * blockWidth) / inner;
    }
  }
  const dark = /\bbg-(?!white)[a-z-]+/.test(ef.className);
  return offset >= 5 && width > 0 && offset + width <= 12 && !dark;
}

const cleanText = (value) => (value || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * One line of the page intro: its words and inline formatting, and the size, serif and gold
 * it has on stryker.com (a fontsize-<n>em span, or the size tag an earlier step wrote).
 * @param {Element} el The source line
 * @returns {{node: Element, size: string, serif: boolean, gold: boolean}} The line
 */
function introLine(el) {
  const doc = el.ownerDocument;
  const box = doc.createElement('div');
  [...el.childNodes].forEach((n) => box.append(n.cloneNode(true)));
  const sizeSpan = box.querySelector('[class*="fontsize-"]');
  let size = sizeSpan ? ((sizeSpan.className.match(/fontsize-(\d+(?:-\d+)?)em/) || [])[1] || '') : '';
  // a size tag an earlier step wrote counts from the 14px text, not from the line
  let tagged = false;
  let serif = !!box.querySelector('.urw-egyptienne');
  let gold = !!box.querySelector('[style*="ffb500" i], [style*="255, 181, 0"], [style*="255,181,0"]');
  // size / font / colour tags an earlier step wrote ([[text-1-5,serif]…]): read, then dropped
  const walker = doc.createTreeWalker(box, 4);
  const texts = [];
  for (let t = walker.nextNode(); t; t = walker.nextNode()) texts.push(t);
  let open = 0;
  texts.forEach((t) => {
    t.nodeValue = t.nodeValue.replace(/\[\[([^\]]+)\]/g, (m, raw) => {
      open += 1;
      raw.split(',').map((c) => c.trim()).forEach((c) => {
        const s = c.match(/^(?:text|size)-(\d+(?:-\d+)?)$/);
        if (s && !size) {
          [, size] = s;
          tagged = true;
        }
        if (c === 'serif') serif = true;
        if (c === 'color-gold') gold = true;
      });
      return '';
    });
  });
  for (let i = texts.length - 1; i >= 0 && open > 0; i -= 1) {
    while (open > 0 && texts[i].nodeValue.includes(']')) {
      const at = texts[i].nodeValue.lastIndexOf(']');
      texts[i].nodeValue = texts[i].nodeValue.slice(0, at) + texts[i].nodeValue.slice(at + 1);
      open -= 1;
    }
  }
  box.querySelectorAll('span, font').forEach((span) => span.replaceWith(...span.childNodes));
  box.querySelectorAll('*').forEach((node) => {
    [...node.attributes].forEach((attr) => {
      if (!(node.tagName === 'A' && attr.name === 'href')) node.removeAttribute(attr.name);
    });
  });
  return {
    node: box, size, serif, gold, tagged,
  };
}

/**
 * The page intro's copy rows: the title (h1, gold as bold + italic when gold on the source),
 * the subhead (the next heading, h2) and the text, each sized once with its Text style tag.
 * @param {Element} overlay The slide's .overlayparsys
 * @returns {Element[]} The lines
 */
export function introCopy(overlay) {
  const doc = overlay.ownerDocument;
  const lines = [...overlay.querySelectorAll('h1, h2, h3, p')]
    .filter((el) => !el.parentElement.closest('h1, h2, h3, p')
      && !el.closest('.curatedcta, .buttonset, .c-curatedcta')
      && cleanText(el.textContent.replace(/\[\[[^\]]+\]|\]/g, '')));
  let title = false;
  return lines.map((el) => {
    const line = introLine(el);
    let tag = 'p';
    if (/^H[1-3]$/.test(el.tagName)) tag = title ? 'h2' : 'h1';
    if (tag === 'h1') title = true;
    const out = doc.createElement(tag);
    if (tag === 'h1') {
      // the title is bold (Futura); gold is the conventions' bold + italic
      line.node.querySelectorAll('strong, b').forEach((s) => s.replaceWith(...s.childNodes));
      const strong = doc.createElement('strong');
      const inner = line.gold ? doc.createElement('em') : strong;
      while (line.node.firstChild) inner.append(line.node.firstChild);
      if (inner !== strong) strong.append(inner);
      out.append(strong);
    } else {
      while (line.node.firstChild) out.append(line.node.firstChild);
    }
    // the size relative to the line's own size in the page intro (title 28px, subhead 24.5px,
    // text 14px); a tag from an earlier step is relative to the 14px text
    let size = Number((line.size || '1').replace('-', '.'));
    if (line.tagged) size = (size * 14) / ({ h1: 28, h2: 24.5 }[tag] || 14);
    const words = [];
    if (Math.abs(size - 1) >= 0.1) words.push(`text-${String(Math.round(size * 100) / 100).replace('.', '-')}`);
    // the subhead is serif already (page-hero); a serif text line keeps its serif
    if (line.serif && tag === 'p') words.push('serif');
    if (words.length) {
      out.prepend(doc.createTextNode(`[[${words.join(',')}]`));
      out.append(doc.createTextNode(']'));
    }
    return out;
  });
}

/**
 * Review build, before the page is rebuilt into sections (import preprocess): the stripe band
 * after each carousel (takeStripe) as `data-std-stripe` on the carousel, the band removed, so
 * the hero parser still finds it (ProCuity article: the gold gradient band under the slide).
 * @param {Document} document The source document
 */
export function markStripes(document) {
  document.querySelectorAll('.c-autocarousel').forEach((carousel) => {
    if (carousel.closest('.slick-cloned')) return;
    const stripe = takeStripe(carousel);
    if (stripe) carousel.setAttribute('data-std-stripe', stripe);
  });
}

/**
 * Review build, before the page is rebuilt (import preprocess): a slide whose overlay holds only
 * its button, where stryker.com draws that button, in % of the slide's height, as
 * `data-std-text-top` on the overlay (the parser works on copies, which aren't laid out): the
 * button component's own spacing counts (the DE&I article's "Join our talent network": its
 * overlay at 30%, the button at 44%).
 * @param {Document} document The source document
 */
export function markButtonTops(document) {
  document.querySelectorAll('.carouselslide .overlayparsys').forEach((overlay) => {
    const links = [...overlay.querySelectorAll('.c-curatedcta a')];
    const squash = (v) => v.replace(/[\s\u00a0]+/g, '');
    if (!links.length || squash(overlay.textContent) !== squash(links.map((a) => a.textContent).join(''))) return;
    const slide = overlay.closest('.carouselslide');
    const box = slide.getBoundingClientRect();
    const rect = links[0].getBoundingClientRect();
    if (!box.height || !rect.height) return;
    const at = ((rect.top - box.top) / box.height) * 100;
    if (at >= 0 && at <= 100) overlay.setAttribute('data-std-text-top', String(Math.round(at * 10) / 10));
  });
}

/**
 * Standardised pages build: a full-width image hero (stryker.com .fullWidthImageHero: the image,
 * its text box over it — a Large Headline and buttons, mild procedure "Pain doesn't hold the
 * power. You do." and "CONTACT A REP") is a one-slide carousel's slide, so it imports as the
 * slides do (Hero Corp image-slide: its colours, fonts, buttons and text position). Before the
 * page is rebuilt (the layout is read): the slide's desktop image (picture source from 840px),
 * phone image (img) and an overlay at where stryker.com draws the text (top, left and right of
 * its lines and buttons, in % of the image), holding the text box's components.
 * @param {Document} document The source document
 */
export function fullWidthHeroSlides(document) {
  document.querySelectorAll('.fullWidthImageHero').forEach((hero) => {
    const img = hero.querySelector('.imgBoxId img');
    const box = hero.querySelector('.textBoxId');
    if (!img || !box) return;
    const frame = img.getBoundingClientRect();
    const parts = [...box.querySelectorAll('h1, h2, h3, h4, h5, h6, p, a.btn')]
      .filter((el) => el.textContent.trim() && !el.parentElement.closest('h1, h2, h3, h4, h5, h6, p, a.btn'))
      .map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.height);
    if (!frame.width || !parts.length) return;
    const pct = (v, total) => Math.max(0, Math.round((v / total) * 1000) / 10);
    const top = pct(Math.min(...parts.map((r) => r.top)) - frame.top, frame.height);
    const left = pct(Math.min(...parts.map((r) => r.left)) - frame.left, frame.width);
    const right = pct(frame.right - Math.max(...parts.map((r) => r.right)), frame.width);
    const carousel = document.createElement('div');
    carousel.className = 'c-autocarousel';
    const slide = document.createElement('div');
    slide.className = 'carouselslide';
    const desktop = hero.querySelector('.imgBoxId source[srcset]');
    const addImage = (cls, src) => {
      const holder = document.createElement('div');
      holder.className = cls;
      const copy = document.createElement('img');
      copy.setAttribute('src', src);
      copy.setAttribute('alt', img.getAttribute('alt') || '');
      holder.append(copy);
      slide.append(holder);
    };
    addImage('experienceFragment-ef', desktop ? desktop.getAttribute('srcset').split(/\s+/)[0] : img.getAttribute('src'));
    if (desktop) addImage('experienceFragment-ef-mobile', img.getAttribute('src'));
    const overlay = document.createElement('div');
    overlay.className = 'overlayparsys';
    overlay.setAttribute('style', `top:${top}%; margin-left:${left}%; width:calc(100% - ${left}% - ${right}%)`);
    // (the text's place is measured: the headline's own paddings are in it already)
    box.querySelectorAll('.largeheadline[style]').forEach((el) => {
      el.setAttribute('style', (el.getAttribute('style') || '').replace(/padding-(top|left):\s*[\d.]+%;?/gi, ''));
    });
    overlay.append(...[...box.querySelectorAll('.largeheadline, .curatedcta, .buttonset, .text')]
      .filter((el) => !el.parentElement.closest('.largeheadline, .curatedcta, .buttonset, .text')));
    slide.append(overlay);
    carousel.append(slide);
    hero.replaceWith(carousel);
  });
}

/**
 * Standardised pages build: a long-text hero (stryker.com .c-longtexthero, the iSuite pages: a
 * title, a lead line, paragraphs and an image beside them) is a two-column row of a rich text
 * (its title as the page's Heading 1, the lead line, the paragraphs) and a standalone image, so
 * it imports as the page's other column rows do.
 * @param {Document} document The source document
 */
export function longTextHeroes(document) {
  document.querySelectorAll('.c-longtexthero').forEach((hero) => {
    const el = (tag, cls) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      return e;
    };
    const textBox = el('div', 'left-to-right');
    const title = hero.querySelector('h1');
    if (title && title.textContent.trim()) {
      const h1 = el('h1');
      h1.textContent = title.textContent.trim();
      textBox.append(h1);
    }
    // (its lead line as a heading of its own: iSuite EHR's "A solution that allows
    // bi-directional communication with your EHR")
    hero.querySelectorAll('h2').forEach((lead) => {
      if (lead.closest('.description, .longtext') || !lead.textContent.trim()) return;
      const h2 = el('h2');
      h2.textContent = lead.textContent.trim();
      textBox.append(h2);
    });
    hero.querySelectorAll('.description').forEach((d) => {
      const paras = d.querySelectorAll('p');
      (paras.length ? [...paras] : [d]).forEach((p) => {
        if (!p.textContent.trim()) return;
        const h3 = el('h3');
        h3.innerHTML = p.innerHTML;
        textBox.append(h3);
      });
    });
    hero.querySelectorAll('.longtext > *').forEach((p) => textBox.append(p.cloneNode(true)));
    const rte = el('div', 'c-rich-text-editor container');
    rte.append(textBox);
    const text = el('div', 'text parbase');
    text.append(rte);
    const col = (child) => {
      const c = el('div', 'col-xs-12 col-sm-6');
      const r = el('div', 'row');
      r.append(child);
      c.append(r);
      return c;
    };
    const row = el('div', 'row');
    row.append(col(text));
    const img = hero.querySelector('img');
    if (img) {
      const content = el('div', 'c-standalone-image-content');
      content.append(img.cloneNode(true));
      const component = el('div', 'c-standalone-image page-section container');
      component.append(content);
      const holder = el('div', 'standaloneimage');
      holder.append(component);
      row.append(col(holder));
    }
    const colctrl = el('div', 'colctrl container page-section');
    colctrl.append(row);
    const cols = el('div', 'cols2');
    cols.append(colctrl);
    (hero.closest('.longtexthero') || hero).replaceWith(cols);
  });
}
