/*
 * The standardised pages build (esbuild --define:STD_DRAFT=true --define:STD_PAGES=true): every
 * page it imports is standardised at its real address (`standardised: true` in its metadata,
 * scripts/corp.js), with its fragments as the customer's AEM export lists them
 * (std-pages-xf.js). Fragment documents keep their real place, /us/en/fragments/…, except the
 * fragments as news articles (template news-detail) use them, which go to /us/en/fragments/std/…
 * so the existing news pages that share them keep their own (the news pages imported before
 * standardisation read /us/en/fragments/…). A fragment both kinds of page use has both documents.
 * Loaded by import-corp-pages.js and import-corp-fragments.js only.
 */
import STD_PAGES_XF from './std-pages-xf.js';
import { xfToFragmentPath } from './xf-fragment-path.js';

/**
 * A page's entry in the export: its template, XFs and slide XFs.
 * @param {string} page The source page path (/us/en/….html)
 * @returns {{template: string, xfs: Array, slides: Array}|null}
 */
export function stdPageEntry(page) {
  if (STD_PAGES_XF[page]) return STD_PAGES_XF[page];
  // the export keeps stryker.com's own case (Pangea.html); a lower-case request finds it too
  const key = Object.keys(STD_PAGES_XF).find((p) => p.toLowerCase() === (page || '').toLowerCase());
  return key ? STD_PAGES_XF[key] : null;
}

/**
 * The EDS template of each stryker.com template (the page's `cq:template`, std-pages-xf.js, or its
 * body's data-template): every page keeps its own kind of page, standardised. A stryker.com
 * template missing here has no EDS template yet: the import stops on such a page and says so,
 * so the team agrees on its template first (never a product page by default).
 */
export const STD_TEMPLATES = {
  'product-detail': 'product-detail',
  'procedure-detail': 'procedure-detail-corp',
  'news-detail': 'news-detail-std',
  'long-page-detail': 'long-page-detail-corp',
  'event-detail': 'event-detail',
  contactdivision: 'contact-division',
};

/**
 * The EDS template for a page of the standardised pages build.
 * @param {string} sourceTemplate The page's stryker.com template
 * @param {string} page The page path (for the message)
 * @returns {string} The EDS template
 * @throws {Error} When the stryker.com template has no EDS template yet
 */
export function stdTemplate(sourceTemplate, page) {
  const template = STD_TEMPLATES[sourceTemplate];
  if (template) return template;
  throw new Error(`Standardised pages build: ${page} uses the stryker.com template "${sourceTemplate || 'unknown'}", which has no EDS template yet (std-pages.js STD_TEMPLATES). Agree on its template first; the page is not imported.`);
}

// the XFs news articles place (their body XFs and slide XFs), and the XFs other pages place
const placed = (news) => new Set(Object.values(STD_PAGES_XF)
  .filter((entry) => (entry.template === 'news-detail') === news)
  .flatMap((entry) => [...entry.xfs, ...entry.slides.flat()])
  .filter(Boolean));
const NEWS_XFS = placed(true);
const OTHER_XFS = placed(false);

const stdFolder = (path) => path.replace(/^\/us\/en\/fragments\//, '/us/en/fragments/std/');

// whether the page being imported is a news article (set by the page import's preprocess)
let newsPage = false;
/**
 * Tells the fragment path rule which kind of page is being imported.
 * @param {string} template The page's stryker.com template (std-pages-xf.js)
 */
export function setStdPage(template) {
  newsPage = template === 'news-detail';
}

/**
 * Where a page links an XF's fragment document: the std folder from a news article, its real
 * place from every other page.
 * @param {string} xf The XF path (/content/experience-fragments/…)
 * @returns {string|null} The fragment document path, or null if the XF is no fragment
 */
export function stdFragmentPath(xf) {
  const path = xfToFragmentPath(xf);
  return path && newsPage ? stdFolder(path) : path;
}

/**
 * Where the fragment import writes an XF's fragment document: its real place when pages other
 * than news articles place it, the std folder when news articles do (both when both do; its real
 * place when the export lists no page for it).
 * @param {string} xf The XF path
 * @returns {string[]} The fragment document paths
 */
export function stdFragmentPaths(xf) {
  const path = xfToFragmentPath(xf);
  if (!path) return [];
  const paths = [];
  if (OTHER_XFS.has(xf) || !NEWS_XFS.has(xf)) paths.push(path);
  if (NEWS_XFS.has(xf)) paths.push(stdFolder(path));
  return paths;
}
