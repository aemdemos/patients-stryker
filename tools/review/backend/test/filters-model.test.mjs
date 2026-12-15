#!/usr/bin/env node
/*
 * The shared filters' model (batches.js, 15 Dec 2026): templates, areas, groups, owners and tags
 * take several choices, a page passing with any one of them ('none': no group, no owner on my
 * side, no tag); a filter given as one value (saved views and links from before: template, area,
 * group, owner, tag) is read as a list of that one. No backend, no browser.
 * usage: node tools/review/backend/test/filters-model.test.mjs
 */
const store = new Map();
globalThis.window = {
  location: { hostname: 'main--stryker-com--strykerenterprise.aem.live', search: '', pathname: '/' },
  localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
  addEventListener: () => {},
};
const {
  getFilters, setFilters, clearFilters, filtersSet, passes, matches,
} = await import('../../batches.js');

let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${detail}`}`);
  if (!ok) failed += 1;
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// (one value, the way before: a saved view, the Summary's links, the tag box's button)
clearFilters();
setFilters({
  template: 'news-detail', area: 'about', group: 'none', owner: 'none', tag: 'red',
});
let f = getFilters();
check('one value each (as before): read as lists of one', same(f.templates, ['news-detail']) && same(f.areas, ['about']) && same(f.groups, ['none']) && same(f.owners, ['none']) && same(f.tags, ['red']), JSON.stringify(f));
check('… no one-value keys kept', !('template' in JSON.parse([...store.values()][0])), [...store.values()][0]);
check('… five filters set', filtersSet(f) === 5, filtersSet(f));
// (an older stored filter, in the browser from before)
store.set([...store.keys()][0], JSON.stringify({ tag: 'blue', group: 7, owner: '' }));
f = getFilters();
check('stored one-value filters (from before) read as lists; an older group number as its id', same(f.tags, ['blue']) && same(f.groups, ['g7']) && same(f.owners, []), JSON.stringify(f));

clearFilters();
check('Clear all: none set', filtersSet() === 0);
const pages = [
  { path: '/us/en/about/a', template: 'news-detail' },
  { path: '/us/en/about/b', template: 'product-detail' },
  { path: '/us/en/acute-care/c', template: 'news-detail' },
  { path: '/us/en/trauma/d', template: 'base' },
];
const org = {
  '/us/en/about/a': { tags: ['red'], group: 'g1', owners: { aoe: 'p1' } },
  '/us/en/about/b': { tags: ['blue', 'green'], group: 'g2' },
  '/us/en/acute-care/c': { tags: [], owners: { reviewer: 'p2' } },
  '/us/en/trauma/d': {},
};
const shown = (filters) => pages.filter((p) => matches(p, org[p.path], { ...getFilters(), ...filters })).map((p) => p.path.split('/').pop()).join('');
check('several templates: either', shown({ templates: ['news-detail', 'base'] }) === 'acd', shown({ templates: ['news-detail', 'base'] }));
check('several areas: either', shown({ areas: ['about', 'trauma'] }) === 'abd', shown({ areas: ['about', 'trauma'] }));
check('several tags: either; with "no tag"', shown({ tags: ['red', 'green'] }) === 'ab' && shown({ tags: ['blue', 'none'] }) === 'bcd', `${shown({ tags: ['red', 'green'] })} / ${shown({ tags: ['blue', 'none'] })}`);
check('several groups: either; with "in no group"', shown({ groups: ['g2', 'none'] }) === 'bcd', shown({ groups: ['g2', 'none'] }));
check('several owners: either', shown({ owners: ['p1', 'p2'] }) === 'ac', shown({ owners: ['p1', 'p2'] }));
check('different filters together: all of them', shown({ areas: ['about'], tags: ['blue', 'red'], templates: ['product-detail'] }) === 'b');
check('passes() with a one-value filter (a caller from before)', passes('/us/en/about/a', org['/us/en/about/a'], { tag: 'red', batches: [] }) && !passes('/us/en/about/b', org['/us/en/about/b'], { tag: 'red', batches: [] }));
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
