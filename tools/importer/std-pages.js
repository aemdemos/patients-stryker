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
 * stryker.com template names the patients site already uses for its own templates (templates/…):
 * a standardised stryker.com page with one of these names gets `-corp` added, so it never takes
 * the patients pages' styling.
 */
const PATIENTS_TEMPLATES = new Set(['condition-detail', 'legal', 'long-page-detail', 'procedure-detail']);

/**
 * The EDS template for a page of the standardised pages build: stryker.com's own template name,
 * as it is, with `-corp` added where the patients site already uses the name, and news articles
 * on the standardised news template (news-detail-std; news-detail is the 741 existing news pages').
 * @param {string} sourceTemplate The page's stryker.com template (cq:template, std-pages-xf.js, or
 *   its body's data-template)
 * @param {string} page The page path (for the message)
 * @returns {string} The EDS template
 * @throws {Error} When the page has no stryker.com template at all
 */
export function stdTemplate(sourceTemplate, page) {
  if (!sourceTemplate) {
    throw new Error(`Standardised pages build: ${page} has no stryker.com template (not in the AEM export, no data-template); the page is not imported.`);
  }
  if (sourceTemplate === 'news-detail') return 'news-detail-std';
  return PATIENTS_TEMPLATES.has(sourceTemplate) ? `${sourceTemplate}-corp` : sourceTemplate;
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
