/*
 * Review status of every page: where each page stands in the back and forth between the reviewers
 * and the AOE team, so nobody needs a call to find out (states: backend/lib/states.mjs, from the
 * web action `overview`). Every page of the invitation's scope, pages without entries as not
 * reviewed yet; filters (template, business unit, state, search, new since my last visit); the
 * order puts what waits for the viewer first (reviewers: answered by the AOE team; the AOE team:
 * open feedback); links into the review tool. State = a colour and a label.
 * Both sides tick rows (30 Nov 2026): one status for many pages (each side its own), groups and
 * representatives (both sides), batches (the AOE team); groups named by template with a
 * description of what they consist of.
 * The layout since 18 Dec 2026 (the client's redesign): the status tiles on top; views as tabs
 * (viewtabs.js) with their description; what is shown, said once (the count, the filters on as
 * chips, Clear all); the table, its first column with ⚙ Columns, select all and ⇅ Sort; on the
 * right a panel (resizable, folds away) with two tabs: Filters (as lists with counts, or compact
 * dropdowns) and Manage (pages from a list, tag names, groups, the migration scope); the Actions
 * bar at the bottom of the window while pages are ticked.
 */
import { call, inviteToken } from './store.js';
import { keepFresh } from './live.js';
import { mountBar } from './bar.js';
import ask, { askMessage } from './ask.js';
import { REVIEW, storageKey } from './config.js';
import {
  TAG_COLOURS, TAG_HEX, tagDots, tagDot, tagLabel, tagName, openTagMenu, setTagNames, saveTagName,
} from './tags.js';
import {
  CHECK_CATEGORIES, checkLabel, checkFilter, checkFilterWords,
} from './checklist.js';
import loadPages, {
  editUrl, scopeFacts, handOverScope, unpublishedPages,
} from './pages.js';
import { bulkTimes, handOverTimes } from './published.js';
import {
  getFilters, setFilters, pagesOf, markOrg, makeRepresentatives, areaLabel, orgLabel,
  markFirstRepresentatives, clearRepresentatives, STATE_ORDER, clearFilters, filtersSet,
  onFiltersChange, matches, sortPages, groupName, groupsOf, describeGroup, saveStates,
} from './batches.js';
import {
  STATES_BY_ROLE, nextGroupId, compareGroups, groupTemplate, templateSlug, OWNER_KINDS,
  STATE_LABELS,
} from './threads.js';
import {
  setPeople, ownerChoices, ownerPicker, nameOf, myRef, SIDES,
} from './owners.js';
import mountViewTabs from './viewtabs.js';
import multiSelect, { plural } from './multiselect.js';

const { hostname } = window.location;
const LOCAL = ['localhost', '127.0.0.1'].includes(hostname) || /^preview-aemcoder\.adobe\.io$/.test(hostname);
// (the published site too since the DA sign-in, 27 Nov 2026: the reviewers' host)
const PREVIEW = LOCAL || /\.aem\.(page|live)$/.test(hostname);
const VISIT_KEY = storageKey('status-visit');
// the page's own state, kept on refresh (the filters shared with the tool are batches.js's)
const VIEW_KEY = storageKey('status-view');
// the "last visit" of this tab: kept for its reloads, so a refresh is no new visit
const TAB_VISIT_KEY = storageKey('status-tab-visit');
const PAGE_SIZE = 300;
const $ = (sel) => document.querySelector(sel);

/** the states, worded for the viewer's side */
// (the names: threads.js STATE_LABELS, the same for both sides and on every page, 18 Dec 2026)
const STATES = Object.fromEntries(Object.entries(STATE_LABELS)
  .map(([state, name]) => [state, { reviewer: name, aoe: name }]));
