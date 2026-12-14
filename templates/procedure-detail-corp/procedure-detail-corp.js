/*
 * procedure-detail-corp — www.stryker.com procedure pages (stryker.com's procedure-detail
 * template, e.g. /us/en/sports-medicine/procedures/complex-instability), `template:
 * procedure-detail-corp`; called with the document by scripts/corp.js loadTemplate. Not the
 * patients site's procedure-detail template.
 *
 * stryker.com builds its procedure pages from the same parts as its product pages (banner
 * carousel, jump bar, feature sections, cards, resource tabs, contact form), so they share the
 * product template: its styles (product-detail.css, scoped body.product-detail, a class
 * scripts/corp.js adds for this template) and its behaviour (the ProCare tile, when the page
 * sets `procare`). This template's own stylesheet holds what procedure pages need beyond that.
 */
import { loadCSS } from '../../scripts/aem.js';
import decorateProductDetail from '../product-detail/product-detail.js';

export default async function decorate(doc) {
  await loadCSS(`${window.hlx.codeBasePath}/templates/product-detail/product-detail.css`);
  decorateProductDetail(doc);
}
