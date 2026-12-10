/*
 * Final pass over every `base` page: one H1, no nested bold/italic/underline (DA turns them
 * into literal underscores) and no text that cannot wrap (underscore rules, long runs of
 * non-breaking spaces), which scrolls the page sideways on phones.
 */
const NBSP = '\u00a0';
const MAX_NBSP_RUN = 30;
const HEADING = 'h1, h2, h3, h4, h5, h6';

const key = (s) => (s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const inTable = (el) => !!el.closest('table');

function retag(el, tag, document) {
  const next = document.createElement(tag);
  [...el.attributes].forEach((a) => next.setAttribute(a.name, a.value));
  next.append(...el.childNodes);
  el.replaceWith(next);
  return next;
}

// <strong>A <em><strong>B</strong></em></strong> → <strong>A <em>B</em></strong>
function unwrapNested(main) {
  ['strong', 'em', 'u'].forEach((tag) => {
    let inner = main.querySelector(`${tag} ${tag}`);
    while (inner) {
      inner.replaceWith(...inner.childNodes);
      inner = main.querySelector(`${tag} ${tag}`);
    }
  });
}

function breakableText(main, document) {
  const walker = document.createTreeWalker(main, 4);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((node) => {
    if (!node.nodeValue.includes(NBSP)) return;
    node.nodeValue = node.nodeValue.replace(/[^ \t\r\n]+/g, (run) => (
      run.length > MAX_NBSP_RUN ? run.replaceAll(NBSP, ' ') : run));
  });
}

// A line of underscores is the source's decorative rule: it becomes the underline of the
// heading above it (a heading with Underline gets a bottom border).
function underscoreRules(main, document) {
  main.querySelectorAll(`${HEADING}, p`).forEach((el) => {
    if (inTable(el) || !/^_{5,}$/.test(el.textContent.replace(/\s/g, ''))) return;
    const title = el.previousElementSibling;
    if (title?.matches(HEADING) && !title.querySelector('u')) {
      const u = document.createElement('u');
      u.append(...title.childNodes);
      title.append(u);
    }
    el.remove();
  });
}

function heroHeadline(main) {
  const hero = [...main.querySelectorAll('table')]
    .find((t) => /^Hero Corp/i.test((t.querySelector('th') || t.querySelector('td'))?.textContent.trim()));
  return hero && [...hero.querySelectorAll('p, li')].find((p) => p.textContent.trim());
}

// a hero headline authored as a one-item list becomes the heading itself
function asHeading(el, document) {
  const list = el.parentElement;
  if (el.tagName === 'LI' && list.children.length === 1 && /^[OU]L$/.test(list.tagName)) {
    const h1 = document.createElement('h1');
    h1.append(...el.childNodes);
    list.replaceWith(h1);
    return h1;
  }
  return retag(el, 'h1', document);
}

// the first H2, when no text or other heading comes before it
function topHeading(main) {
  const h2 = main.querySelector('h2');
  const before = h2 && [...main.querySelectorAll('p, li, h1, h3, h4, h5, h6')]
    .some((n) => h2.compareDocumentPosition(n) === Node.DOCUMENT_POSITION_PRECEDING);
  return before ? null : h2;
}

// A title kept as the page's first paragraph: the paragraph is the page title, or opens with
// the title in bold on its own line, followed by the intro (which stays a paragraph).
function openingTitle(main, document, title) {
  const first = [...main.querySelectorAll('p, li, h2, h3, h4, h5, h6')].find((el) => el.textContent.trim());
  if (first?.tagName !== 'P') return null;
  if (key(first.textContent) === key(title)) return first;
  const bold = first.firstElementChild;
  if (bold?.tagName !== 'STRONG' || bold.nextElementSibling?.tagName !== 'BR') return null;
  const h1 = document.createElement('h1');
  h1.append(...bold.childNodes);
  bold.nextElementSibling.remove();
  bold.remove();
  first.before(h1);
  return h1;
}

/**
 * Leaves exactly one H1: the one the source has, else (when `promote`) its hero or first headline.
 * @returns {{ chosen: string, count: number }} text of the H1 and the source's H1 count
 */
function oneHeading(main, document, sourceH1, promote) {
  let h1s = [...main.querySelectorAll('h1')];
  if (!h1s.length && (sourceH1.length || promote)) {
    const wanted = sourceH1.map(key).filter(Boolean);
    const matches = (el) => wanted.includes(key(el.textContent));
    const title = document.title.replace(/\s*\|\s*Stryker\s*$/i, '');
    const candidate = [...main.querySelectorAll('p, h2, h3, h4, h5, h6')].find(matches)
      || heroHeadline(main)
      || (sourceH1.length ? main.querySelector('h2') : topHeading(main))
      || (promote && openingTitle(main, document, title));
    if (candidate) h1s = [candidate.tagName === 'H1' ? candidate : asHeading(candidate, document)];
  }
  h1s.slice(1).forEach((h) => retag(h, 'h2', document));
  return { chosen: h1s[0]?.textContent.replace(/\s+/g, ' ').trim() || '', count: sourceH1.length };
}

/**
 * @param {Element} main the built page
 * @param {Document} document the page's document
 * @param {string[]} sourceH1 texts of the source's H1s, read before the page is built
 * @param {boolean} promote give a page whose source has no H1 one from its hero or first heading
 */
export default function normalizeBase(main, document, sourceH1, promote) {
  unwrapNested(main);
  underscoreRules(main, document);
  breakableText(main, document);
  return oneHeading(main, document, sourceH1, promote);
}