// (each side's "what waits for me first": batches.js, shared with the tool)
const ORDER = STATE_ORDER;
// the statuses as the review page's buttons name them (each side sets its own: threads.js)
const STATE_ACTIONS = {
  'in-review': 'In review',
  'waiting-aoe': 'Send to the AOE team',
  'waiting-customer': 'Send back to the reviewer',
  approved: 'Approve',
  provisional: 'Provisionally approve',
  skip: 'Skip: don\'t migrate',
};

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    // (false, null or undefined: no attribute; true: the attribute alone, e.g. checked)
    if (v === false || v === null || v === undefined) return;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  });
  children.flat()
    .filter((c) => c !== null && c !== undefined && c !== false)
    .forEach((c) => e.append(c));
  return e;
}
const when = (t) => (t ? new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');
const inScope = (scope, page) => (scope.paths || []).some((p) => p === '/' || page === p || page.startsWith(p.endsWith('/') ? p : `${p}/`));

let all = [];
let me = { name: '', role: 'reviewer' };
let previousVisit = '';
let shown = PAGE_SIZE;
// the status tiles picked: the shared filters' states (batches.js)
const picked = {
  has: (s) => getFilters().states.includes(s),
  get size() { return getFilters().states.length; },
};
// the table is drawn further down; the state tiles redraw it through this
const hooks = { draw: () => {}, load: () => {}, show: () => {} };
// the AOE team's organising: the pages ticked in the table, the page whose row is being edited
const selected = new Set();
// the list the filters show now (all of it): for the selection
let listed = [];
let editing = null;
// the page whose owners are being chosen in its row (2 Dec 2026)
let editingOwners = null;
// what each group consists of ({ <id>: { description, by, at } }) and every group id in use
let groupInfo = {};
let groupIds = [];
// the groups whose page list is open (kept across redraws)
const openGroups = new Set();

/** a batch or group number typed in a field: a number 1–999, null (empty) or undefined (wrong) */
function numberOf(input) {
  const v = input.value.trim();
  if (!v) return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 999 ? n : undefined;
}

/** the pages' organisation for makeRepresentatives (path → page), with changes on top */
const orgMap = (over = {}) => new Map(all.filter((p) => (over[p.path] ?? p.group))
  .map((p) => [p.path, { ...p, group: over[p.path] ?? p.group }]));

/**
 * what a change did, in view (3 Dec 2026): the list drawn again after a change can push the
 * selection bar, and its message, below the screen; scrolled just enough to show it
 */
const inView = (msg) => {
  const r = msg.getBoundingClientRect();
  if (r.height && (r.top < 0 || r.bottom > window.innerHeight)) msg.scrollIntoView({ block: 'nearest' });
};

/** organising steps, one after the other, then the page read again; the outcome said */
async function organise(steps, done) {
  const msg = $('.st-org-msg');
  msg.textContent = 'Saving…';
  const problems = [];
  await steps.reduce((chain, step) => chain.then(async () => {
    const r = await step();
    problems.push(...(r?.refused || []), ...(r?.failed || []).map((f) => `not saved: ${f}`));
  }), Promise.resolve());
  editing = null;
  editingOwners = null;
  await hooks.load({ quick: true });
  // (said once the page shows it)
  msg.textContent = problems.length ? `${done}, except: ${problems.join('; ')}` : done;
  inView(msg);
}

/** a page of the list by its path */
const pageAt = (path) => all.find((p) => p.path === path);

/**
 * pages tagged with a colour, or the tag taken off (7 Dec 2026): saved at once; quiet (a row's
 * menu): the list drawn again in place, else the selection bar's message as for organising
 */
async function tagPages(paths, colour, on, { quiet = false } = {}) {
  const n = `${paths.length} page${paths.length === 1 ? '' : 's'}`;
  if (!quiet) {
    organise([() => markOrg(paths, `tag-${colour}`, on)], `${n} ${on ? 'tagged' : 'untagged'}: ${tagLabel(colour)}`);
    return;
  }
  // (the pages change here first, then saved: a failure puts them back and says so)
  const was = new Map(paths.map((path) => [path, [...(pageAt(path)?.tags || [])]]));
  paths.forEach((path) => {
    const p = pageAt(path);
    if (!p) return;
    const set = new Set(p.tags || []);
    if (on) set.add(colour);
    else set.delete(colour);
    p.tags = TAG_COLOURS.filter((c) => set.has(c));
  });
  hooks.draw();
  const { failed } = await markOrg(paths, `tag-${colour}`, on);
  if (failed?.length) {
    was.forEach((tags, path) => {
      if (pageAt(path)) pageAt(path).tags = tags;
    });
    hooks.draw();
    $('.st-org-msg').textContent = `The tag wasn't saved: ${failed.join('; ')}`;
    inView($('.st-org-msg'));
  }
}

/** the templates of some pages: the most common one, and each with its count */
function templatesOf(paths) {
  const counts = new Map();
  paths.forEach((path) => {
    const t = pageAt(path)?.template || '';
    counts.set(t, (counts.get(t) || 0) + 1);
  });
  const list = [...counts].sort((a, b) => b[1] - a[1]);
  return { main: list[0]?.[0] || '', list };
}

/** every group id in use (the review's, pages outside the list's too), in order */
const knownGroups = () => [...new Set([...groupsOf(all), ...groupIds])].sort(compareGroups);

/**
 * a group to choose (30 Nov 2026): the groups there are (id and what they consist of), a new one
 * for the pages' template (its next number) with its description, or none
 * → { el, choice() → { id, isNew, description } | { none: true } }
 */
function groupPicker(paths, { current = '', none = false } = {}) {
  const { main } = templatesOf(paths);
  const fresh = nextGroupId(main, knownGroups());
  const count = (id) => all.filter((p) => p.group === id).length;
  const pick = el(
    'select',
    { class: 'st-group-pick', 'aria-label': 'Group' },
    ...[
      none ? el('option', { value: '' }, 'No group') : el('option', { value: '' }, 'Choose a group…'),
      ...knownGroups().map((id) => el('option', { value: id }, `${groupName(id, groupInfo)} (${count(id)} page${count(id) === 1 ? '' : 's'})`)),
      el('option', { value: '__new' }, `New group: ${fresh}${main ? '' : ' (no template)'}`),
    ],
  );
  pick.value = current || '';
  const about = el('input', {
    type: 'text',
    class: 'st-group-about',
    maxlength: '400',
    placeholder: 'What the group consists of (for colleagues and the other side)',
    'aria-label': 'Description of the new group',
    hidden: '',
  });
  pick.addEventListener('change', () => {
    about.hidden = pick.value !== '__new';
    if (!about.hidden) about.focus();
  });
  return {
    el: el('span', { class: 'st-group-choose' }, pick, about),
    choice: () => {
      if (pick.value === '__new') return { id: fresh, isNew: true, description: about.value.trim() };
      if (!pick.value) return { none: true };
      return { id: pick.value, isNew: false, description: '' };
    },
  };
}

/** what moving pages into a group warns about: other templates, an approved group */
function groupWarnings(paths, id) {
  const out = [];
  const { list } = templatesOf(paths);
  if (list.length > 1) {
    out.push({ title: `These pages come from ${list.length} templates (a group is meant for one)`, items: list.map(([t, c]) => `${t || 'no template'}: ${c} page${c === 1 ? '' : 's'}`) });
  }
  const t = groupTemplate(id);
  const others = t ? paths.filter((path) => templateSlug(pageAt(path)?.template) !== t) : [];
  if (t && others.length && list.length === 1) {
    out.push({ title: `${id} is a group of the template ${t}; ${others.length} of these pages ${others.length === 1 ? 'is' : 'are'} not`, items: others.map((path) => pageAt(path)?.title || path) });
  }
  const approved = all.find((p) => p.group === id && p.approved);
  if (approved) {
    out.push({ title: `${id} is approved (${approved.title} by ${approved.approved.by}, ${when(approved.approved.at)})`, items: ['The pages moved into it count as approved with it, unless sent to the AOE team, skipped or set to In review since.'] });
  }
  return out;
}

/** the steps of a group choice for some pages: the group, then the new group's description */
function groupSteps(paths, choice) {
  if (choice.none) return [() => markOrg(paths, 'group', null)];
  return [
    () => markOrg(paths, 'group', choice.id),
    choice.isNew && choice.description ? async () => {
      const r = await describeGroup(choice.id, choice.description);
      return r.ok ? {} : { failed: [`the description of ${choice.id}: ${r.error}`] };
    } : null,
  ].filter(Boolean);
}

/**
 * the owners of one page (2 Dec 2026): the AOE team chooses both sides' owners, a reviewer the
 * reviewers' (the AOE team's shown); only people whose pages include it are offered
 */
function ownersEditor(p) {
  const sides = me.role === 'aoe' ? ['aoe', 'reviewer'] : ['reviewer'];
  const picks = Object.fromEntries(sides.map((s) => [s, ownerPicker(s, [p.path], p.owners?.[s] || '')]));
  const save = () => {
    const steps = sides.filter((s) => (picks[s].value || null) !== (p.owners?.[s] || null))
      .map((s) => () => markOrg([p.path], OWNER_KINDS[s], picks[s].value || null));
    if (!steps.length) {
      editingOwners = null;
      hooks.draw();
      return;
    }
    organise(steps, `${p.title}: owners saved`);
  };
  return el(
    'div',
    { class: 'st-ed' },
    me.role === 'aoe' ? null : el('span', {}, `${SIDES.aoe}: ${nameOf(p.owners?.aoe) || 'none'}`),
    ...sides.map((s) => el('label', {}, `${SIDES[s]} `, picks[s])),
    el('span', {}, el('button', { type: 'button', class: 'rs-btn', onclick: save }, 'Save'), ' ', el('button', {
      type: 'button',
      class: 'rs-btn',
      onclick: () => {
        editingOwners = null;
        hooks.draw();
      },
    }, 'Cancel')),
  );
}

/** the editor in a page's Batch / group cell: batch (the AOE team), group, representative */
function orgEditor(p) {
  const aoe = me.role === 'aoe';
  const batch = aoe ? el('input', {
    type: 'number', min: '1', max: '999', class: 'st-ed-num', value: p.batch ?? '', 'aria-label': 'Batch (empty: none)',
  }) : null;
  const group = groupPicker([p.path], { current: p.group || '', none: true });
  const rep = el('input', { type: 'checkbox', ...(p.representative ? { checked: '' } : {}) });
  const err = el('span', { class: 'st-ed-err', 'aria-live': 'polite' });
  const save = async () => {
    const nb = aoe ? numberOf(batch) : (p.batch || null);
    if (nb === undefined) {
      err.textContent = 'A batch is a number from 1 to 999 (empty: none).';
      return;
    }
    const choice = group.choice();
    const ng = choice.none ? null : choice.id;
    const steps = [];
    if (aoe && nb !== (p.batch || null)) steps.push(() => markOrg([p.path], 'batch', nb));
    if (ng !== (p.group || null)) {
      const warn = ng ? groupWarnings([p.path], ng) : [];
      if (warn.length && !(await ask(askMessage({ head: `Put ${p.title} in ${ng}?`, parts: warn }), [['Put it in', true, 'primary'], ['Cancel', false]]))) return;
      steps.push(...groupSteps([p.path], choice));
    }
    const wantRep = rep.checked && !!ng;
    if (wantRep && (!p.representative || ng !== p.group)) {
      steps.push(() => makeRepresentatives([p.path], orgMap({ [p.path]: ng })));
    }
    if (!wantRep && p.representative && ng === p.group) {
      steps.push(() => clearRepresentatives([p.path]));
    }
    if (!steps.length) {
      editing = null;
      hooks.draw();
      return;
    }
    await organise(steps, `${p.title}: saved`);
  };
  return el(
    'div',
    { class: 'st-ed' },
    aoe ? el('label', {}, 'Batch ', batch) : null,
    el('label', {}, 'Group ', group.el),
    el('label', { class: 'st-check' }, rep, ' Representative of its group'),
    el('div', {}, el('button', { type: 'button', class: 'rs-btn st-ed-save', onclick: save }, 'Save'), ' ', el('button', {
      type: 'button',
      class: 'rs-btn st-ed-cancel',
      onclick: () => {
        editing = null;
        hooks.draw();
      },
    }, 'Cancel')),
    err,
  );
}

/**
 * one status for the ticked pages (30 Nov 2026): each side its own statuses (as on the review
 * page); asked first, with what changes. Sending back to the reviewer: only published pages whose
 * newest version is live (Adobe's admin service, through Sidekick), the others left out and said.
 */
async function setStatuses(paths, value) {
  const msg = $('.st-org-msg');
  const name = STATE_ACTIONS[value];
  const pages = paths.map(pageAt).filter(Boolean);
  const already = pages.filter((p) => p.pageState === value);
  let targets = pages.filter((p) => p.pageState !== value);
  const left = [];
  if (already.length) left.push({ title: `${already.length} already "${name}": left as they are`, items: already.map((p) => p.title) });
  if (value === 'waiting-customer' && targets.length) {
    const unpublished = targets.filter((p) => p.published === false);
    targets = targets.filter((p) => p.published !== false);
    msg.textContent = `Checking with Adobe which of the ${targets.length} pages are published, and newest…`;
    const times = targets.length ? await bulkTimes({ paths: targets.map((p) => p.path) }) : {};
    if (!times) {
      msg.textContent = 'Adobe\'s admin service couldn\'t be asked whether these pages are published: sign in to Sidekick for the site, then try again.';
      inView(msg);
      return;
    }
    const known = targets.filter((p) => times[p.path]).map((p) => [p.path, times[p.path]]);
    handOverTimes(Object.fromEntries(known)).catch(() => null);
    const notLive = targets.filter((p) => !times[p.path]?.live);
    const newer = targets.filter((p) => {
      const t = times[p.path];
      return t?.live && t.preview && t.preview > t.live;
    });
    targets = targets.filter((p) => !notLive.includes(p) && !newer.includes(p));
    msg.textContent = '';
    const out = [...unpublished, ...notLive];
    if (out.length) left.push({ title: `${out.length} not published: the reviewer sees only published pages. Left out`, items: out.map((p) => p.title) });
    if (newer.length) left.push({ title: `${newer.length} with a preview newer than what is live: the reviewer would still see the old page. Left out (publish them, then send them back)`, items: newer.map((p) => p.title) });
  }
  if (!targets.length) {
    await ask(askMessage({ head: `No page to set to "${name}"`, parts: left }), [['OK', false, 'primary']]);
    return;
  }
  const counts = new Map();
  const named = (st) => STATES[st]?.[me.role === 'aoe' ? 'aoe' : 'reviewer'] || st;
  targets.forEach((p) => counts.set(named(p.state), (counts.get(named(p.state)) || 0) + 1));
  const parts = [{ title: 'Their status now', items: [...counts].map(([l, c]) => `${l}: ${c} page${c === 1 ? '' : 's'}`) }, ...left];
  if (value === 'approved' || value === 'provisional') {
    // (3 Dec 2026: only a group's representative, chosen ★ or the first page ☆, approves it)
    const groups = new Set(targets.filter((p) => p.representative || p.representativeAuto)
      .map((p) => p.group).filter(Boolean));
    const withThem = all.filter((m) => groups.has(m.group) && !targets.includes(m)
      && !m.approved && !m.groupApproved && ['unreviewed', 'in-review'].includes(m.state));
    const how = value === 'provisional' ? 'provisionally approved' : 'approved';
    if (withThem.length) parts.push({ title: `${withThem.length} other page${withThem.length === 1 ? '' : 's'} of their groups will count as ${how} with them (approving a group's representative approves the group)`, items: withThem.map((m) => `${m.title} (${m.group})`) });
  }
  const n = `${targets.length} page${targets.length === 1 ? '' : 's'}`;
  const yes = await ask(askMessage({
    head: `Set ${n} to "${name}"?`,
    parts,
    foot: 'Each page\'s status is changed as it is now; the pages\' comments and notes stay as they are.',
  }), [[`Set ${n}`, true, 'primary'], ['Cancel', false]]);
  if (!yes) return;
  msg.textContent = 'Saving…';
  const { done, failed } = await saveStates(targets.map((p) => p.path), value);
  editing = null;
  await hooks.load({ quick: true });
  msg.textContent = `${done} page${done === 1 ? '' : 's'} set to "${name}"${failed.length ? `, except: ${failed.join('; ')}` : ''}`;
  inView(msg);
}

/** the bar for the ticked pages: the same change for all of them */
// (the Actions bar's action whose choices are open)
let openAction = '';
// (its choices open above the whole bar, from the action's left edge: never over the bar)
function placeAction(button, panel) {
  const bar = $('.st-bulk');
  const left = button.getBoundingClientRect().left - bar.getBoundingClientRect().left;
  panel.style.left = `${Math.max(0, Math.min(left, bar.clientWidth - panel.offsetWidth))}px`;
}
// (closed by Esc or a click outside it)
function closeAction() {
  if (!openAction) return;
  openAction = '';
  document.querySelectorAll('.st-bulk .sp-action-pop').forEach((x) => { x.hidden = true; });
  document.querySelectorAll('.st-bulk .sp-action').forEach((x) => x.setAttribute('aria-expanded', 'false'));
}
document.addEventListener('click', (e) => {
  if (openAction && !e.target.closest('.sp-action-wrap') && !e.target.closest('dialog')) closeAction();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && openAction && !document.querySelector('dialog[open]')) closeAction();
});
function drawBulk() {
  const bar = $('.st-bulk');
  const pages = [...selected].filter((path) => all.some((p) => p.path === path));
  bar.hidden = !pages.length;
  document.body.classList.toggle('sp-selecting', !bar.hidden);
  if (bar.hidden) openAction = '';
  // (what is said about the organising: in the bar while it shows, which stays in view however
  // far down the list one is (1 Dec 2026); else in its place above the list)
  const msg = $('.st-org-msg');
  if (bar.hidden) {
    $('.st-table').before(msg);
    return;
  }
  const aoe = me.role === 'aoe';
  const batch = el('input', {
    type: 'number', min: '1', max: '999', class: 'st-ed-num', 'aria-label': 'Batch number',
  });
  const group = groupPicker(pages);
  const status = el(
    'select',
    { class: 'st-status-pick', 'aria-label': 'Status' },
    el('option', { value: '' }, 'Choose a status…'),
    ...STATES_BY_ROLE[aoe ? 'aoe' : 'reviewer'].map((v) => el('option', { value: v }, STATE_ACTIONS[v])),
  );
  const n = `${pages.length} page${pages.length === 1 ? '' : 's'}`;
  // (selected pages the list the filters show now leaves out: selected before a filter change)
  const inList = new Set(listed.map((p) => p.path));
  const outside = pages.filter((p) => !inList.has(p)).length;
  const titleOf = (path) => pageAt(path)?.title || path;
  const valueOf = (path, kind) => pageAt(path)?.[kind] || '';
  const now = (kind) => {
    const counts = new Map();
    pages.forEach((path) => {
      const v = valueOf(path, kind);
      counts.set(v, (counts.get(v) || 0) + 1);
    });
    return [...counts].sort((a, b) => b[1] - a[1])
      .map(([v, c]) => `${v ? `${kind === 'batch' ? 'Batch ' : ''}${kind === 'group' ? groupName(v, groupInfo) : v}` : `No ${kind}`}: ${c} page${c === 1 ? '' : 's'}`);
  };
  // asked first (ask.js) only when it replaces or removes what is set already, touches pages
  // the filters hide now or has something to warn about; else done at once. (Selecting all is
  // all: what the list has loaded doesn't matter.)
  const sure = (what, go, {
    yes, kind, touched = [], foot, warn = [],
  } = {}) => async () => {
    const gone = pages.filter((p) => !inList.has(p));
    if (!touched.length && !gone.length && !warn.length) {
      go();
      return;
    }
    const message = askMessage({
      head: `${what}?`,
      parts: [
        ...warn,
        kind && touched.length && { title: `Their ${kind} now`, items: now(kind) },
        gone.length && { title: `${gone.length} not in the list the filters show now (selected before a filter change)`, items: gone.map(titleOf) },
      ],
      foot: foot || 'Only the organising changes: the pages\' reviews, comments and notes stay as they are.',
    });
    if (await ask(message, [[yes || 'Change them', true, 'primary'], ['Cancel', false]])) go();
  };
  // (what a change replaces or removes)
  const withValue = (kind) => pages.filter((p) => valueOf(p, kind));
  const chosenReps = pages.filter((p) => pageAt(p)?.representative);
  const groupsHere = new Set(pages.map((p) => valueOf(p, 'group')).filter(Boolean));
  const otherReps = all.filter((p) => p.representative && groupsHere.has(p.group)
    && !selected.has(p.path)).map((p) => p.path);
  const repsFoot = `${otherReps.length ? `${otherReps.length} other page${otherReps.length === 1 ? ' is' : 's are'} the chosen representative of these groups now: no longer. ` : ''}Only the organising changes: the pages' reviews, comments and notes stay as they are.`;
  const moveBatch = () => {
    const v = numberOf(batch);
    if (!v) {
      $('.st-org-msg').textContent = 'Give the batch number (1 to 999).';
      return;
    }
    sure(`Move ${n} to batch ${v}`, () => organise([() => markOrg(pages, 'batch', v)], `${n} moved to batch ${v}`), { yes: `Move ${n}`, kind: 'batch', touched: withValue('batch').filter((p) => String(valueOf(p, 'batch')) !== String(v)) })();
  };
  const moveGroup = () => {
    const choice = group.choice();
    if (choice.none) {
      $('.st-org-msg').textContent = 'Choose a group, or a new one.';
      return;
    }
    sure(`Move ${n} to ${choice.id}${choice.isNew ? ' (a new group)' : ''}`, () => organise(groupSteps(pages, choice), `${n} moved to ${choice.id}`), {
      yes: `Move ${n}`, kind: 'group', touched: withValue('group').filter((p) => valueOf(p, 'group') !== choice.id), warn: groupWarnings(pages, choice.id),
    })();
  };
  const btn = (text, onclick, title = '') => el('button', {
    type: 'button', class: 'rs-btn', onclick, title,
  }, text);
  // (18 Dec 2026: the Actions bar, at the bottom of the window while pages are ticked; each action
  // a button named for what it does, its choices in a small panel above the bar)
  const action = (name, title, ...content) => {
    // (the open one stays open when the bar is drawn again, e.g. the page's own updates)
    const isOpen = openAction === name;
    const panel = el('div', { class: 'st-bulk-group sp-action-pop', hidden: !isOpen }, el('b', { class: 'sp-action-head' }, name), ...content);
    const open = el('button', {
      type: 'button',
      class: 'sp-action',
      title,
      'aria-expanded': String(isOpen),
      onclick: () => {
        const was = !panel.hidden;
        bar.querySelectorAll('.sp-action-pop').forEach((x) => { x.hidden = true; });
        bar.querySelectorAll('.sp-action').forEach((x) => x.setAttribute('aria-expanded', 'false'));
        panel.hidden = was;
        openAction = was ? '' : name;
        open.setAttribute('aria-expanded', String(!was));
        if (!was) {
          placeAction(open, panel);
          panel.querySelector('select, input, button')?.focus();
        }
      },
    }, name);
    if (isOpen) window.requestAnimationFrame(() => placeAction(open, panel));
    return el('span', { class: 'sp-action-wrap' }, open, panel);
  };
  const tagPick = el('select', { class: 'st-tag-pick', 'aria-label': 'Tag colour' }, ...TAG_COLOURS.map((c) => el('option', { value: c }, tagLabel(c))));
  const havingTag = () => pages.filter((path) => pageAt(path)?.tags?.includes(tagPick.value));
  bar.replaceChildren(...[
    el('span', { class: 'sp-actions-label' }, 'Actions'),
    el('b', { class: 'sp-actions-n' }, `${n} selected`),
    outside ? el('span', { class: 'st-bulk-note' }, `${outside} of them not in the list the filters show now`, btn('Keep only the listed ones', () => {
      [...selected].filter((p) => !inList.has(p)).forEach((p) => selected.delete(p));
      hooks.draw();
    })) : null,
    action('Set status…', 'The same status for every selected page (asked first)', status, btn('Set', () => {
      if (!status.value) {
        $('.st-org-msg').textContent = 'Choose the status first.';
        return;
      }
      setStatuses(pages, status.value);
    }, 'The same status for every selected page (asked first)')),
    // (owners, 2 Dec 2026: the AOE team both sides', reviewers their own; only people whose pages
    // include every selected page are offered)
    action('Assign owner…', 'Who owns these pages for each team', ...(aoe ? ['aoe', 'reviewer'] : ['reviewer']).map((side) => {
      const pick = ownerPicker(side, pages);
      return el('span', { class: 'sp-action-line' }, `For ${SIDES[side]} `, pick, btn('Assign', async () => {
        const ref = pick.value || null;
        const name = ref ? nameOf(ref) : '';
        const others = pages.filter((path) => {
          const o = pageAt(path)?.owners?.[side] || null;
          return o && o !== ref;
        });
        const said = ref ? `${n} assigned to ${name} (${SIDES[side]})` : `${n}: no owner for ${SIDES[side]} any more`;
        const go = () => organise([() => markOrg(pages, OWNER_KINDS[side], ref)], said);
        if (!others.length) {
          go();
          return;
        }
        const counts = new Map();
        others.forEach((path) => {
          const who = nameOf(pageAt(path).owners[side]);
          counts.set(who, (counts.get(who) || 0) + 1);
        });
        const message = askMessage({
          head: ref ? `Assign ${n} to ${name}?` : `Take the owner for ${SIDES[side]} off ${n}?`,
          parts: [{ title: `${others.length} of them have another owner for ${SIDES[side]} now`, items: [...counts].map(([who, c]) => `${who}: ${c} page${c === 1 ? '' : 's'}`) }],
          foot: 'Only the owner changes: the pages\' statuses, comments and notes stay as they are.',
        });
        if (await ask(message, [[ref ? `Assign ${n}` : 'Take it off', true, 'primary'], ['Cancel', false]])) go();
      }, `Who owns these pages for ${SIDES[side]}`));
    })),
    // (colour tags, 7 Dec 2026: added at once; taken off asked first when pages have it)
    action(
      'Add or remove a tag…',
      'Tag the selected pages with a colour, or take it off',
      tagPick,
      btn('Add', () => tagPages(pages, tagPick.value, true), 'Tag every selected page with this colour'),
      btn('Remove', () => {
        const have = havingTag();
        if (!have.length) {
          $('.st-org-msg').textContent = `None of the ${n} has the tag ${tagLabel(tagPick.value)}.`;
          return;
        }
        sure(`Take the tag ${tagLabel(tagPick.value)} off ${have.length} page${have.length === 1 ? '' : 's'}`, () => tagPages(have, tagPick.value, false), {
          yes: 'Take it off',
          warn: [{ title: `${have.length} of them ${have.length === 1 ? 'has' : 'have'} it now`, items: have.slice(0, 30).map(titleOf) }],
          foot: 'Only the tag changes: the pages\' statuses, groups, comments and notes stay as they are.',
        })();
      }, 'Take this colour off every selected page that has it (asked first)'),
    ),
    action('Move to a group…', 'Put the selected pages in a group (or a new one), or take them out of theirs', group.el, btn('Move', moveGroup), btn('Take out of their group', sure(`Take ${n} out of their group`, () => organise([() => markOrg(pages, 'group', null)], `${n} taken out of their group`), {
      yes: `Take ${n} out`, kind: 'group', touched: withValue('group'), foot: 'A page taken out of its group no longer shares the group\'s approval or representative. Their reviews, comments and notes stay as they are.',
    }))),
    aoe ? action('Move to a batch…', 'Put the selected pages in a review batch, or take them out of theirs', batch, btn('Move', moveBatch), btn('Take out of their batch', sure(`Take ${n} out of their batch`, () => organise([() => markOrg(pages, 'batch', null)], `${n} taken out of their batch`), { yes: `Take ${n} out`, kind: 'batch', touched: withValue('batch') }))) : null,
    action(
      'Representatives…',
      'Make the selected pages their groups\' representatives, or clear that',
      btn('Make representatives', sure(`Make ${n} representatives`, () => organise([() => makeRepresentatives(pages, orgMap())], 'Representatives chosen'), {
        yes: 'Make them representatives', kind: 'group', touched: otherReps, foot: repsFoot,
      }), 'Each becomes its group\'s representative (one per group)'),
      btn('Clear representative', sure(`Clear the representative of ${n}`, () => organise([() => clearRepresentatives(pages)], 'Representatives cleared (each group\'s first page stands in)'), { yes: 'Clear them', kind: 'group', touched: chosenReps })),
    ),
    el('span', { class: 'sp-spacer' }),
    el('button', {
      type: 'button',
      class: 'sp-link st-bulk-clear',
      onclick: () => {
        selected.clear();
        hooks.draw();
      },
    }, 'Clear the selection'),
  ].filter(Boolean), msg);
}

