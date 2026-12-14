/*
 * Which source pages the stryker.com (corp) import scripts accept: www.stryker.com pages only,
 * never the patients site's. Used by import-corp-pages.js, import-corp-fragments.js and
 * import-procare-tile.js, before they change anything, so a patients URL given to them by
 * mistake fails with a clear message instead of being imported as a corp page.
 *
 * The patients site's pages are on patients.stryker.com, apart from the Interventional Spine
 * footnotes, which are on www.stryker.com but are imported into the patients site by their own
 * scripts (import-ivs-footnotes.js, import-ivs-footnotes-fragments.js).
 */
const CORP_HOSTS = ['www.stryker.com', 'stryker.com'];
const PATIENTS_PAGES = [/^\/us\/en\/interventional-spine\/footnotes(?:\.html$|\/)/];

/**
 * Throws unless the source URL is a www.stryker.com page the corp imports own.
 * @param {string} sourceUrl The page's original URL (params.originalURL)
 */
export default function assertCorpSource(sourceUrl) {
  let url;
  try {
    url = new URL(sourceUrl);
  } catch (e) {
    throw new Error(`Not a www.stryker.com page: ${sourceUrl}`);
  }
  if (!CORP_HOSTS.includes(url.hostname)) {
    throw new Error(`Not a www.stryker.com page (${url.hostname}): this import is for www.stryker.com pages only. Patients site pages use their own import scripts. ${sourceUrl}`);
  }
  if (PATIENTS_PAGES.some((re) => re.test(url.pathname))) {
    throw new Error(`A patients site page (the Interventional Spine footnotes use import-ivs-footnotes.js): ${sourceUrl}`);
  }
}
