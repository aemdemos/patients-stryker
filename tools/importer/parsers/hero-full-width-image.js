/* global WebImporter */
import { STD_DRAFT_IMPORT } from '../transformers/corp-text-markers.js';
import { colourOptions, BOXES } from '../hero-corp-std-import.js';
import { headlineNodes, buttonNodes, richTextNodes } from '../transformers/long-page-detail-corp-article.js';

/**
 * Parser: www.stryker.com `.fullWidthImageHero` (a page hero: image with a text box on
 * one half) → `Hero Corp (image-slide …)`, one column, the same rows as the carousel
 * slide parser (hero-image-slide.js) and the corp Block Library samples:
 *   | Hero Corp (image-slide, top-4, left-1, right-50, size-5-5) |
 *   | <desktop image> |   background image (picture > source, from 840px)
 *   | <mobile image>  |   (picture > img)
 *   | <headline>      |   title: the source H1 (bold = span.futura-bold), then its subline
 * Variant options: the text box half (col-sm-6 pull-left → right-50, pull-right →
 * left-50), the box inset measured on the source (20px of the 1380 x 476px image: top-4,
 * left-1 / right-1) and size-<n> from the headline's fontsize-<n>-vw class.
 * Image alt text is copied as-is.
 */

function text(el) {
  return (el && el.textContent ? el.textContent : '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

function image(src, alt, document) {
  const img = document.createElement('img');
  img.setAttribute('src', src);
  img.setAttribute('alt', alt || '');
  return img;
}

/** A source headline line → its inline content: bold as <strong>, line breaks kept. */
function inline(source, document) {
  const out = [];
  source.childNodes.forEach((node) => {
    if (node.nodeType === 3) {
      if (node.textContent.trim()) out.push(document.createTextNode(node.textContent.replace(/\u00a0/g, ' ')));
    } else if (node.nodeName === 'BR') {
      out.push(document.createElement('br'));
    } else if (node.nodeType === 1 && node.classList.contains('futura-bold')) {
      const strong = document.createElement('strong');
      strong.textContent = text(node);
      out.push(strong);
    } else if (node.nodeType === 1) {
      out.push(...inline(node, document));
    }
  });
  return out;
}

export default function parse(element, { document }) {
  const picture = element.querySelector('.imgBoxId picture');
  const mobile = picture && picture.querySelector('img');
  const desktop = picture && picture.querySelector('source[srcset]');
  const box = element.querySelector('.textBoxId');
  const rows = [];
  if (desktop) {
    const src = desktop.getAttribute('srcset').split(/\s+/)[0];
    rows.push([image(src, mobile && mobile.getAttribute('alt'), document)]);
  }
  if (mobile) rows.push([image(mobile.getAttribute('src'), mobile.getAttribute('alt'), document)]);

  const content = [];
  const headline = box && box.querySelector('.c-largeheadline');
  // standardised pages build, a Full Width Image hero (sections.js data-std-fw-hero): all of its
  // text box as the article builder converts it (every Large Headline with its sizes, boxes and
  // lines: Target Tetra's purple "Now available…" box, Omega's second title; every button set
  // or curated CTA: Q Guidance's two grey buttons), in their order
  const fwHero = element.hasAttribute('data-std-fw-hero');
  if (fwHero && box) {
    const texts = [...box.querySelectorAll('.c-largeheadline, .c-rich-text-editor')]
      .filter((c) => text(c));
    const PARTS = '.c-largeheadline, .c-rich-text-editor, .buttonset, .c-curatedcta';
    box.querySelectorAll(PARTS).forEach((part) => {
      if (part.parentElement.closest(PARTS)) return;
      if (part.matches('.c-largeheadline')) content.push(...headlineNodes(part, document));
      else if (part.matches('.c-rich-text-editor')) {
        const nodes = richTextNodes(part, document).nodes
          .filter((n) => n.nodeType !== 1 || text(n));
        // (a title bar: one of several texts in a coloured box, the box as a Text style box
        // on its paragraphs: BACS's purple "BACS Accelerate")
        const bg = texts.length > 1 && part.querySelector('.has-background');
        const tag = bg && BOXES[[...bg.classList].find((c) => BOXES[c])];
        if (tag && tag !== 'box-white') {
          nodes.filter((n) => n.nodeType === 1 && n.matches('p')).forEach((n) => {
            n.prepend(document.createTextNode(`[[${tag}]`));
            n.append(document.createTextNode(']'));
          });
        }
        content.push(...nodes);
      } else content.push(...buttonNodes(part, document));
    });
  } else if (headline) {
    const line1 = headline.querySelector('.line1');
    const heading = line1 && line1.querySelector('h1, h2, h3');
    if (line1 && text(line1)) {
      const h = document.createElement(heading ? heading.tagName.toLowerCase() : 'p');
      h.append(...inline(heading || line1, document));
      content.push(h);
    }
    const line2 = headline.querySelector('.line2');
    if (line2 && text(line2)) {
      const p = document.createElement('p');
      p.append(...inline(line2, document));
      content.push(p);
    }
  }
  // (the page title stays its H1: the converters write a headline line as a paragraph and a rich
  // text's h1 as an h2; the node holding stryker.com's h1 text becomes the h1 again)
  const sourceTitle = fwHero && element.getAttribute('data-std-fw-hero');
  if (sourceTitle && !content.some((n) => n.nodeType === 1 && n.matches('h1'))) {
    const MARK = /\[\[[^\]]*\]|\]|:(start-[a-z0-9-]+|end):/g;
    const bare = (t) => t.replace(MARK, '').replace(/\s+/g, ' ').trim();
    const title = bare(sourceTitle);
    const at = content.findIndex((n) => n.nodeType === 1 && bare(text(n)).startsWith(title));
    if (at >= 0) {
      const h1 = document.createElement('h1');
      h1.append(...content[at].childNodes);
      content[at] = h1;
    }
  }
  if (content.length) rows.push([content]);

  if (!rows.length) {
    element.remove();
    return;
  }
  const options = ['image-slide'];
  if (box) {
    const right = /\bpull-right\b/.test(box.className);
    options.push('top-4', right ? 'left-50' : 'left-1', right ? 'right-1' : 'right-50');
  }
  const sized = headline && headline.querySelector('[class*="fontsize-"][class*="-vw"]');
  const m = sized && sized.className.match(/fontsize-(\d+(?:-\d+)?)-vw/);
  if (m) options.push(`size-${m[1]}`);
  // in review (staging build only, docs/standardisation/hero-corp.md): a framed banner in the
  // named options, its headline size as a Text style marker (bracket tag)
  if (STD_DRAFT_IMPORT) {
    const right = box && /\bpull-right\b/.test(box.className);
    options.splice(1, options.length - 1, 'framed', right ? 'text-right' : 'text-left', 'text-top');
    if (headline) options.push(...colourOptions(headline));
    // (on phones stryker.com sets that hero's text above its image)
    if (fwHero) options.push('mobile-above');
    // (its headline in a coloured box: that Headline box, SKILL Centers of Excellence's gold)
    // (its whole text, only: a title bar's box is on its text, above)
    const oneText = box && [...box.querySelectorAll('.c-largeheadline, .c-rich-text-editor')]
      .filter((c) => text(c)).length === 1;
    const boxed = fwHero && oneText && box.querySelector('.has-background');
    const boxClass = boxed && [...boxed.classList].find((c) => BOXES[c]);
    if (boxClass) options.push(BOXES[boxClass]);
    // (its image without the soft shadow when stryker.com draws none: no .bg-shadow)
    if (fwHero && !element.querySelector('.imgBoxId.bg-shadow')) options.push('no-shadow');
    const first = content[0];
    if (m && first) {
      first.prepend(document.createTextNode(`[[size-${m[1]}-vw]`));
      first.append(document.createTextNode(']'));
    }
  }
  const name = `Hero Corp (${options.join(', ')})`;
  element.replaceWith(WebImporter.Blocks.createBlock(document, { name, cells: rows }));
}