/**
 * the groups: each with what it consists of (its description, both sides write it), its pages
 * and its representative to choose (or none: its first page)
 */
function drawGroups() {
  const box = $('.st-groups');
  const groups = groupsOf(all);
  box.hidden = false;
  $('.st-groups-sum').textContent = `Groups and their representatives (${groups.length})`;
  if (!groups.length) {
    $('.st-groups-body').replaceChildren(el('p', { class: 'rs-muted' }, 'No groups yet: tick pages built exactly the same way, then Group → New group in the selection bar (or Edit in a page\'s row).'));
    return;
  }
  const short = (p) => `${p.title} (${p.path})`;
  $('.st-groups-body').replaceChildren(...groups.map((g) => {
    const members = all.filter((p) => p.group === g).sort((a, b) => (a.path < b.path ? -1 : 1));
    const chosen = members.find((p) => p.representative);
    const first = members.find((p) => p.representativeAuto) || members[0];
    const pick = el('select', {
      class: 'st-rep-pick',
      'aria-label': `Representative of ${g}`,
      onchange: (e) => {
        const v = e.target.value;
        organise([v
          ? () => makeRepresentatives([v], orgMap())
          : () => clearRepresentatives(members.filter((p) => p.representative).map((p) => p.path))], v ? `${g}: representative chosen` : `${g}: no representative chosen (its first page stands in)`);
      },
    }, el('option', { value: '' }, `None chosen: the first page stands in (${first?.title || ''})`), ...members.map((p) => el('option', { value: p.path }, short(p))));
    pick.value = chosen ? chosen.path : '';
    const info = groupInfo[g];
    const about = el('input', {
      type: 'text',
      class: 'st-group-about',
      maxlength: '400',
      value: info?.description || '',
      placeholder: 'What this group consists of (for colleagues and the other side)',
      'aria-label': `Description of ${g}`,
    });
    const saveAbout = el('button', {
      type: 'button',
      class: 'rs-btn',
      onclick: () => organise([async () => {
        const r = await describeGroup(g, about.value);
        return r.ok ? {} : { failed: [r.error] };
      }], about.value.trim() ? `${g}: description saved` : `${g}: description removed`),
    }, 'Save');
    return el(
      'div',
      { class: 'st-group-row' },
      el('b', {}, g),
      el('span', { class: 'rs-muted' }, ` ${members.length} page${members.length === 1 ? '' : 's'}${groupTemplate(g) ? ` of ${groupTemplate(g)}` : ''} · representative `),
      pick,
      el('div', { class: 'st-group-desc' }, about, saveAbout, info ? el('small', { class: 'rs-muted' }, ` ${info.by}, ${when(info.at)}`) : null),
      el('details', {
        ...(openGroups.has(g) ? { open: '' } : {}),
        ontoggle: (e) => (e.target.open ? openGroups.add(g) : openGroups.delete(g)),
      }, el('summary', {}, 'Its pages'), el('ul', {}, ...members.map((p) => el(
        'li',
        {},
        `${short(p)}${p.representative ? ' ★' : ''}${p.representativeAuto ? ' ☆' : ''} `,
        el('button', {
          type: 'button', class: 'rs-btn st-take-out', onclick: () => organise([() => markOrg([p.path], 'group', null)], `${p.title}: taken out of ${g}`),
        }, 'Take out'),
      )))),
    );
  }));
}

