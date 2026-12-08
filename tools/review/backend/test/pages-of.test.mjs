#!/usr/bin/env node
/*
 * Pasted pages on the status page (batches.js pagesOf, 2 Dec 2026): addresses copied from a
 * spreadsheet (a cell with a line break comes quoted, "https://….html⏎"; Windows line ends;
 * typographic quotes, angle brackets, commas) name their pages; only a real non-page is reported,
 * never a lone quote. No backend, no browser.
 * usage: node tools/review/backend/test/pages-of.test.mjs
 */
globalThis.window = { location: { hostname: 'main--stryker-com--strykerenterprise.aem.live', search: '', pathname: '/' }, localStorage: { getItem: () => null, setItem: () => {} }, addEventListener: () => {} };
const { pagesOf } = await import('../../batches.js');
const paths = ['/us/en/about/news/2024/watch-chair-and-ceo-kevin-lobo-on-cnbcs-money-movers', '/us/en/acute-care/news/ibed-fall-prevention-clinical-outcome', '/us/en/smart-care/news/help-protect-healthcare-staff-from-workplace-violence', '/us/en/about/'];
// (as a spreadsheet copies cells: one with a line break quoted, the next plain, Windows line ends)
const pasted = '"https://www.stryker.com/us/en/about/news/2024/watch-chair-and-ceo-kevin-lobo-on-cnbcs-money-movers.html\n"\r\nhttps://www.stryker.com/us/en/acute-care/news/ibed-fall-prevention-clinical-outcome.html\r\n“/us/en/smart-care/news/help-protect-healthcare-staff-from-workplace-violence”,\n<https://www.stryker.com/us/en/about/index.html>\nhttps://www.stryker.com/us/en/not-a-page.html\n"\n';
const r = pagesOf(pasted, paths);
console.log(JSON.stringify(r, null, 1));
const ok = r.found.length === 4 && r.missing.length === 1 && /not-a-page/.test(r.missing[0]);
console.log(ok ? 'PASS: 4 found, the one non-page reported, no lone quotes' : 'FAIL');
process.exit(ok ? 0 : 1);
