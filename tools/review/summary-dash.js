/*
 * The summary page's dashboard (2 Dec 2026): what happened since the viewer's last visit (or the
 * last day or week), where the work is (every page's status as the status page counts it, group
 * approvals included), what has waited longest (pages assigned to each side, chats waiting for
 * an answer), and the progress by batch and by template. Tiles and rows open the status page
 * with the matching filters (the filters are shared, batches.js). DOM only (no innerHTML).
 */
import { STATE_ORDER, setFilters, clearFilters } from './batches.js';
import { storageKey } from './config.js';
import {
  threadState, threadKindOf, firstText, opens, isWithdrawn, isOrg,
} from './threads.js';

/** the statuses as the status page names them */
export const STATE_LABELS = {
  'waiting-aoe': 'Assigned to AOE Team',
  'waiting-customer': 'Assigned to Reviewers',
  'in-review': 'In review',
  resolved: 'Resolved',
  approved: 'Approved as is',
  unreviewed: 'Not reviewed yet',
  skipped: 'Skipped: not migrated',
};
// (what a status set in a page's banner did, for the news)
const SET_LABELS = {
  'waiting-aoe': 'assigned to AOE Team',
  'waiting-customer': 'assigned to Reviewers',
  'in-review': 'set to In review',
  approved: 'approved',
  skip: 'skipped',
  '': 'status cleared',
};
const SIDE = { aoe: 'AOE Team', reviewer: 'Reviewers' };
const SHOW = 15;

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  });
  children.flat().filter((c) => c !== null && c !== undefined && c !== false)
    .forEach((c) => e.append(c));
  return e;
}
const json = (v) => {
  try {
    return JSON.parse(v);
  } catch (e) {
    return null;
  }
};
const when = (t) => (t ? new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');
/** how long since a time: "3 d 4 h", "5 h", "12 min" */
export function age(t, now = Date.now()) {
  const min = Math.max(0, Math.round((now - Date.parse(t)) / 60000));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h`;
  return `${Math.floor(h / 24)} d${h % 24 ? ` ${h % 24} h` : ''}`;
}
const toolLink = (page, extra = '') => `./index.html?page=${encodeURIComponent(page)}${extra}`;
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** the status page with these filters (the others off) */
function openStatus(filters) {
  clearFilters();
  setFilters(filters);
  window.location.href = './status.html';
}

/** a table of at most SHOW rows, with "Show all" for the rest */
export function shortTable(head, rows, none = 'Nothing.') {
  if (!rows.length) return el('p', { class: 'rs-none' }, none);
  const body = el('tbody');
  const fill = (n) => body.replaceChildren(...rows.slice(0, n)
    .map((r) => el('tr', {}, ...r.map((c) => el('td', {}, c)))));
  fill(SHOW);
  const more = rows.length > SHOW ? el('button', {
    type: 'button',
    class: 'rs-btn rs-more',
    onclick: (e) => {
      fill(rows.length);
      e.currentTarget.remove();
    },
  }, `Show all ${rows.length}`) : null;
  return el('div', {}, el('table', {}, el('thead', {}, el('tr', {}, ...head.map((h) => el('th', {}, h)))), body), more);
}

/* ---------- the viewer's last visit ---------- */
const VISIT_KEY = storageKey('summary-visit');
// (kept for this tab's reloads and the 15-second refresh: they are no new visit)
const TAB_VISIT_KEY = storageKey('summary-tab-visit');
const PERIOD_KEY = storageKey('summary-period');

/** the previous visit (this tab's, else the browser's; '' the first time) */
export function previousVisit() {
  const before = window.sessionStorage.getItem(TAB_VISIT_KEY) || window.localStorage.getItem(VISIT_KEY) || '';
  if (before) window.sessionStorage.setItem(TAB_VISIT_KEY, before);
  return before;
}
/** this visit, for the next one */
export const markVisit = (at) => window.localStorage.setItem(VISIT_KEY, at);

/* ---------- what happened since ---------- */

/**
 * the news since a time, by page: new QA notes and comments, messages, Done ticks, statuses set
 * (the viewer's own left out) → [{ page, notes, comments, messages, done, states: [label],
 * people: Set, last }], latest first
 */
function newsSince(rows, since, me) {
  const byPage = new Map();
  const at = (page) => {
    if (!byPage.has(page)) {
      byPage.set(page, {
        page, notes: 0, comments: 0, messages: 0, done: 0, states: [], people: new Set(), last: '',
      });
    }
    return byPage.get(page);
  };
  // (a thread's first row: when it was opened)
  const firstOf = new Map();
  rows.forEach((r) => {
    if (r.kind !== 'comment' && r.kind !== 'note') return;
    const key = `${r.page}|${r.item}|${r.kind}`;
    if (!firstOf.has(key) || r.time < firstOf.get(key).time) firstOf.set(key, r);
  });
  const newest = new Map();
  rows.forEach((r) => {
    const key = `${r.page}|${r.item}|${r.kind}`;
    if (!newest.has(key) || r.time > newest.get(key).time) newest.set(key, r);
  });
  rows.forEach((r) => {
    if (r.time <= since || r.reviewer === me || r.page === '*' || isOrg(r)) return;
    const n = at(r.page);
    const key = `${r.page}|${r.item}|${r.kind}`;
    let counted = true;
    if (r.kind === 'note' || r.kind === 'comment') {
      // (opened since: counted once; an edit of an older one is no news)
      if (firstOf.get(key) === r && opens(newest.get(key))) n[`${r.kind}s`] += 1;
      else counted = false;
    } else if (r.kind.startsWith('reply:') && !isWithdrawn(r.value)) n.messages += 1;
    else if (r.kind.startsWith('done:') && json(r.value) === true) n.done += 1;
    else if (r.kind === 'state' && r.item === 'page') {
      const v = json(r.value) ?? '';
      n.states.push(`${SET_LABELS[v] ?? v} by ${r.reviewer}`);
    } else counted = false;
    if (!counted) return;
    n.people.add(r.reviewer);
    if (r.time > n.last) n.last = r.time;
  });
  return [...byPage.values()].filter((n) => n.last).sort((a, b) => (a.last < b.last ? 1 : -1));
}

/** the "Since your last visit" section */
export function drawSince(box, {
  rows, me, title, visit,
}) {
  const period = window.localStorage.getItem(PERIOD_KEY) || 'visit';
  const day = new Date(Date.now() - 86400000).toISOString();
  const week = new Date(Date.now() - 7 * 86400000).toISOString();
  // (the first visit has no last one: the last day)
  const sinceOf = { visit: visit || day, day, week };
  const since = sinceOf[period] || sinceOf.visit;
  const pick = el(
    'select',
    {
      class: 'rs-period',
      'aria-label': 'Since when',
      onchange: (e) => {
        window.localStorage.setItem(PERIOD_KEY, e.target.value);
        drawSince(box, {
          rows, me, title, visit,
        });
      },
    },
    el('option', { value: 'visit' }, visit ? `your last visit (${when(visit)})` : 'the last 24 hours (your first visit)'),
    el('option', { value: 'day' }, 'the last 24 hours'),
    el('option', { value: 'week' }, 'the last 7 days'),
  );
  pick.value = sinceOf[period] ? period : 'visit';
  const news = newsSince(rows, since, me);
  const sum = (k) => news.reduce((a, n) => a + n[k], 0);
  const statesSet = news.reduce((a, n) => a + n.states.length, 0);
  const chips = [
    [sum('notes'), 'new QA note'],
    [sum('comments'), 'new comment'],
    [sum('messages'), 'message'],
    [statesSet, 'status change'],
    [sum('done'), 'chat marked done', 'chats marked done'],
  ].filter(([n]) => n).map(([n, one, many]) => el('span', { class: 'rs-chip' }, plural(n, one, many)));
  const what = (n) => [
    n.notes && plural(n.notes, 'new QA note'),
    n.comments && plural(n.comments, 'new comment'),
    n.messages && plural(n.messages, 'message'),
    n.done && `${plural(n.done, 'chat')} marked done`,
    ...n.states,
  ].filter(Boolean).join(' · ');
  box.replaceChildren(
    el('p', { class: 'rs-since-head' }, 'What others did since ', pick, news.length ? ` on ${plural(news.length, 'page')}:` : ':'),
    chips.length ? el('div', { class: 'rs-chips' }, ...chips) : null,
    shortTable(['Page', 'What happened', 'Who', 'Latest'], news.map((n) => [
      el('a', { href: toolLink(n.page) }, title[n.page] || n.page),
      what(n),
      [...n.people].join(', '),
      when(n.last),
    ]), 'Nothing new.'),
  );
}

/* ---------- where the work is ---------- */

/**
 * every page of the review with its status as the status page counts it (overview: group
 * approvals included); pages without entries: not reviewed yet
 */
export function pageStatuses(pages, overview) {
  const states = new Map((overview?.pages || []).map((p) => [p.page, p]));
  return pages.map((p) => ({ ...p, ...(states.get(p.path) || { state: 'unreviewed' }), path: p.path }));
}
const isApproved = (s) => s.state === 'approved' || s.state === 'resolved';

/** status tiles (each opens the status page on it) and the meter */
export function drawWork(box, { list, role }) {
  const order = STATE_ORDER[role === 'aoe' ? 'aoe' : 'reviewer'].filter((s) => STATE_LABELS[s]);
  const count = (s) => list.filter((p) => p.state === s).length;
  const approved = list.filter(isApproved).length;
  const pct = list.length ? Math.round((approved / list.length) * 100) : 0;
  const byGroup = list.filter((p) => p.groupApproved && p.state === 'approved').length;
  box.replaceChildren(
    el(
      'p',
      { class: 'rs-work-head' },
      el('b', {}, `${approved} of ${list.length} pages approved (${pct}%)`),
      byGroup ? ` · ${byGroup} of them with their group` : '',
    ),
    el('div', { class: 'rs-meter' }, ...order.filter(count).map((s) => el('div', {
      class: `st-${s}`, style: `flex-grow: ${count(s)}`, title: `${STATE_LABELS[s]}: ${count(s)}`,
    }))),
    el('div', { class: 'rs-state-tiles' }, ...order.map((s) => el('button', {
      type: 'button',
      class: `rs-state st-${s}`,
      title: 'Open the status page on these pages',
      onclick: () => openStatus({ states: [s] }),
    }, el('b', {}, String(count(s))), el('span', {}, STATE_LABELS[s])))),
  );
}

/* ---------- what has waited longest ---------- */

/** open chats waiting for an answer: the last message from the other side → { page, item, … } */
function waitingChats(rows) {
  const threads = new Map();
  rows.forEach((r) => {
    const kind = threadKindOf(r.kind);
    if (!kind || r.page === '*') return;
    const key = `${r.page}|${r.item}|${kind}`;
    if (!threads.has(key)) {
      threads.set(key, {
        page: r.page, item: r.item, kind, rows: [],
      });
    }
    threads.get(key).rows.push(r);
  });
  const out = [];
  threads.forEach((t) => {
    const opener = t.rows.filter((r) => r.kind === t.kind)
      .sort((a, b) => (a.time < b.time ? 1 : -1))[0];
    if (!opener || !opens(opener)) return;
    const s = threadState(t.rows);
    if (s.done || !s.last) return;
    const note = t.kind === 'note' ? json(opener.value) || {} : null;
    out.push({
      ...t, last: s.last, waitsFor: s.last.role === 'aoe' ? 'reviewer' : 'aoe', words: firstText(t.rows), note,
    });
  });
  return out.sort((a, b) => (a.last.time < b.last.time ? -1 : 1));
}

/** the "Waiting longest" section: the viewer's side first */
export function drawWaiting(box, {
  list, rows, role, title,
}) {
  const sides = role === 'aoe' ? ['aoe', 'reviewer'] : ['reviewer', 'aoe'];
  const stateOf = { aoe: 'waiting-aoe', reviewer: 'waiting-customer' };
  const chats = waitingChats(rows);
  const link = (page) => el('a', { href: toolLink(page) }, title[page] || page);
  const parts = sides.flatMap((side) => {
    const pages = list.filter((p) => p.state === stateOf[side])
      .sort((a, b) => ((a.set?.at || '') < (b.set?.at || '') ? -1 : 1));
    const mine = chats.filter((c) => c.waitsFor === side);
    return [
      el('h3', {}, `For ${SIDE[side]}`),
      el('h4', {}, `Pages assigned to ${SIDE[side]} (${pages.length})`),
      shortTable(['Page', 'Assigned by', 'Since', 'Waiting'], pages.map((p) => [
        link(p.path), p.set?.by || '', when(p.set?.at), p.set?.at ? age(p.set.at) : '',
      ]), 'None.'),
      el('h4', {}, `Chats waiting for an answer from ${SIDE[side]} (${mine.length})`),
      shortTable(['Page', 'Chat', 'Last message', 'Waiting'], mine.map((c) => [
        link(c.page),
        el('a', {
          href: toolLink(c.page, c.note ? `&vp=${c.note.vp || ''}&note=${encodeURIComponent(c.note.id || '')}` : ''),
        }, `${c.kind === 'note' ? 'QA note' : 'Comment'}${c.words ? `: ${c.words.slice(0, 90)}${c.words.length > 90 ? '…' : ''}` : ''}`),
        `${c.last.by} · ${when(c.last.time)}`,
        age(c.last.time),
      ]), 'None.'),
    ];
  });
  box.replaceChildren(...parts);
}

/* ---------- progress by batch and by template ---------- */

/** one table row per batch or template: its pages by status, a small meter */
function progressRows(list, keyOf, labelOf, filtersOf) {
  const groups = new Map();
  list.forEach((p) => {
    const k = keyOf(p);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(p);
  });
  const cols = ['waiting-aoe', 'waiting-customer', 'in-review', 'unreviewed', 'skipped'];
  const byName = (a, b) => String(a[0]).localeCompare(String(b[0]), undefined, { numeric: true });
  return [...groups].sort(byName)
    .map(([k, ps]) => {
      const approved = ps.filter(isApproved).length;
      const count = (s) => ps.filter((p) => p.state === s).length;
      return [
        el('button', { type: 'button', class: 'rs-linkish', onclick: () => openStatus(filtersOf(k)) }, labelOf(k)),
        String(ps.length),
        `${approved} (${Math.round((approved / ps.length) * 100)}%)`,
        ...cols.map((s) => String(count(s) || '')),
        el('div', { class: 'rs-meter rs-meter-s' }, ...['approved', 'resolved', ...cols].filter(count).map((s) => el('div', {
          class: `st-${s}`, style: `flex-grow: ${count(s)}`, title: `${STATE_LABELS[s]}: ${count(s)}`,
        }))),
      ];
    });
}

export function drawBatches(box, { list }) {
  const head = (what) => [what, 'Pages', 'Approved', 'AOE Team', 'Reviewers', 'In review', 'Not reviewed', 'Skipped', ''];
  box.replaceChildren(
    el('h3', {}, 'By batch'),
    shortTable(head('Batch'), progressRows(list, (p) => p.batch || 'none', (k) => (k === 'none' ? 'No batch' : `Batch ${k}`), (k) => ({ batches: [k === 'none' ? 'none' : Number(k)] })), 'No batches yet.'),
    el('h3', {}, 'By template'),
    shortTable(head('Template'), progressRows(list, (p) => p.template || '', (k) => k || 'No template', (k) => ({ template: k })), 'No templates.'),
  );
}