/** the saved state of the page: { search, template, state, order, onlyNew, picked, scroll } */
function savedView() {
  try {
    return JSON.parse(window.localStorage.getItem(VIEW_KEY)) || {};
  } catch (e) {
    return {};
  }
}
function saveView(extra = {}) {
  // (the filters and the order: shared with the tool, batches.js; only "new" and the place here)
  window.localStorage.setItem(VIEW_KEY, JSON.stringify({
    ...savedView(),
    onlyNew: $('.st-new').checked,
    ...extra,
  }));
}

/** the views as tabs (viewtabs.js), mounted once the viewer is known */
let views = null;

/**
 * a change of the filters, from here (opts.keep: the control that changed keeps its place, e.g.
 * a tick in the lists) or from the review tool in another tab
 */
function filtersChanged({ keep = null, fromElsewhere = false } = {}) {
  shown = PAGE_SIZE;
  saveView();
  views?.changed();
  hooks.show({ fromElsewhere, keep });
  hooks.draw();
}

/**
 * the QA checklist filter (14 Dec 2026, shared with the tool; 18 Dec 2026: Still to check / All
 * checked): its summary says what it shows; a change filters at once
 */
function drawCheckFilter(f = getFilters()) {
  $('.st-checks-sum').textContent = f.checks.length ? `QA checklist: ${checkFilterWords(f)}` : 'QA checklist: All';
  $('.st-checks-sum').classList.toggle('st-checks-on', f.checks.length > 0);
  // (not while a tick in it is in use: it keeps its focus)
  if ($('.st-checks-body').contains(document.activeElement)) return;
  $('.st-checks-body').replaceChildren(checkFilter(f, (change) => {
    setFilters(change);
    filtersChanged();
  }, (c) => all.filter((p) => !p.checks?.[c]).length, 'st'));
}

/**
 * the filters of several choices (15 Dec 2026, multiselect.js): template, area, group, batch,
 * owner and tag; in the panel's Compact style a dropdown each, in its Lists style a list each
 * (18 Dec 2026). values: a choice's value (a string) to the filter's (a batch is a number)
 */
const MULTI = {
  template: ['Template', 'templates'],
  area: ['Area', 'areas'],
  group: ['Group', 'groups'],
  batch: ['Batch', 'batches', (v) => (v === 'none' ? 'none' : Number(v))],
  owner: ['Owner', 'owners'],
  tag: ['Tag', 'tags'],
};
const multis = {};
// the choices of each, with their pages (drawn with the pages: load)
let choices = {};
function mountMultis() {
  document.querySelectorAll('.st-ms').forEach((slot) => {
    const key = slot.dataset.for;
    const [name, list, toValue = (v) => v] = MULTI[key];
    const m = multiSelect({
      name,
      cls: `st-f-${key}`,
      picked: getFilters()[list].map(String),
      onChange: (values) => {
        setFilters({ [list]: values.map(toValue) });
        filtersChanged();
      },
    });
    slot.replaceWith(m.el);
    multis[key] = m;
  });
}

// (owners.js ownerMatches, on a page of this list)
const ownerMatchesPage = (p, who) => {
  if (who === 'me') return !!myRef() && (p.owners?.aoe === myRef() || p.owners?.reviewer === myRef());
  if (who === 'none') return !p.owners?.[me.role === 'aoe' ? 'aoe' : 'reviewer'];
  return p.owners?.aoe === who || p.owners?.reviewer === who;
};

/** every filter's choices, with how many pages each has (the review's pages, all of them) */
function filterChoices() {
  const n = (test) => all.filter(test).length;
  const batches = [...new Set(all.map((p) => p.batch).filter(Boolean))].sort((a, b) => a - b);
  return {
    template: [...new Set(all.map((p) => p.template).filter(Boolean))].sort()
      .map((t) => ({ value: t, label: t, n: n((p) => p.template === t) })),
    area: [...new Set(all.map((p) => p.unit).filter(Boolean))].sort()
      .map((u) => ({ value: u, label: areaLabel(u), n: n((p) => p.unit === u) })),
    group: [
      ...groupsOf(all).map((g) => ({
        value: g, label: groupName(g, groupInfo), short: g, n: n((p) => p.group === g),
      })),
      {
        value: 'none', label: 'In no group', short: 'no group', n: n((p) => !p.group),
      },
    ],
    batch: batches.length ? [
      ...batches.map((b) => ({ value: String(b), label: `Batch ${b}`, n: n((p) => p.batch === b) })),
      { value: 'none', label: 'No batch', n: n((p) => !p.batch) },
    ] : [],
    owner: ownerChoices().map((o) => ({ ...o, n: n((p) => ownerMatchesPage(p, o.value)) })),
    tag: [
      ...TAG_COLOURS.map((c) => ({
        value: c, label: tagLabel(c), dot: c, n: n((p) => p.tags?.includes(c)),
      })),
      {
        value: 'none', label: 'No tag', short: 'no tag', n: n((p) => !p.tags?.length),
      },
    ],
  };
}

/** the dropdowns' choices (Compact): their names with the counts */
function updateMultis() {
  Object.entries(MULTI).forEach(([key, [, list]]) => {
    const m = multis[key];
    if (!m) return;
    m.update({
      choices: (choices[key] || []).map((c) => ({
        value: c.value, label: `${c.label} (${c.n})`, short: c.short || c.label, dot: c.dot ? TAG_HEX[c.dot] : undefined,
      })),
    });
    m.el.hidden = !(choices[key] || []).length;
    m.update({ picked: getFilters()[list].map(String) });
  });
}

/**
 * the filters as lists (the panel's Lists style, 18 Dec 2026, like an online shop's): each
 * filter's choices with their pages, ticked in place; the long ones with a search box and Show
 * all (the ticked ones always shown); then the QA checklist, the switches
 */
const SHOWN_CHOICES = 6;
const expanded = new Set();
const facetSearch = {};
function drawFacets(f = getFilters()) {
  const box = $('.sp-lists');
  const list = (key, title) => {
    const [, field, toValue = (v) => v] = MULTI[key];
    const items = choices[key] || [];
    if (!items.length) return null;
    const ticked = new Set(f[field].map(String));
    const words = (facetSearch[key] || '').toLowerCase().split(/\s+/).filter(Boolean);
    const hit = (c) => words.every((w) => `${c.label} ${c.short || ''}`.toLowerCase().includes(w));
    const found = items.filter(hit);
    const open = expanded.has(key) || words.length;
    const shownItems = open
      ? found : found.filter((c, i) => i < SHOWN_CHOICES || ticked.has(c.value));
    const search = items.length > 8 ? el('input', {
      type: 'search', class: 'sp-facet-search', placeholder: `Search ${plural(title.toLowerCase())}`, 'aria-label': `Search the ${title.toLowerCase()} choices`, value: facetSearch[key] || '',
    }) : null;
    search?.addEventListener('input', () => {
      facetSearch[key] = search.value;
      drawFacets();
      const again = box.querySelector(`[data-facet="${key}"] .sp-facet-search`);
      again?.focus();
      again?.setSelectionRange(search.value.length, search.value.length);
    });
    return el(
      'section',
      { class: 'sp-facet', 'data-facet': key },
      el('h3', {}, title),
      search,
      ...shownItems.map((c) => el(
        'label',
        { class: 'sp-choice' },
        el('input', {
          type: 'checkbox',
          value: c.value,
          checked: ticked.has(c.value),
          onchange: (e) => {
            const now = getFilters()[field].map(String).filter((v) => v !== c.value);
            setFilters({ [field]: (e.target.checked ? [...now, c.value] : now).map(toValue) });
            filtersChanged({ keep: 'lists' });
          },
        }),
        c.dot ? tagDot(c.dot) : null,
        el('span', { class: 'sp-choice-name' }, c.label),
        el('em', {}, String(c.n)),
      )),
      words.length && !found.length ? el('p', { class: 'rs-muted' }, 'Nothing matches.') : null,
      !words.length && found.length > SHOWN_CHOICES ? el('button', {
        type: 'button',
        class: 'sp-link sp-more',
        onclick: () => {
          if (expanded.has(key)) expanded.delete(key);
          else expanded.add(key);
          drawFacets();
        },
      }, expanded.has(key) ? 'Show fewer' : `Show all ${found.length}`) : null,
    );
  };
  const toggle = (title, checked, onchange, hint) => el(
    'section',
    { class: 'sp-facet sp-facet-switch' },
    el('label', { class: 'sp-choice' }, el('input', { type: 'checkbox', checked, onchange }), el('span', { class: 'sp-choice-name' }, title), hint ? el('em', {}, hint) : null),
  );
  const checklist = el(
    'section',
    { class: 'sp-facet', 'data-facet': 'checks' },
    el('h3', {}, 'QA checklist'),
    checkFilter(f, (change) => {
      setFilters(change);
      filtersChanged({ keep: 'lists' });
    }, (c) => all.filter((p) => !p.checks?.[c]).length, 'sp'),
  );
  const newCount = all.filter((p) => p.isNew).length;
  // (19 Dec 2026: the same order as the Compact style, then the switches)
  box.replaceChildren(...[
    list('batch', 'Batch'),
    list('tag', 'Tag'),
    list('group', 'Group'),
    list('owner', 'Owner'),
    checklist,
    list('template', 'Template'),
    list('area', 'Area'),
    toggle('Only representative pages', f.reps, (e) => {
      setFilters({ reps: e.target.checked });
      filtersChanged({ keep: 'lists' });
    }, 'one per group'),
    toggle('New since my last visit', $('.st-new').checked, (e) => {
      $('.st-new').checked = e.target.checked;
      filtersChanged({ keep: 'lists' });
    }, String(newCount)),
  ].filter(Boolean));
}

