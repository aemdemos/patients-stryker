/*
 * Review tool: how the AOE team organises the pages, and the page filters shared by the status
 * page and the tool.
 * - Review batches: numbered, one per page; the AOE team works through them one by one.
 * - Groups: the pages of exactly the same structure, numbered, one per page; each group has one
 *   representative page, the only one the customer reviews to approve the whole group.
 * Everyone filters by batch, group, representatives only and area. Organisation data in the
 * review backend (kinds batch, group, representative on the page item, the AOE team's,
 * threads.js ORG_KINDS): no review activity. The chosen filters are kept in the browser, the same
 * for the status page and the tool.
 */
import { call } from './store.js';
import { storageKey } from './config.js';
import { groupOf, compareGroups, CHECK_CATEGORIES } from './threads.js';
import { setPeople, ownerMatches } from './owners.js';
import { setTagNames, TAG_COLOURS } from './tags.js';

const FILTER_KEY = storageKey('filters');
// (an organising save takes at most this many changes: backend MAX_ORG_CHANGES)
const CHUNK = 3000;

/**
 * A group without a chosen representative has its first page (path order) as representative
 * (representativeAuto, ☆; the user's rule: the representative is only a suggestion). items:
 * [{ path, group, representative }], marked in place; only these pages count (the pages shown).
 */
export function markFirstRepresentatives(items) {
  const groups = new Map();
  items.filter((i) => i.group).forEach((i) => {
    if (!groups.has(i.group)) groups.set(i.group, []);
    groups.get(i.group).push(i);
  });
  groups.forEach((members) => {
    members.forEach((m) => Object.assign(m, { representativeAuto: false }));
    if (members.some((m) => m.representative)) return;
    const first = [...members].sort((a, b) => (a.path < b.path ? -1 : 1))[0];
    Object.assign(first, { representativeAuto: true });
  });
  return items;
}

/**
 * every page's organisation (path → { batch, group, representative, representativeAuto,
 * groupApproved }), from the overview; paths: the pages shown (the first page of a group is
 * looked for among them)
 */
export async function loadOrganisation(paths = null) {
  const { status, body } = await call('overview');
  if (status !== 200) return { org: new Map(), body, status };
  // (the people by name and the viewer's code: owners, owners.js)
  setPeople(body.people, body.me, body.role);
  // (the colours' names: tags.js, 7 Dec 2026)
  setTagNames(body.tagNames);
  const shown = paths ? new Set(paths) : null;
  const owned = (p) => p.owners?.aoe || p.owners?.reviewer;
  const kept = (p) => p.batch || p.group || owned(p) || p.tags?.length
    || Object.keys(p.checks || {}).length;
  const items = (body.pages || []).filter(kept).map((p) => ({
    path: p.page,
    batch: p.batch || null,
    group: p.group || null,
    owners: p.owners || null,
    tags: p.tags || [],
    // (the QA checklist: { <category>: { by, at } }, 14 Dec 2026)
    checks: p.checks || {},
    representative: !!p.representative,
    groupApproved: p.groupApproved || null,
  }));
  markFirstRepresentatives(items.filter((i) => !shown || shown.has(i.path)));
  return {
    org: new Map(items.map((i) => [i.path, i])),
    body,
    status,
  };
}

/** the area of a page: its first part after /us/en (About, Emergency care, …) */
export const areaOf = (path) => path.split('/')[3] || '';
export const areaLabel = (area) => {
  const words = area.replace(/-/g, ' ');
  return words ? words[0].toUpperCase() + words.slice(1) : '(home)';
};

// the orders of the page list, and each side's "what waits for me first"
// (7 Dec 2026: by the page path, as the customer reads the pages; it was the title)
// (the sorts, named as on the Status page's ⇅, 19 Dec 2026)
export const ORDERS = { waiting: 'My team\'s turn first', recent: 'Latest activity first', path: 'Page path, A–Z' };
export const STATE_ORDER = {
  reviewer: ['waiting-customer', 'waiting-aoe', 'in-review', 'resolved', 'approved', 'provisional', 'unreviewed', 'skipped', 'unpublished'],
  aoe: ['waiting-aoe', 'waiting-customer', 'in-review', 'resolved', 'approved', 'provisional', 'unreviewed', 'skipped', 'unpublished'],
};

