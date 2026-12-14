/*
 * news-detail-std — www.stryker.com news articles with the standardisation (`template:
 * news-detail-std`, docs/standardisation); called with the document by scripts/corp.js
 * loadTemplate. Not the news-detail template the existing news pages use: those never load
 * this one, so they stay as they are.
 *
 * The articles are built from the standard blocks, section styles and Text style, as the product
 * pages are, so they share the product template: its styles (product-detail.css, scoped
 * body.product-detail, a class scripts/corp.js adds for this template) and its behaviour (the
 * date line from `first-published`). This template's own stylesheet holds the one thing news
 * articles add: the article's reading width.
 */
import { loadCSS } from '../../scripts/aem.js';
import decorateProductDetail from '../product-detail/product-detail.js';

export default async function decorate(doc) {
  await loadCSS(`${window.hlx.codeBasePath}/templates/product-detail/product-detail.css`);
  decorateProductDetail(doc);
}