/** how many filters are on (the panel's Filters tab says it) */
const filtersOn = () => filtersSet() + ($('.st-new').checked ? 1 : 0);

/**
 * the filter fields from the shared filters (after a change here, in the tool or Clear all);
 * keep 'lists': the lists keep their place (a tick there changed it)
 */
function showFilters({ fromElsewhere = false, keep = null } = {}) {
  const f = getFilters();
  // (not while typing in it here; always when the tool changed it)
  if (fromElsewhere || document.activeElement !== $('.st-search')) $('.st-search').value = f.search;
  Object.entries(MULTI)
    .forEach(([key, [, list]]) => multis[key]?.update({ picked: f[list].map(String) }));
  $('.st-reps').checked = f.reps;
  drawCheckFilter(f);
  if (keep !== 'lists') drawFacets(f);
  const n = filtersOn();
  $('.sp-filter-n').hidden = !n;
  $('.sp-filter-n').textContent = String(n);
}

/** the shared filters from the fields (the states: the tiles; the lists: their own) */
function takeFilters() {
  setFilters({
    search: $('.st-search').value,
    reps: $('.st-reps').checked,
  });
}

function label(state) {
  return STATES[state][me.role === 'aoe' ? 'aoe' : 'reviewer'];
}

function filtered() {
  const f = getFilters();
  const onlyNew = $('.st-new').checked;
  return all.filter((p) => matches(p, p, f) && (!onlyNew || p.isNew));
}

function sorted(list) {
  return sortPages(list, getFilters().order, me.role);
}

function tiles() {
  const count = (s) => all.filter((p) => p.state === s).length;
  // (Not published yet: only when there are such pages, the AOE team's lists)
  const rank = ORDER[me.role === 'aoe' ? 'aoe' : 'reviewer'].filter((s) => s !== 'unpublished' || count(s));
  $('.st-tiles').replaceChildren(...rank.map((s) => el('button', {
    type: 'button',
    class: `st-tile st-${s}${picked.has(s) ? ' st-picked' : ''}`,
    'aria-pressed': String(picked.has(s)),
    onclick: () => {
      const states = getFilters().states.filter((x) => x !== s);
      setFilters({ states: picked.has(s) ? states : [...states, s] });
      filtersChanged();
    },
  }, el('b', {}, String(count(s))), el('span', {}, label(s)))));
}

/** the group mark's explanation */
function repTitle(p) {
  if (p.representative) return 'The representative page of its group (chosen): approving it approves the whole group';
  if (p.representativeAuto) return 'The first page of its group: its representative while none is chosen (approving it approves the whole group)';
  return '';
}

/** approved: by whom and when, or with its group (approving its representative approves it) */
function approvedText(p) {
  if (p.approved) return `${p.approved.by} · ${when(p.approved.at)}`;
  if (!p.groupApproved) return '';
  const g = p.groupApproved;
  return el('span', { class: 'st-group-ok', title: `Approved with its group: its representative ${g.page} was approved` }, `With its group · ${g.by} · ${when(g.at)}`);
}

/** Manage's tab says how many things the migration scope has to look at (the AOE team's) */
function drawManageCount() {
  const m = /· (\d+) to look at/.exec($('.st-scope-sum').textContent || '');
  const n = me.role === 'aoe' && !$('.st-scope').hidden && m ? Number(m[1]) : 0;
  $('.sp-manage-n').hidden = !n;
  $('.sp-manage-n').textContent = String(n);
}

/** the migration scope's facts for the AOE team: counts and what to look at */
function drawScope() {
  const box = $('.st-scope');
  const f = scopeFacts();
  box.hidden = me.role !== 'aoe' || !f;
  if (box.hidden) return;
  const published = all.filter((p) => p.published).length;
  const { waiting = [], lastRun, health } = f.capture || {};
  const ch = f.changes || { redirects: [], unreachable: [] };
  const toCorrect = waiting.filter((w) => w.problem);
  const issues = f.notInScope.length + f.problems.length + toCorrect.length
    + ch.redirects.length + ch.unreachable.length + (health && !health.ok ? 1 : 0);
  box.open = box.open || issues > 0;
  const list = (title, items, row) => (items.length ? [el('h3', {}, `${title} (${items.length})`), el('ul', { class: 'st-scope-list' }, ...items.slice(0, 200).map((i) => el('li', {}, row(i))))] : []);
  $('.st-scope-sum').textContent = `Migration scope: ${all.length} pages, ${published} published${issues ? ` · ${issues} to look at` : ''}`;
  $('.st-scope-body').replaceChildren(
    el('p', { class: 'rs-muted' }, 'The scope is the table review/migration-scope in Document Authoring (source, eds, template; preview it after a change). Reviewers see the published pages of the scope; a page joins when it is published, and the backend takes its first source shot within 15 minutes.'),
    // (the site login keeps the backend from reading the table: its copy, which this page hands
    // over whenever an AOE member opens it)
    ...(f.scopeCopy?.used ? [el('p', { class: 'rs-muted' }, `The backend can't read the table behind the site login, so it uses its copy of ${when(f.scopeCopy.at)}. Opening this page as the AOE team updates that copy when the table has changed.`)] : []),
    ...list('Published, not in the scope table', f.notInScope, (i) => [el('a', { href: `./index.html?page=${encodeURIComponent(i.path)}`, target: '_blank', rel: 'noopener' }, i.path), ` ${i.title}`]),
    ...list('Rows of the scope table to correct', f.problems, (i) => `Row ${i.row}: ${i.eds || ''} ${i.source || ''}: ${i.detail}`),
    ...list('No first shot possible (the source redirects or fails)', toCorrect, (i) => [el('b', {}, i.path), ` ${i.source}: ${i.problem.reason} (${when(i.problem.at)})`]),
    ...list('Sources that redirect (daily change check)', ch.redirects, (i) => [el('b', {}, i.path), ` ${i.source} → ${i.to} (since ${i.since})`]),
    ...list('Sources not reachable (daily change check)', ch.unreachable, (i) => [el('b', {}, i.path), ` ${i.source}: ${i.reason} (since ${i.since})`]),
    ...list('Waiting for their first shot', waiting.filter((w) => !w.problem), (i) => `${i.path} (published, seen ${when(i.since)})`),
    el('p', { class: 'rs-muted' }, [
      lastRun ? `Last capture ${when(lastRun.at)}: ${lastRun.done.length} shot${lastRun.done.length === 1 ? '' : 's'}, ${lastRun.failed.length} failed${lastRun.waiting ? `, ${lastRun.waiting} for the next run` : ''}.` : 'No capture run yet.',
      health ? ` Browser check ${when(health.at)}: ${health.ok ? 'working' : `NOT WORKING (${health.detail})`}.` : '',
    ].join('')),
  );
}

function threadsText(t) {
  if (!t) return '';
  return [t.open && `${t.open} open`, t.done && `${t.done} done`].filter(Boolean).join(' · ');
}

/** a page's Tags cell: its dots, a click opens the 8 colours to tick */
function tagsCell(p) {
  const btn = el('button', {
    type: 'button', class: 'ui-tags-btn', 'aria-haspopup': 'menu', 'aria-expanded': 'false', title: 'Tags: click to tick colours on or off',
  }, tagDots(p.tags));
  btn.addEventListener('click', () => openTagMenu(btn, p.tags || [], (c, on) => tagPages([p.path], c, on, { quiet: true })));
  return btn;
}

/** the Tags box: the 8 colours, each with its name (both sides write it) and its pages */
function drawTags() {
  const count = (c) => all.filter((p) => p.tags?.includes(c)).length;
  const tagged = all.filter((p) => p.tags?.length).length;
  $('.st-tags-sum').textContent = `Tag names${tagged ? ` · ${tagged} page${tagged === 1 ? '' : 's'} tagged` : ''}`;
  // (not while someone types a name in it)
  if ($('.st-tags-body').contains(document.activeElement)) return;
  $('.st-tags-body').replaceChildren(...TAG_COLOURS.map((c) => {
    const input = el('input', {
      type: 'text', class: 'st-tag-name', maxlength: '40', value: tagName(c), placeholder: `${tagLabel(c)}: no name yet`, 'aria-label': `Name of the ${c} tag`,
    });
    const said = el('span', { class: 'st-tag-said', 'aria-live': 'polite' });
    const save = async () => {
      if (input.value.trim() === tagName(c)) return;
      said.textContent = 'Saving…';
      const r = await saveTagName(c, input.value);
      said.textContent = r.ok ? 'Saved' : `Not saved: ${r.error}`;
      if (r.ok) hooks.draw();
    };
    input.addEventListener('change', save);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') input.blur();
    });
    const n = count(c);
    return el(
      'div',
      { class: 'st-tag-row' },
      tagDot(c),
      input,
      el('button', {
        type: 'button',
        class: 'rs-btn st-tag-count',
        title: 'Show only these pages (the Tag filter)',
        ...(n ? {} : { disabled: '' }),
        onclick: () => {
          setFilters({ tags: [c] });
          filtersChanged();
        },
      }, `${n} page${n === 1 ? '' : 's'}`),
      said,
    );
  }));
}

/*
 * The list's columns (7 Dec 2026): each with its label, its width (dragged at the header's right
 * edge, kept in this browser), its cell and its order (a click on the header: A–Z, again Z–A,
 * kept in this browser; the Order filter takes over again when chosen). The table scrolls
 * sideways in its box, its header row staying in view. Page: by path, as the customer reads
 * the pages.
 */