/**
 * The chosen filters, the same on the status page and in the tool (25 Nov 2026: all of them,
 * kept in this browser; a change in one tab reaches the others): batches (numbers, and 'none' for
 * pages in no batch; empty = all), representatives only, states (several; empty = all), a search
 * (every word in the title or the path) and the order ('' = all for the others). Since 15 Dec 2026
 * the templates, areas, groups, owners and tags are several too, each empty = all: a page passes
 * with any one of the chosen (groups: ids and 'none'; owners: 'me', 'none' no owner on my side and
 * people's codes; tags: colours and 'none' no tag). A filter given as one value (template, area,
 * group, owner, tag: saved views and links from before) is read as a list of that one.
 */
const LEGACY = {
  template: 'templates', area: 'areas', group: 'groups', owner: 'owners', tag: 'tags',
};
// (values: strings; an older group was a number)
const values = (v) => (Array.isArray(v) ? v : [v])
  .filter((x) => (typeof x === 'string' && x !== '') || Number.isInteger(x));
/** the lists from a filter object, its one-value filters read as lists of one */
function lists(f) {
  const out = {};
  Object.entries(LEGACY).forEach(([one, many]) => {
    if (Array.isArray(f[many])) out[many] = values(f[many]);
    else if (one in f) out[many] = values(f[one]);
  });
  return out;
}
export function getFilters() {
  let f = {};
  try {
    f = JSON.parse(window.localStorage.getItem(FILTER_KEY)) || {};
  } catch (e) {
    f = {};
  }
  const l = lists(f);
  return {
    batches: Array.isArray(f.batches) ? f.batches : [],
    // (a group's id since 30 Nov 2026; an older number as its g<N>)
    groups: [...new Set((l.groups || []).map((g) => (g === 'none' ? 'none' : groupOf(g))).filter(Boolean))],
    reps: f.reps === true,
    owners: l.owners || [],
    tags: (l.tags || []).filter((t) => t === 'none' || TAG_COLOURS.includes(t)),
    // (the QA checklist, 14 Dec 2026: categories, and whether the pages shown are those with one
    // of them not checked yet ('missing') or those with all of them checked ('done'))
    checks: Array.isArray(f.checks) ? f.checks.filter((c) => CHECK_CATEGORIES.includes(c)) : [],
    checkMode: f.checkMode === 'done' ? 'done' : 'missing',
    areas: l.areas || [],
    templates: l.templates || [],
    states: Array.isArray(f.states) ? f.states.filter((x) => typeof x === 'string') : [],
    search: typeof f.search === 'string' ? f.search : '',
    order: (f.order === 'title' && 'path') || (ORDERS[f.order] ? f.order : 'waiting'),
  };
}
export function setFilters(filters) {
  const next = { ...getFilters(), ...filters, ...lists(filters) };
  Object.keys(LEGACY).forEach((one) => delete next[one]);
  window.localStorage.setItem(FILTER_KEY, JSON.stringify(next));
}
/** every filter off (the order stays: it is no filter) */
export function clearFilters() {
  setFilters({
    batches: [], groups: [], reps: false, areas: [], templates: [], states: [], search: '', owners: [], tags: [], checks: [],
  });
}
/** how many filters are set */
export function filtersSet(f = getFilters()) {
  return [
    f.batches.length, f.groups.length, f.reps, f.areas.length, f.templates.length,
    f.states.length, f.search.trim(), f.owners.length, f.tags.length, f.checks.length,
  ]
    .filter(Boolean).length;
}
/** a change of the filters in another tab (the status page and the tool side by side) */
export function onFiltersChange(fn) {
  window.addEventListener('storage', (e) => {
    if (e.key === FILTER_KEY) fn(getFilters());
  });
}
/** a segment as the importer names it (lowercase, other characters one '-', none at the ends) */
const clean = (seg) => seg.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
// (quotes and brackets around a pasted address left out, like a spreadsheet cell's)
const unwrap = (l) => l.trim().replace(/^["'“”‘’«»<([{]+/, '').replace(/["'“”‘’«»>)\]}.;:]+$/, '');
/**
 * an address's page path (https://…, www.…), or null for a plain word; a review tool link
 * (…/index.html?page=/us/en/…) gives its page, a Document Authoring one
 * (da.live/edit#/<org>/<site>/us/en/…) the document's
 */
function addressPath(word) {
  if (!/^(https?:\/\/|www\.)/i.test(word)) return null;
  try {
    const url = new URL(/^www\./i.test(word) ? `https://${word}` : word);
    const own = url.searchParams.get('page');
    if (own?.startsWith('/')) return own;
    if (/(^|\.)da\.live$/.test(url.hostname) && url.hash.startsWith('#/')) {
      return `/${url.hash.slice(2).split('/').slice(2).join('/')}`;
    }
    return decodeURIComponent(url.pathname);
  } catch (e) {
    return null;
  }
}
/** a path as a page path: no .html, no /index, no trailing slash, lowercase */
const pagePath = (path) => path.toLowerCase().replace(/\.html$/, '').replace(/\/index$/, '').replace(/\/+$/, '') || '/';
/**
 * does an address name the page: its stryker.com address (the scope table's source, renamed
 * pages too) or the migrated page's (any host: aem.page, aem.live, …), the query and # left out
 */
function addressMatches(path, page) {
  if (page.source) {
    const source = addressPath(page.source);
    if (source && pagePath(source) === pagePath(path)) return true;
  }
  const segments = pagePath(path).split('/').filter(Boolean).map(clean);
  return `/${segments.join('/')}` === pagePath(page.path || '');
}
/**
 * every word of a search in the title or the path; whole addresses pasted in (19 Dec 2026: a
 * stryker.com one or the migrated page's, copied from the browser) name their pages: several
 * addresses show each of them
 */
export function searchMatches(search, page) {
  // (addresses run together, a pasted list's line breaks lost, are split too)
  const parts = String(search || '').split(/\s+|(?=https?:\/\/)/).map(unwrap).filter(Boolean);
  if (!parts.length) return true;
  const addresses = parts.map(addressPath).filter(Boolean);
  const words = parts.filter((w) => !addressPath(w)).map((w) => w.toLowerCase());
  if (addresses.length && !addresses.some((a) => addressMatches(a, page))) return false;
  const text = `${page.title || ''} ${page.path || ''}`.toLowerCase();
  return words.every((w) => text.includes(w));
}
/**
 * the QA checklist filter: 'missing' a page with at least one of the categories not checked yet
 * (what is left to check), 'done' a page with all of them checked
 */
export function checksMatch(checks, categories, mode = 'missing') {
  const done = (c) => !!checks?.[c];
  return mode === 'done' ? categories.every(done) : categories.some((c) => !done(c));
}
/** does a page pass the filters (its organisation from loadOrganisation, or undefined) */
export function passes(path, info, filters = getFilters()) {
  const o = info || {};
  const f = {
    batches: [], groups: [], owners: [], tags: [], areas: [], ...filters, ...lists(filters),
  };
  if (f.areas.length && !f.areas.includes(areaOf(path))) return false;
  if (f.batches.length && !f.batches.includes(o.batch || 'none')) return false;
  if (f.groups.length && !f.groups.includes(o.group || 'none')) return false;
  if (f.reps && !o.representative && !o.representativeAuto) return false;
  if (f.owners.length && !f.owners.some((w) => ownerMatches(o.owners, w))) return false;
  if (f.tags.length && !f.tags.some((t) => (t === 'none' ? !o.tags?.length : o.tags?.includes(t)))) return false;
  const { checks, checkMode } = f;
  if (checks?.length && !checksMatch(o.checks, checks, checkMode)) return false;
  return true;
}

/**
 * does a page pass every filter: page { path, title, template, state }, info its organisation
 * (batch, group, representative…; the page itself on the status page)
 */
export function matches(page, info, f = getFilters()) {
  return passes(page.path, info, f)
    && searchMatches(f.search, page)
    && (!(f.templates || []).length || f.templates.includes(page.template))
    && (!f.states.length || f.states.includes(page.state || 'unreviewed'));
}
/** the pages in the chosen order: pages { title, state, last: { at }, isNew } */
export function sortPages(list, order, role) {
  const rank = STATE_ORDER[role === 'aoe' ? 'aoe' : 'reviewer'];
  const recent = (a, b) => ((b.last?.at || '') < (a.last?.at || '') ? -1 : 1);
  if (order === 'path') return [...list].sort((a, b) => (a.path || '').localeCompare(b.path || '', undefined, { numeric: true }));
  if (order === 'recent') return [...list].sort(recent);
  return [...list].sort((a, b) => rank.indexOf(a.state || 'unreviewed') - rank.indexOf(b.state || 'unreviewed')
    || Number(!!b.isNew) - Number(!!a.isNew)
    || recent(a, b));
}

/**
 * a page's organisation as a label: "Batch 2 · Group 5 ★" (★ = the group's chosen
 * representative, ☆ = its first page, the representative while none is chosen)
 */
export const orgLabel = (o) => {
  let mark = '';
  if (o?.representative) mark = ' ★';
  else if (o?.representativeAuto) mark = ' ☆';
  return [
    o?.batch ? `Batch ${o.batch}` : '',
    o?.group ? `${o.group}${mark}` : '',
  ].filter(Boolean).join(' · ');
};

/**
 * Pasted lines (client URLs https://www.stryker.com/us/en/….html, this site's URLs or paths) →
 * the pages they name: { found: [path], missing: [line] }; never guessed. bySource: the scope
 * table's pairs (source path → EDS path), used first (renamed pages too).
 */
export function pagesOf(text, paths, bySource = new Map()) {
  const known = new Set(paths);
  const found = [];
  const missing = [];
  // (2 Dec 2026: quotes and brackets around an address left out, e.g. a spreadsheet's cell with a
  // line break, copied as "https://….html⏎"; a piece with no letters at all, like the lone
  // closing quote, is no page)
  text.split(/[\s,]+/).map(unwrap).filter((l) => /[a-z0-9]/i.test(l)).forEach((line) => {
    let path = line;
    try {
      path = new URL(line, 'https://www.stryker.com').pathname;
    } catch (e) {
      path = line;
    }
    const paired = bySource.get(path);
    if (paired && known.has(paired)) {
      if (!found.includes(paired)) found.push(paired);
      return;
    }
    path = path.replace(/\.html$/, '').replace(/\/index$/, '').replace(/\/$/, '');
    const eds = `/${path.split('/').filter(Boolean).map(clean).join('/')}`;
    const hit = [eds, `${eds}/`].find((p) => known.has(p));
    if (hit) {
      if (!found.includes(hit)) found.push(hit);
    } else missing.push(line);
  });
  return { found, missing };
}

/** organisation changes ({ page, kind, value }) saved in chunks; the AOE team only */
/** a group's name for lists: its id, then what it consists of (its description), if given */
export const groupName = (id, info = {}) => (info[id]?.description
  ? `${id} · ${info[id].description}` : id);
/** the groups of some pages, in order (by template, then number) */
export const groupsOf = (pages) => [...new Set(pages.map((p) => p.group).filter(Boolean))]
  .sort(compareGroups);

/** a group's description set (30 Nov 2026; empty: removed) → { ok, error } */
export async function describeGroup(id, description) {
  const { status, body } = await call('overview', {
    method: 'POST', body: JSON.stringify({ op: 'group-info', id, description }),
  });
  if (status === 200) return { ok: true, group: body.group };
  return { ok: false, error: body?.error?.message || String(status) };
}

/**
 * one status for many pages (30 Nov 2026, the status page's selection): each page's status as
 * the backend has it is the one changed (no rev here) → { done, failed: ['<page> (why)'] }
 */
export async function saveStates(pages, value) {
  const failed = [];
  let done = 0;
  const chunks = [];
  for (let i = 0; i < pages.length; i += CHUNK) chunks.push(pages.slice(i, i + CHUNK));
  await chunks.reduce((chain, part) => chain.then(async () => {
    const { status, body } = await call('save', {
      method: 'POST',
      body: JSON.stringify({
        page: part[0],
        changes: part.map((page) => ({
          page, item: 'page', kind: 'state', value: JSON.stringify(value),
        })),
      }),
    });
    if (status === 200) {
      body.results.forEach((r) => {
        if (r.ok) done += 1;
        else failed.push(`${r.page} (changed by ${r.by || 'someone'} meanwhile: try again)`);
      });
    } else failed.push(...part.map((p) => `${p} (${body?.error?.message || status})`));
  }), Promise.resolve());
  return { done, failed };
}

async function saveOrg(changes) {
  const failed = [];
  const okPages = new Set();
  const chunks = [];
  for (let i = 0; i < changes.length; i += CHUNK) chunks.push(changes.slice(i, i + CHUNK));
  // one save per chunk (many pages in one request), one chunk after the other
  await chunks.reduce((chain, part) => chain.then(async () => {
    const { status, body } = await call('save', {
      method: 'POST',
      body: JSON.stringify({
        page: part[0].page,
        changes: part.map((c) => ({
          page: c.page, item: 'page', kind: c.kind, value: JSON.stringify(c.value), rev: 0,
        })),
      }),
    });
    if (status === 200) {
      body.results.forEach((r) => {
        if (r.ok) okPages.add(r.page);
        else failed.push(r.page);
      });
    } else failed.push(...part.map((c) => `${c.page} (${body?.error?.message || status})`));
  }), Promise.resolve());
  return { done: okPages.size, failed: [...new Set(failed)] };
}

/**
 * pages → a batch or a group (kind, a number, or null to take them out); a page moved to another
 * group (or out of it) is no representative any more
 */
export async function markOrg(pages, kind, value) {
  const changes = pages.map((page) => ({ page, kind, value }));
  if (kind === 'group') changes.push(...pages.map((page) => ({ page, kind: 'representative', value: false })));
  return saveOrg(changes);
}
export const markBatch = (pages, batch) => markOrg(pages, 'batch', batch);

/** pages → no longer their group's chosen representative (its first page stands in) */
export const clearRepresentatives = (pages) => saveOrg(pages.map((page) => ({ page, kind: 'representative', value: false })));

/**
 * pages → the representatives of their groups (one per group: the group's earlier one is one no
 * more). Pages in no group, or two pages of one group, are refused: { done, failed, refused }.
 */
export async function makeRepresentatives(pages, org) {
  const refused = [];
  const byGroup = new Map();
  pages.forEach((page) => {
    const group = org.get(page)?.group;
    if (!group) refused.push(`${page} (in no group)`);
    else if (byGroup.has(group)) refused.push(`${page} (group ${group} has ${byGroup.get(group)} already in this list)`);
    else byGroup.set(group, page);
  });
  const changes = [];
  byGroup.forEach((page, group) => {
    [...org].filter(([p, o]) => o.group === group && o.representative && p !== page)
      .forEach(([p]) => changes.push({ page: p, kind: 'representative', value: false }));
    changes.push({ page, kind: 'representative', value: true });
  });
  const { failed } = changes.length ? await saveOrg(changes) : { failed: [] };
  const chosen = [...byGroup.values()];
  return { done: chosen.length - failed.filter((f) => chosen.includes(f)).length, failed, refused };
}
