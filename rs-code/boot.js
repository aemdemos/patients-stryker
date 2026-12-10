/*
 * The 1:1 reference pages (std-layer, 10 Dec 2026). Every page under /rs/ is the 1:1 import of
 * a www.stryker.com page, the reference its standardised copy is made from. It is drawn by the
 * renderer it was built and checked with (branch readable-settings-v3, frozen here in /rs-code/),
 * not by the site's own code, so the site's code can change without changing the reference.
 *
 * scripts/scripts.js starts this module instead of its own page load on /rs/ pages. The copy's
 * aem.js finds no script of its own on the page, so its code base path is set here, before its
 * scripts.js runs: blocks, templates, styles, icons and widgets then come from /rs-code/. The
 * site's stylesheet (head.html) is swapped for the copy's.
 */
import './scripts/aem.js';

window.hlx.codeBasePath = '/rs-code';
const siteStyles = document.querySelector('link[rel="stylesheet"][href="/styles/styles.css"]');
if (siteStyles) siteStyles.href = '/rs-code/styles/styles.css';
import('./scripts/scripts.js');