const COLS_KEY = storageKey('status-columns');
function colPrefs() {
  try {
    const v = JSON.parse(window.localStorage.getItem(COLS_KEY)) || {};
    return {
      widths: v.widths && typeof v.widths === 'object' ? v.widths : {},
      sort: v.sort?.key ? v.sort : null,
      // (the columns hidden with ⚙, 18 Dec 2026; every column shows at first)
      hidden: Array.isArray(v.hidden) ? v.hidden : [],
    };
  } catch (e) {
    return { widths: {}, sort: null, hidden: [] };
  }
}
function saveColPrefs(change) {
  window.localStorage.setItem(COLS_KEY, JSON.stringify({ ...colPrefs(), ...change }));
}
const byText = (f) => (a, b) => String(f(a) || '').localeCompare(String(f(b) || ''), undefined, { numeric: true });
const byNumber = (f) => (a, b) => (f(a) ?? Infinity) - (f(b) ?? Infinity);
const tagRank = (p) => (p.tags?.length ? TAG_COLOURS.indexOf(p.tags[0]) : null);
const checksDone = (p) => CHECK_CATEGORIES.filter((c) => p.checks?.[c]).length;

/** a page's QA checklist in the table: how many checked, a square per category (who, when) */
function checksCell(p) {
  const done = checksDone(p);
  return el(
    'span',
    { class: `st-checks${done === CHECK_CATEGORIES.length ? ' st-checks-all' : ''}`, title: CHECK_CATEGORIES.map((c) => `${checkLabel(c)}: ${p.checks?.[c] ? `checked by ${p.checks[c].by || 'someone'}${p.checks[c].at ? `, ${new Date(p.checks[c].at).toLocaleDateString()}` : ''}` : 'not checked yet'}`).join('\n') },
    el('span', { class: 'st-checks-n' }, `${done}/${CHECK_CATEGORIES.length}`),
    el('span', { class: 'st-checks-squares', 'aria-hidden': 'true' }, ...CHECK_CATEGORIES.map((c) => el('span', { class: `st-checks-sq${p.checks?.[c] ? ' st-checks-sq-on' : ''}` }))),
  );
}

function columnsFor(aoe, templates) {
  const rank = ORDER[aoe ? 'aoe' : 'reviewer'];
  return [
    {
      key: 'state', label: 'Status', width: 200, sort: byNumber((p) => rank.indexOf(p.state)), cell: (p) => el('span', { class: `st-chip st-${p.state}` }, label(p.state)),
    },
    {
      key: 'page',
      label: 'Page',
      width: 360,
      sort: byText((p) => p.path),
      cell: (p) => [
        el('a', { href: `./index.html?page=${encodeURIComponent(p.path)}`, target: '_blank', rel: 'noopener' }, p.title),
        el('br'),
        el('small', { class: 'rs-muted' }, p.path),
        // (the AOE team's: open the page's document to edit)
        aoe && editUrl(p.path) ? [' ', el('a', {
          class: 'st-edit', href: editUrl(p.path), target: '_blank', rel: 'noopener', title: 'Open the page in Document Authoring to edit it',
        }, 'Edit in DA')] : null,
      ],
    },
    {
      key: 'tags', label: 'Tags', width: 110, sort: byNumber(tagRank), cell: (p) => tagsCell(p),
    },
    {
      // (the QA checklist, 14 Dec 2026: ticked on the review page)
      key: 'checks', label: 'QA checklist', width: 130, sort: byNumber((p) => checksDone(p)), cell: (p) => checksCell(p),
    },
    {
      key: 'org',
      label: 'Batch / group',
      width: 230,
      sort: (a, b) => byNumber((p) => p.batch)(a, b) || byText((p) => p.group)(a, b),
      cell: (p) => (editing === p.path ? orgEditor(p) : [
        orgLabel(p) ? el('span', { class: `st-batch-tag${p.representative || p.representativeAuto ? ' st-rep' : ''}`, title: repTitle(p) }, orgLabel(p)) : '',
        el('button', {
          type: 'button',
          class: 'st-ed-open',
          title: aoe ? 'Change the batch, the group or the representative of this page' : 'Change the group or the representative of this page',
          onclick: () => {
            editing = p.path;
            hooks.draw();
          },
        }, 'Edit'),
      ]),
    },
    {
      key: 'owners',
      label: 'Owners',
      width: 210,
      sort: byText((p) => nameOf(p.owners?.aoe) || nameOf(p.owners?.reviewer) || '~'),
      cell: (p) => (editingOwners === p.path ? ownersEditor(p) : [
        ...['aoe', 'reviewer'].filter((s) => p.owners?.[s]).map((s) => el('div', { class: `st-owner-line${p.owners[s] === myRef() ? ' st-owner-me' : ''}` }, `${SIDES[s]}: `, el('b', {}, nameOf(p.owners[s])))),
        p.owners?.aoe || p.owners?.reviewer ? null : el('span', { class: 'rs-muted' }, 'None '),
        el('button', {
          type: 'button',
          class: 'st-owners-open',
          title: aoe ? 'Choose who owns this page for each team' : 'Choose who owns this page for the reviewers',
          onclick: () => {
            editingOwners = p.path;
            hooks.draw();
          },
        }, 'Assign'),
      ]),
    },
    {
      key: 'area', label: 'Area', width: 130, sort: byText((p) => areaLabel(p.unit || '')), cell: (p) => areaLabel(p.unit || ''),
    },
    templates ? {
      key: 'template', label: 'Template', width: 160, sort: byText((p) => p.template), cell: (p) => p.template,
    } : null,
    {
      key: 'threads', label: 'Chats', width: 120, sort: byNumber((p) => -((p.threads?.open || 0) * 1000 + (p.threads?.done || 0))), cell: (p) => threadsText(p.threads),
    },
    REVIEW.design ? {
      key: 'design', label: 'Design choices', width: 120, sort: byNumber((p) => -(p.choices || 0)), cell: (p) => (p.choices ? String(p.choices) : ''),
    } : null,
    {
      key: 'approved', label: 'Approved', width: 200, sort: byText((p) => p.approved?.at || p.groupApproved?.at || '~'), cell: (p) => approvedText(p),
    },
    {
      key: 'last',
      label: 'Latest activity',
      width: 220,
      sort: byText((p) => p.last?.at || ''),
      cell: (p) => (p.last ? [`${p.last.by}${p.last.role === 'aoe' ? ' (AOE)' : ''} · ${when(p.last.at)}`, p.isNew ? el('span', { class: 'st-new-badge' }, 'new') : null] : ''),
    },
  ].filter(Boolean);
}

/** the list in its order: a column's (clicked on its header), else the Order filter's */
function inOrder(list, columns) {
  const { sort } = colPrefs();
  const col = sort && columns.find((c) => c.key === sort.key);
  if (!col) return sorted(list);
  const dir = sort.dir === 'desc' ? -1 : 1;
  return [...list].sort((a, b) => dir * col.sort(a, b) || byText((p) => p.path)(a, b));
}

/** a header cell: its label (a button that orders by it) and the edge that resizes it */
function headCell(col, sort, colEl) {
  const active = sort?.key === col.key;
  const down = active && sort.dir === 'desc';
  let arrow = '';
  let said = '';
  let ariaSort = 'none';
  if (active) {
    arrow = down ? ' ▼' : ' ▲';
    said = down ? ', now Z to A' : ', now A to Z';
    ariaSort = down ? 'descending' : 'ascending';
  }
  const btn = el('button', {
    type: 'button',
    class: `st-sort${active ? ' st-sort-on' : ''}`,
    title: col.key === 'page' ? 'Order by the page path (again: the other way)' : `Order by ${col.label.toLowerCase()} (again: the other way)`,
    'aria-label': `Order by ${col.label}${said}`,
    onclick: () => {
      saveColPrefs({ sort: { key: col.key, dir: active && !down ? 'desc' : 'asc' } });
      hooks.draw();
    },
  }, col.label, el('span', { class: 'st-sort-arrow', 'aria-hidden': 'true' }, arrow));
  const grip = el('span', { class: 'st-resize', title: 'Drag to resize this column (double-click: its default width)', 'aria-hidden': 'true' });
  // (measured on the header cell: a <col> reports no width of its own)
  const th = el('th', { class: `st-col-${col.key}`, 'aria-sort': ariaSort });
  grip.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const x0 = e.clientX;
    const w0 = th.getBoundingClientRect().width;
    const table = th.closest('table');
    const t0 = table.getBoundingClientRect().width;
    let w = Math.round(w0);
    grip.setPointerCapture(e.pointerId);
    const move = (ev) => {
      w = Math.max(60, Math.round(w0 + ev.clientX - x0));
      colEl.style.width = `${w}px`;
      table.style.width = `${Math.round(t0 - w0 + w)}px`;
    };
    const up = () => {
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', up);
      saveColPrefs({ widths: { ...colPrefs().widths, [col.key]: w } });
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up);
  });
  grip.addEventListener('dblclick', () => {
    const { widths } = colPrefs();
    delete widths[col.key];
    saveColPrefs({ widths });
    hooks.draw();
  });
  th.append(btn, grip);
  return th;
}

// (the table's first column: ⚙ Columns, select all, ⇅ Sort)
const TICK_W = 104;

