#!/usr/bin/env node
/*
 * Generates templates/product-detail/categories.js: the tag → Related category map the
 * product-detail template builds a product page's "Related categories" links from (stryker.com
 * .c-tagcrumb, beside the short description).
 *
 * On stryker.com a product page's categories are portfolio pages (/us/en/portfolios/…), one per
 * category tag of the page (stryker:portfolio/…, capability/…, specialty/…). The map is read from
 * - the customer's AEM export (xf-mapping, kept locally, never committed): each portfolio page's
 *   own category tags and its title (the category's name), and
 * - stryker.com product pages saved locally (their .c-tagcrumb links): which portfolio page a
 *   tag shows when two have it (camera systems is under surgical visualization and under
 *   integration), and the portfolio pages the export doesn't hold.
 * A tag maps to the portfolio page shown most often with it among the pages whose own tags hold
 * it. Each category: its name, its link (no .html) and its depth (portfolio 0, capability 1, …),
 * the order the template lists them in (then the page's tag order), as on stryker.com.
 * usage: node tools/importer/std-categories-generate.mjs <export>/xf-mapping <stryker pages dir> [out.js]
 */
import fs from 'fs';
import path from 'path';

const [exportDir, pagesDir, out = new URL('../../templates/product-detail/categories.js', import.meta.url).pathname] = process.argv.slice(2);
if (!exportDir || !pagesDir) {
  console.error('usage: std-categories-generate.mjs <export>/xf-mapping <stryker pages dir> [out.js]');
  process.exit(1);
}
const CATEGORY = /^stryker:(portfolio|capability|specialty)\//;
const NAMESPACES = ['stryker:portfolio/', 'stryker:capability/', 'stryker:specialty/'];

// the portfolio pages: their own category tags (those of their level: a portfolio page's
// portfolio tag, a capability page's capability tag…, else the most specific ones it has)
const landing = {};
(function walk(dir) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const file = path.join(dir, e.name);
    if (e.isDirectory()) { walk(file); return; }
    if (!e.name.endsWith('.json')) return;
    const json = JSON.parse(fs.readFileSync(file, 'utf8'));
    const url = `${file.slice(exportDir.length, -5)}.html`;
    const depth = url.split('/').length - 5;
    const tags = json['cq:tags'] || [];
    const order = [NAMESPACES[Math.min(depth, 2)], ...[...NAMESPACES].reverse()];
    let own = [];
    order.some((ns) => { own = tags.filter((t) => t.startsWith(ns)); return own.length; });
    landing[url] = { own, name: (json['jcr:title'] || json.navTitle || '').trim() };
  });
}(path.join(exportDir, 'us/en/portfolios')));

// the categories stryker.com shows on each saved product page, with the page's tags
const shown = [];
fs.readdirSync(pagesDir).forEach((f) => {
  const html = fs.readFileSync(path.join(pagesDir, f), 'utf8');
  const at = html.indexOf('c-tagcrumb container');
  if (at < 0) return;
  const seg = html.slice(at, at + 8000).split('<!-- END: Two Columns -->')[0];
  const crumbs = [...seg.matchAll(/<li class="c-tagcrumb-item"><a href="([^"]+)">([^<]*)<\/a>/g)]
    .map((m) => ({ url: m[1], name: m[2].replace(/\s+/g, ' ').trim() }));
  const page = f.replace(/_/g, '/');
  const exp = path.join(exportDir, page.replace(/\.html$/, '.json'));
  const tags = fs.existsSync(exp) ? (JSON.parse(fs.readFileSync(exp, 'utf8'))['cq:tags'] || []) : [];
  shown.push({ crumbs, tags });
});

const count = new Map();
const names = {};
shown.forEach(({ crumbs, tags }) => {
  crumbs.forEach(({ url, name }) => {
    names[url] = names[url] || name;
    tags.filter((t) => CATEGORY.test(t)).forEach((t) => {
      // the portfolio pages the export holds: only their own tags; the others (not exported):
      // a tag every page showing them has (worked out below)
      if (landing[url] && !landing[url].own.includes(t)) return;
      const key = `${t} ${url}`;
      count.set(key, (count.get(key) || 0) + 1);
    });
  });
});
// a portfolio page the export doesn't hold: the category tag on every page that shows it and
// on no page that doesn't
Object.keys(names).filter((url) => !landing[url]).forEach((url) => {
  const withIt = shown.filter((s) => s.crumbs.some((c) => c.url === url));
  const without = shown.filter((s) => !s.crumbs.some((c) => c.url === url));
  const tag = withIt[0].tags.filter((t) => CATEGORY.test(t))
    .find((t) => withIt.every((s) => s.tags.includes(t)) && !without.some((s) => s.tags.includes(t)));
  [...count.keys()].filter((k) => k.endsWith(` ${url}`) && !k.startsWith(`${tag} `)).forEach((k) => count.delete(k));
});

const map = {};
[...count.entries()].sort((a, b) => b[1] - a[1]).forEach(([key]) => {
  const [tag, url] = key.split(' ');
  if (map[tag]) return;
  map[tag] = {
    // (the name stryker.com shows: the page's title, its navigation title for a few)
    name: names[url] || landing[url].name,
    link: url.replace(/\.html$/, ''),
    depth: url.split('/').length - 5,
  };
});

const q = (v) => `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const lines = [
  '/*',
  ' * Related categories of product pages: category tag → its portfolio page (name, link, depth).',
  ' * Read by product-detail.js. Generated by tools/importer/std-categories-generate.mjs from the',
  ' * AEM export and stryker.com; do not edit by hand.',
  ' */',
  'export default {',
  ...Object.keys(map).sort().map((t) => `  ${q(t)}: { name: ${q(map[t].name)}, link: ${q(map[t].link)}, depth: ${map[t].depth} },`),
  '};',
  '',
];
fs.writeFileSync(out, lines.join('\n'));
console.log(`${Object.keys(map).length} category tags → ${out}`);

// check against stryker.com: the categories (and their order) of each saved page
let same = 0;
let order = 0;
shown.forEach(({ crumbs, tags }) => {
  const items = tags.map((t, i) => [map[t], i]).filter(([c]) => c)
    .sort((a, b) => a[0].depth - b[0].depth || a[1] - b[1]).map(([c]) => c.link);
  const got = [...new Set(items)];
  const want = crumbs.map((c) => c.url.replace(/\.html$/, ''));
  if (got.length === want.length && got.every((u) => want.includes(u))) {
    same += 1;
    if (got.every((u, i) => u === want[i])) order += 1;
  }
});
console.log(`stryker.com: ${same} of ${shown.length} pages the same categories (${order} in the same order)`);