/** a small menu under its button (⚙, ⇅): one at a time, closed by Esc or a click away */
let pop = null;
function closePop() {
  pop?.box.remove();
  pop?.button.setAttribute('aria-expanded', 'false');
  pop = null;
}
// (under its button, also when the page or the table scrolls)
function placePop() {
  if (!pop) return;
  const r = pop.button.getBoundingClientRect();
  pop.box.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - pop.box.offsetWidth - 8))}px`;
  pop.box.style.top = `${r.bottom + 6}px`;
}
function openPop(button, content) {
  const again = pop?.button === button;
  closePop();
  if (again) return;
  const box = el('div', { class: 'sp-pop', role: 'dialog' }, ...content);
  document.body.append(box);
  pop = { box, button, content };
  placePop();
  button.setAttribute('aria-expanded', 'true');
}
document.addEventListener('click', (e) => {
  if (pop && !pop.box.contains(e.target) && !pop.button.contains(e.target)) closePop();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && pop) {
    const { button } = pop;
    closePop();
    button.focus();
  }
});
window.addEventListener('scroll', placePop, { passive: true });

/** ⚙: which columns show (all at first; Status and Page always) */
function columnsButton(every) {
  const b = el('button', {
    type: 'button', class: 'sp-icon sp-cols', title: 'Columns: choose which ones show', 'aria-label': 'Columns', 'aria-haspopup': 'dialog', 'aria-expanded': 'false',
  }, '⚙');
  const { hidden } = colPrefs();
  if (hidden.length) b.classList.add('sp-icon-set');
  b.addEventListener('click', () => openPop(b, [
    el('b', {}, 'Columns'),
    ...every.map((c) => el('label', { class: `sp-pop-row${['state', 'page'].includes(c.key) ? ' sp-locked' : ''}` }, el('input', {
      type: 'checkbox',
      checked: !colPrefs().hidden.includes(c.key),
      disabled: ['state', 'page'].includes(c.key),
      onchange: (e) => {
        const now = colPrefs().hidden.filter((k) => k !== c.key);
        saveColPrefs({ hidden: e.target.checked ? now : [...now, c.key] });
        hooks.draw();
      },
    }), c.label)),
    el('small', { class: 'rs-muted' }, 'Drag a heading\'s right edge to make a column wider; the table scrolls sideways.'),
    el('button', {
      type: 'button',
      class: 'sp-link',
      onclick: () => {
        saveColPrefs({ hidden: [] });
        closePop();
        hooks.draw();
      },
    }, 'Show every column again'),
  ]));
  return b;
}

/** ⇅: the list's order (a column's heading sorts by it too) */
const SORTS = [['waiting', 'My team\'s turn first', 'the usual'], ['recent', 'Latest activity first', ''], ['path', 'Page path, A–Z', '']];
function sortButton() {
  const { order } = getFilters();
  const col = colPrefs().sort;
  const b = el('button', {
    type: 'button',
    class: 'sp-icon sp-sort',
    title: `Sort: ${col ? 'by a column' : SORTS.find(([v]) => v === order)?.[1] || ''}`,
    'aria-label': 'Sort',
    'aria-haspopup': 'dialog',
    'aria-expanded': 'false',
    'data-order': col ? `column:${col.key}` : order,
  }, '⇅');
  if (order !== 'waiting' || col) b.classList.add('sp-icon-set');
  b.addEventListener('click', () => openPop(b, [
    el('b', {}, 'Sort the list'),
    col ? el('p', { class: 'rs-muted' }, 'Sorted by a column now (its heading): choose a sort here to go back.') : null,
    ...SORTS.map(([v, text, hint]) => el('label', { class: 'sp-pop-row' }, el('input', {
      type: 'radio',
      name: 'sp-sort',
      value: v,
      checked: !col && order === v,
      onchange: () => {
        saveColPrefs({ sort: null });
        setFilters({ order: v });
        saveView();
        views?.changed();
        closePop();
        hooks.draw();
      },
    }), text, hint ? el('small', { class: 'rs-muted' }, ` (${hint})`) : null)),
    el('small', { class: 'rs-muted' }, 'Or click a column\'s heading to sort by it (again: the other way).'),
  ].filter(Boolean)));
  return b;
}

/** what the list shows, said once: the count, each filter on as a chip (× off), Clear all */
function drawSummary(list) {
  const f = getFilters();
  const onlyNew = $('.st-new').checked;
  const names = (key, values) => values.map((v) => {
    const c = (choices[key] || []).find((x) => String(x.value) === String(v));
    return c ? (c.short || c.label) : String(v);
  }).join(', ');
  const off = (change) => () => {
    if (change === 'new') $('.st-new').checked = false;
    else setFilters(change);
    filtersChanged();
  };
  const chips = [
    f.search.trim() && [`"${f.search.trim()}"`, { search: '' }],
    f.states.length && [`Status: ${f.states.map(label).join(', ')}`, { states: [] }],
    f.templates.length && [`Template: ${f.templates.join(', ')}`, { templates: [] }],
    f.areas.length && [`Area: ${f.areas.map(areaLabel).join(', ')}`, { areas: [] }],
    f.checks.length && [`QA checklist: ${checkFilterWords(f)}`, { checks: [] }],
    f.tags.length && [`Tag: ${names('tag', f.tags)}`, { tags: [] }],
    f.owners.length && [`Owner: ${names('owner', f.owners)}`, { owners: [] }],
    f.groups.length && [`Group: ${names('group', f.groups)}`, { groups: [] }],
    f.reps && ['Only representative pages', { reps: false }],
    f.batches.length && [`Batch: ${names('batch', f.batches)}`, { batches: [] }],
    onlyNew && ['New since my last visit', 'new'],
  ].filter(Boolean);
  const news = all.filter((p) => p.isNew).length;
  $('.st-count').replaceChildren(el('b', {}, String(list.length)), ` of ${all.length} pages`, news && !onlyNew ? el('span', { class: 'rs-muted' }, ` · ${news} with news since your last visit`) : '');
  $('.sp-chips').replaceChildren(...chips.map(([text, change]) => el(
    'span',
    { class: 'sp-chip' },
    text,
    el('button', {
      type: 'button', class: 'sp-chip-x', 'aria-label': `Remove the filter ${text}`, title: 'Remove this filter', onclick: off(change),
    }, '×'),
  )));
  $('.st-clear').hidden = !chips.length;
  $('.st-clear').disabled = !chips.length;
  $('.sp-clear-all').disabled = !chips.length;
}

function draw() {
  tiles();
  // (template and design choices: only where the pages have them)
  const templates = all.some((p) => p.template);
  const aoe = me.role === 'aoe';
  const every = columnsFor(aoe, templates);
  const { hidden } = colPrefs();
  const columns = every.filter((c) => !hidden.includes(c.key) || ['state', 'page'].includes(c.key));
  const list = inOrder(filtered(), every);
  drawSummary(list);
  const visible = list.slice(0, shown);
  listed = list;
  // (a tick per page, and one for every page the filters show: both sides, 30 Nov 2026)
  const ticked = list.filter((p) => selected.has(p.path)).length;
  const tickAll = el('input', {
    type: 'checkbox',
    'aria-label': `Select every page the filters show (${list.length})`,
    title: `Every page the filters show (${list.length})`,
    ...(list.length && ticked === list.length ? { checked: '' } : {}),
    onchange: (e) => {
      list.forEach((p) => (e.target.checked ? selected.add(p.path) : selected.delete(p.path)));
      hooks.draw();
    },
  });
  tickAll.indeterminate = ticked > 0 && ticked < list.length;
  const rows = visible.map((p) => el(
    'tr',
    { class: `${p.isNew ? 'st-row-new' : ''}${selected.has(p.path) ? ' st-row-picked' : ''}` },
    el('td', { class: 'st-col-tick' }, el('input', {
      type: 'checkbox',
      'aria-label': `Select ${p.title}`,
      ...(selected.has(p.path) ? { checked: '' } : {}),
      onchange: (e) => {
        if (e.target.checked) selected.add(p.path);
        else selected.delete(p.path);
        hooks.draw();
      },
    })),
    // (a cell's parts may be nested lists)
    ...columns.map((c) => el('td', { class: `st-col-${c.key}` }, ...[c.cell(p)].flat(3))),
  ));
  drawBulk();
  drawGroups();
  drawTags();
  {
    // (the head always, ⚙ and ⇅ with it; no row: "No pages match.")
    const { widths, sort } = colPrefs();
    const cols = [el('col', { class: 'st-col-tick', style: `width: ${TICK_W}px` }),
      ...columns.map((c) => el('col', { style: `width: ${widths[c.key] || c.width}px` }))];
    const total = TICK_W + columns.reduce((sum, c) => sum + (widths[c.key] || c.width), 0);
    // (the scroll box keeps its place when the list is drawn again)
    const box = $('.st-table');
    const { scrollLeft, scrollTop } = box;
    // (Show more: at the end of the list, in its scroll box)
    const more = $('.st-more');
    box.replaceChildren(el(
      'table',
      { class: 'st-list', style: `width: ${total}px` },
      el('colgroup', {}, ...cols),
      el('thead', {}, el('tr', {}, el('th', { class: 'st-col-tick' }, el('span', { class: 'sp-headtools' }, columnsButton(every), tickAll, sortButton())), ...columns.map((c, i) => headCell(c, sort, cols[i + 1])))),
      el('tbody', {}, ...(rows.length ? rows : [el('tr', { class: 'st-none-row' }, el('td', { colspan: String(columns.length + 1), class: 'rs-none' }, 'No pages match.'))])),
    ), more);
    Object.assign(box, { scrollLeft, scrollTop });
  }
  $('.st-more').hidden = list.length <= shown;
  $('.st-more').textContent = `Show more (${Math.max(0, list.length - shown)} more)`;
}

hooks.draw = draw;
hooks.show = showFilters;

// the pages of the review, kept between loads (they change only with the scope or publishing)
let pagesKept = null;

/**
 * reads the review's state (and the pages); quick: the pages kept (after organising);
 * rebuild: the backend builds its summary again from every entry (Refresh)
 */
let bar = null;
// (the AOE team hands the scope table to the backend once per visit, when its copy differs)
let scopeHanded = false;
async function load({ quick = false, rebuild = false, quiet = false } = {}) {
  // (quiet: the 15-second refresh, live.js: no "Loading…" in between)
  if (!quiet) $('.rs-updated').textContent = 'Loading…';
  // (the AOE team: every page of the migration scope; reviewers: the published ones)
  const [{ status, body }, pages] = await Promise.all([
    call(`overview${rebuild ? '?rebuild=1' : ''}`),
    quick && pagesKept ? pagesKept : loadPages({ all: true, fresh: rebuild }),
  ]);
  pagesKept = pages;
  if (status !== 200) {
    $('.rs-updated').textContent = body?.error?.message || 'Could not read the review status: open this page with your review link.';
    return;
  }
  me = { name: body.reviewer, role: body.role || 'reviewer' };
  // (the people by name and my own code: the owners, owners.js)
  setPeople(body.people, body.me, me.role);
  groupInfo = body.groups || {};
  setTagNames(body.tagNames);
  groupIds = body.groupIds || [];
  bar?.setRole(me.role, me.name);
  if (me.role === 'aoe' && !scopeHanded) {
    scopeHanded = true;
    handOverScope().then((r) => { if (r?.rows) load({ quiet: true }); });
    // (and every page's publish and preview times, read from Adobe through Sidekick, at most
    // every 10 minutes per browser: the backend gives them to the reviewers; published.js)
    const key = storageKey('times-handed');
    if (Date.now() - Number(window.localStorage.getItem(key) || 0) > 600000) {
      window.localStorage.setItem(key, String(Date.now()));
      // (the review's pages only: the site has many more, e.g. fragments and drafts)
      bulkTimes().then((times) => {
        const review = new Set(all.map((p) => p.path));
        const mine = Object.entries(times || {}).filter(([path]) => review.has(path));
        return handOverTimes(Object.fromEntries(mine));
      }).catch(() => null);
    }
  }
  const states = new Map(body.pages.map((p) => [p.page, p]));
  all = pages.filter((p) => inScope(body.scope, p.path)).map((p) => {
    const s = states.get(p.path) || { state: 'unreviewed' };
    // news: activity by someone else since this viewer's last visit
    const isNew = !!(previousVisit && s.last && s.last.at > previousVisit && s.last.by !== me.name);
    // (a page of the scope that isn't published yet, with no review of its own)
    const state = p.published === false && s.state === 'unreviewed' ? 'unpublished' : s.state;
    return {
      ...p, ...s, state, page: undefined, isNew,
    };
  });
  // the first published page of a group without a chosen representative
  markFirstRepresentatives(all.filter((p) => p.published !== false));
  drawScope();
  // (the choices of the filters, with their pages; the chosen ones: the shared filters)
  choices = filterChoices();
  updateMultis();
  $('.st-reps').checked = getFilters().reps;
  // the views as tabs, once the viewer's side is known (their own turn, Assigned to me)
  if (!views) {
    views = mountViewTabs({ tabs: $('.sp-views'), desc: $('.sp-desc') }, {
      role: () => me.role,
      hasMe: () => !!myRef(),
      // (each person's own views, also when two people use one browser)
      person: () => myRef() || me.name || me.role,
      onlyNew: () => $('.st-new').checked,
      setOnlyNew: (v) => {
        $('.st-new').checked = v;
        saveView();
      },
      applied: () => {
        shown = PAGE_SIZE;
        saveView();
        showFilters();
        draw();
      },
    });
  }
  drawManageCount();
  // pages selected from a pasted list (4 Dec 2026: both sides; before, the AOE team's batches only)
  $('.st-mark').hidden = false;
  $('.st-mark-aoe').hidden = me.role !== 'aoe';
  showFilters();
  $('.rs-updated').textContent = `Last read ${when(body.at)}`;
  draw();
  window.localStorage.setItem(VISIT_KEY, body.at);
}

hooks.load = load;

/**
 * the panel on the right (18 Dec 2026, like the review page's): Filters or Manage (a click on
 * the open tab folds the panel away), the filters as Lists or Compact (both kept in this
 * browser, to compare), its width dragged at its left edge (double-click: the usual width);
 * the views' description folds away once the list is scrolled
 */
const PANEL_KEY = storageKey('status-panel');
function panelPrefs() {
  try {
    return JSON.parse(window.localStorage.getItem(PANEL_KEY)) || {};
  } catch (e) {
    return {};
  }
}
const savePanel = (change) => window.localStorage
  .setItem(PANEL_KEY, JSON.stringify({ ...panelPrefs(), ...change }));
function setUpPanel() {
  const panel = $('.sp-panel');
  const show = (tab, folded) => {
    panel.classList.toggle('sp-folded', !!folded);
    document.body.classList.toggle('sp-panel-folded', !!folded);
    document.querySelectorAll('.sp-vtab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab && !folded)));
    document.querySelectorAll('.sp-body').forEach((b) => { b.hidden = b.dataset.body !== tab; });
    savePanel({ tab, folded: !!folded });
  };
  const prefs = panelPrefs();
  show(prefs.tab === 'manage' ? 'manage' : 'filters', prefs.folded);
  document.querySelectorAll('.sp-vtab').forEach((b) => b.addEventListener('click', () => {
    const now = panelPrefs();
    const open = !panel.classList.contains('sp-folded') && now.tab === b.dataset.tab;
    show(b.dataset.tab, open);
  }));
  const style = (which) => {
    document.querySelectorAll('.sp-style button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.style === which)));
    document.querySelectorAll('[data-style-body]').forEach((b) => { b.hidden = b.dataset.styleBody !== which; });
    savePanel({ style: which });
  };
  style(prefs.style === 'compact' ? 'compact' : 'lists');
  // (Compact: one dropdown open at a time, the QA checklist's too; a click elsewhere closes it)
  const compact = $('.sp-compact');
  compact.addEventListener('toggle', (e) => {
    if (!e.target.open) return;
    compact.querySelectorAll('details[open]').forEach((d) => {
      if (d !== e.target && !d.contains(e.target)) d.open = false;
    });
  }, true);
  document.addEventListener('click', (e) => {
    const box = $('.st-checks-box');
    if (box.open && !box.contains(e.target)) box.open = false;
  });
  document.querySelectorAll('.sp-style button').forEach((b) => b.addEventListener('click', () => style(b.dataset.style)));
  if (prefs.width) panel.style.setProperty('--panel-w', `${prefs.width}px`);
  const grip = $('.sp-resize');
  grip.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    grip.setPointerCapture(e.pointerId);
    grip.classList.add('sp-dragging');
    const x0 = e.clientX;
    const w0 = panel.querySelector('.sp-body:not([hidden])').getBoundingClientRect().width;
    let w = w0;
    const move = (m) => {
      w = Math.round(Math.min(560, Math.max(240, w0 + (x0 - m.clientX))));
      panel.style.setProperty('--panel-w', `${w}px`);
    };
    const up = () => {
      grip.classList.remove('sp-dragging');
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', up);
      savePanel({ width: w });
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up);
  });
  grip.addEventListener('dblclick', () => {
    panel.style.removeProperty('--panel-w');
    savePanel({ width: null });
  });
  // (19 Dec 2026: the status tiles and the description fold away while the list is scrolled,
  // back at its top; the list alone: the page itself doesn't scroll, nor does the panel move it)
  const fold = () => {
    const top = $('.st-table').scrollTop;
    const on = document.body.classList.contains('sp-scrolled');
    if (!on && top > 40) document.body.classList.add('sp-scrolled');
    else if (on && top <= 0) document.body.classList.remove('sp-scrolled');
  };
  $('.st-table').addEventListener('scroll', fold, { passive: true });
}

async function start() {
  if (!PREVIEW) {
    $('.rs-blocked').hidden = false;
    return;
  }
  // the invitation is kept in the browser, not in the address bar
  inviteToken();
  if (new URLSearchParams(window.location.search).has('invite')) {
    const url = new URL(window.location.href);
    url.searchParams.delete('invite');
    window.history.replaceState(null, '', url);
  }
  document.title = `${REVIEW.title}: status of every page`;
  // (a first visit ever has none: its own time counts from the next load on)
  previousVisit = window.sessionStorage.getItem(TAB_VISIT_KEY)
    || window.localStorage.getItem(VISIT_KEY) || '';
  if (previousVisit) window.sessionStorage.setItem(TAB_VISIT_KEY, previousVisit);
  // the page as it was: only new, the place; the filters and the order are the shared ones
  // (an older visit's own search, template, state, order and tiles: taken over once)
  const view = savedView();
  const older = view.search || view.template || view.state || view.order || view.picked?.length;
  if (!view.shared && older) {
    setFilters({
      search: view.search || '',
      template: view.template || '',
      states: view.picked?.length ? view.picked : [view.state].filter(Boolean),
      ...(view.order ? { order: view.order } : {}),
    });
  }
  saveView({ shared: true });
  $('.st-new').checked = !!view.onlyNew;
  mountMultis();
  showFilters();
  // (Clear all: in the summary under the tabs, and on top of the panel's filters)
  ['.st-clear', '.sp-clear-all'].forEach((sel) => $(sel).addEventListener('click', () => {
    clearFilters();
    $('.st-new').checked = false;
    filtersChanged();
  }));
  // (the tool changed them, in another tab: they are the open view's)
  onFiltersChange(() => filtersChanged({ fromElsewhere: true }));
  setUpPanel();
  const result = (text) => {
    $('.st-mark-result').textContent = text;
  };
  // (why pasted lines were left out)
  const reasons = ({ unpublished, none }) => [
    unpublished.length ? `Not published yet (${unpublished.length}): in the review's scope, but reviewers see published pages only, so ${unpublished.length === 1 ? 'it' : 'they'} can be selected once published:\n${unpublished.join('\n')}` : '',
    none.length ? `Not pages of this review (${none.length}), left out:\n${none.join('\n')}` : '',
  ].filter(Boolean);
  const pasted = () => {
    // (the scope table's pairs first: source path → EDS path)
    const bySource = new Map(all.filter((p) => p.source)
      .map((p) => [new URL(p.source).pathname, p.path]));
    const { found, missing: lines } = pagesOf($('.st-mark-list').value, all.map((p) => p.path), bySource);
    // (lines not found: pages of the scope not published yet, which a reviewer's list leaves out,
    // or no page of this review at all; 4 Dec 2026)
    const waiting = unpublishedPages().filter((p) => !all.some((a) => a.path === p.path));
    const later = pagesOf(lines.join('\n'), waiting.map((p) => p.path), new Map(waiting.filter((p) => p.source)
      .map((p) => [new URL(p.source).pathname, p.path])));
    const missing = { unpublished: later.found, none: later.missing };
    if (!found.length) {
      result(lines.length ? reasons(missing).join('\n\n') : 'Paste the pages first.');
    }
    return { found, missing };
  };
  const report = (lines, missing) => result([...lines, ...reasons(missing)].filter(Boolean).join('\n\n'));
  // (the pasted pages become the selection, whatever was ticked before: the selection bar then
  // groups them, sets their status, owner or representative, or moves them to a batch, with its
  // questions and warnings, 4 Dec 2026)
  $('.st-mark-select').addEventListener('click', () => {
    const { found, missing } = pasted();
    if (!found.length) return;
    selected.clear();
    found.forEach((path) => selected.add(path));
    const inList = new Set(filtered().map((p) => p.path));
    const hidden = found.filter((path) => !inList.has(path)).length;
    const n = `${found.length} page${found.length === 1 ? '' : 's'}`;
    report([
      `${n} selected: choose what to do with ${found.length === 1 ? 'it' : 'them'} in the selection bar.`,
      hidden ? `${hidden} of them ${hidden === 1 ? 'is' : 'are'} hidden by the filters now: Clear all filters to see ${hidden === 1 ? 'it' : 'them'} in the list (the selection keeps ${hidden === 1 ? 'it' : 'them'} either way).` : '',
    ], missing);
    draw();
  });
  $('.st-mark-shown').addEventListener('click', () => {
    // (the source of the scope table: the EDS path doesn't give it back)
    $('.st-mark-list').value = sorted(filtered()).map((p) => p.source || `https://www.stryker.com${p.path}.html`).join('\n');
  });
  ['.st-search', '.st-reps', '.st-new'].forEach((sel) => {
    $(sel).addEventListener(sel === '.st-search' ? 'input' : 'change', () => {
      if (sel !== '.st-new') takeFilters();
      filtersChanged();
    });
  });
  // the scroll position, kept too (put back once the table is there)
  let scrollTimer = 0;
  window.addEventListener('scroll', () => {
    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(() => {
      saveView({ scroll: Math.round(window.scrollY), shown });
    }, 200);
  });
  // (and the list's own scroll box: the place in the table, 18 Dec 2026)
  let tableTimer = 0;
  $('.st-table').addEventListener('scroll', () => {
    window.clearTimeout(tableTimer);
    tableTimer = window.setTimeout(() => saveView({ tableScroll: Math.round($('.st-table').scrollTop), shown }), 200);
  }, { passive: true });
  if (view.shown > PAGE_SIZE) shown = view.shown;
  $('.st-more').addEventListener('click', () => {
    shown += PAGE_SIZE;
    draw();
  });
  bar = mountBar('status', $('.rs-bar'));
  await load();
  if (view.scroll) window.scrollTo(0, view.scroll);
  if (view.tableScroll) $('.st-table').scrollTop = view.tableScroll;
  // kept up to date (live.js), not while a row is being edited or a field of the selection bar
  // or the groups box is in use
  keepFresh(() => {
    const active = document.activeElement;
    const busy = editing !== null || (active && /^(INPUT|SELECT|TEXTAREA)$/.test(active.tagName) && active.closest('.st-bulk, .st-groups, .sp-panel, table'));
    return busy ? null : load({ quick: true, quiet: true });
  });
}

start();
