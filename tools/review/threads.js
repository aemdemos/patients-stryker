/*
 * Review: the rules of page statuses and threads, shared by the backend (lib/states.mjs, the web
 * actions), the review tool, the results page and the summary, so they can never disagree.
 * No DOM, no imports: runs in the browser and in App Builder actions.
 *
 * Page status (entry `state` on item `page`): whose turn it is is a property of the page.
 *   reviewers set  in-review, waiting-aoe ("Send to the AOE team"), approved, provisional
 *                  ("Provisionally approve": approved without a review, 18 Dec 2026), skip
 *   the AOE team   waiting-customer ("Send back to the customer")
 *   '' clears it. The older reviewed mark (`reviewed: true`) counts as approved.
 * Threads: every comment (on a block, a text section or the page) and every QA note opens one; its
 * messages are entries `reply:<comment|note>:<id>`, value { text, status? } (the AOE team may add
 * a status: progress | done | wontdo | open, release), plain chat visible to everyone. Either side
 * may tick a thread Done (entry `done:<comment|note>` on the thread's item, true / false). Older
 * data: a thread whose last move was `action: resolve` counts as done; `status:<kind>` rows (the
 * command line, before) count as AOE messages with a status.
 * Saved at once (since 25 Nov 2026, no Save button): a message sent is final, but its author may
 * withdraw it: its value keeps everything and gets withdrawn: true (since 30 Nov 2026; before, it
 * became { withdrawn: true } alone, the audit keeping the original). The chat folds it away, and
 * anyone may open it on their side. A withdrawn message counts for nothing (no reply, no status,
 * not the last move). A deleted QA note (deleted: true) works the same way: folded away, kept
 * whole, and its thread counts as done. A comment's own text is
 * the first message of its chat; a QA note (since 25 Nov 2026) has no text of its own: its chat
 * starts with the note, the first message says what it is about (older notes: their `text`).
 */

export const ROLES = ['reviewer', 'aoe'];
export const ANSWER_STATES = ['progress', 'done', 'wontdo', 'open'];
export const PAGE_STATES = ['in-review', 'waiting-aoe', 'waiting-customer', 'approved', 'provisional', 'skip'];
/**
 * A page status's name, the same on every page of the tool (18 Dec 2026: renamed with the client;
 * Provisionally Approved new). The teams keep their names elsewhere (AOE Team, Reviewers).
 */
export const STATE_LABELS = {
  'waiting-aoe': 'Assigned to Adobe',
  'waiting-customer': 'Assigned to Stryker',
  'in-review': 'In review',
  resolved: 'Resolved & Approved',
  approved: 'Approved',
  provisional: 'Provisionally Approved',
  unreviewed: 'Not reviewed',
  skipped: 'Skipped: not migrated',
  // (in the migration scope, not published yet: the AOE team's lists only)
  unpublished: 'Not published yet',
};
/** the states that count as approved (Resolved & Approved, Approved, Provisionally Approved) */
export const APPROVED_STATES = ['resolved', 'approved', 'provisional'];
export const isApprovedState = (state) => APPROVED_STATES.includes(state);
// how the AOE team organises the pages (kind on item `page`): not review activity, so they never
// change a page's state, its threads or its latest activity. batch: the review batch (a number);
// group: the pages of exactly the same structure (an id, below); representative: the group's page
// the customer reviews for the whole group (true / false)
// (2 Dec 2026: each side's owner of a page, a person's code: OWNER_KINDS)
/*
 * Colour tags (7 Dec 2026): 8 fixed colours, each a page entry of its own (tag-<colour>: true or
 * false), so several tags on a page never overwrite each other. Shared by both sides, for
 * whatever they want them to mean; each colour's name (optional) is shared too (backend
 * tags.json). Tags are organisation: no status, approval, activity or summary depends on them.
 */
export const TAG_COLOURS = ['gray', 'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink'];
export const TAG_KINDS = TAG_COLOURS.map((c) => `tag-${c}`);
export const tagColour = (kind) => (TAG_KINDS.includes(kind) ? kind.slice(4) : null);
/*
 * The QA notes' categories (10 Dec 2026, the customer's list; shared by the notes, the checklist
 * and the summaries): key → label. Keys of notes saved before stay (text, image, layout, link).
 */
export const NOTE_CATEGORIES = {
  text: 'Content',
  image: 'Images & Assets',
  layout: 'Layout & Presentation',
  responsive: 'Responsive Behavior',
  link: 'Links, CTAs & Functionality',
  accessibility: 'Accessibility',
  other: 'Other',
};
/*
 * The QA checklist (14 Dec 2026): per page, which of the categories the team has checked
 * (check-<category>: true / false, on item page), so the customer's team keeps track of what
 * was looked at already. Either side ticks; organisation like the tags: no status, approval or
 * activity depends on it. pageState gives { <category>: { by, at } } for the ticked ones.
 */
// (19 Dec 2026: Accessibility and Other are no checklist categories any more, the client's
// choice; they stay QA note categories. Their ticks saved before are organisation still, so
// they never count as activity, but nothing reads them and no new one is accepted.)
export const RETIRED_CHECKS = ['accessibility', 'other'];
export const CHECK_CATEGORIES = Object.keys(NOTE_CATEGORIES)
  .filter((c) => !RETIRED_CHECKS.includes(c));
export const CHECK_KINDS = CHECK_CATEGORIES.map((c) => `check-${c}`);
export const checkCategory = (kind) => (CHECK_KINDS.includes(kind) ? kind.slice(6) : null);
const RETIRED_CHECK_KINDS = RETIRED_CHECKS.map((c) => `check-${c}`);
export const ORG_KINDS = ['batch', 'group', 'representative', 'owner-aoe', 'owner-reviewer', ...TAG_KINDS, ...CHECK_KINDS, ...RETIRED_CHECK_KINDS];
export const isOrg = (r) => ORG_KINDS.includes(r.kind);
// who organises what (30 Nov 2026): batches are the AOE team's plan; groups and their
// representatives both sides' (the customer often knows best which pages are alike)
export const ORG_BY_ROLE = {
  batch: ['aoe'],
  group: ['aoe', 'reviewer'],
  representative: ['aoe', 'reviewer'],
  // (each side assigns its own people; the AOE team the reviewers' owners too)
  'owner-aoe': ['aoe'],
  'owner-reviewer': ['aoe', 'reviewer'],
  ...Object.fromEntries([...TAG_KINDS, ...CHECK_KINDS].map((k) => [k, ['aoe', 'reviewer']])),
};
/**
 * A page's owners (2 Dec 2026): one person per side, or none; the side holding the page (its
 * status) says whose turn it is, the owner who on that side. Stored as a person's code (the
 * backend's personRef: never an email, reviewers see names only).
 */
export const OWNER_KINDS = { aoe: 'owner-aoe', reviewer: 'owner-reviewer' };
export const PERSON_REF = /^[a-f0-9]{12}$/;

/*
 * A group's id (30 Nov 2026): its template and its number within the template, e.g.
 * 'product-detail-g3' (g: not to be read as part of the template's name). 'g3' alone: a group
 * from before, when groups were numbers, not renamed yet (admin groups-rename). What a group
 * consists of: its description (backend groups.json), written by whoever defines it.
 */
export const GROUP_ID = /^(?:[a-z0-9]+(?:-[a-z0-9]+)*-)?g[1-9]\d{0,3}$/;
/** a stored group value → its id ('g<N>' for an older number), or null */
/** a person's code, or null */
export const refOf = (v) => (typeof v === 'string' && /^[a-f0-9]{12}$/.test(v) ? v : null);

export function groupOf(v) {
  if (typeof v === 'string' && GROUP_ID.test(v)) return v;
  if (Number.isInteger(v) && v >= 1 && v <= 999) return `g${v}`;
  return null;
}
/** a template's name as group ids carry it */
export const templateSlug = (t) => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
/** a group id's template ('' for an older group) and number */
export const groupTemplate = (id) => (/^(.*)-g\d+$/.exec(id || '') || [])[1] || '';
export const groupNumber = (id) => Number((/g(\d+)$/.exec(id || '') || [])[1]) || 0;
/** the next free id of a template's groups, given every id in use */
export function nextGroupId(template, ids) {
  const t = templateSlug(template);
  const used = ids.filter((id) => groupTemplate(id) === t).map(groupNumber);
  return `${t ? `${t}-` : ''}g${Math.max(0, ...used) + 1}`;
}
/** group ids in order: by template, then number */
export const compareGroups = (a, b) => groupTemplate(a).localeCompare(groupTemplate(b))
  || groupNumber(a) - groupNumber(b);
/** a batch value: a whole number 1–999, or null (no batch) */
export const batchProblem = (value) => {
  let v;
  try {
    v = JSON.parse(value);
  } catch (e) {
    return 'a batch is a number (or null)';
  }
  return v === null || (Number.isInteger(v) && v >= 1 && v <= 999) ? null : 'a batch is a whole number from 1 to 999 (or null)';
};
/** an organisation value: batch 1–999 or null, group an id or null, representative a boolean */
export const orgProblem = (kind, value) => {
  if (kind === 'owner-aoe' || kind === 'owner-reviewer') {
    let v;
    try {
      v = JSON.parse(value);
    } catch (e) {
      v = undefined;
    }
    return v === null || (typeof v === 'string' && PERSON_REF.test(v)) ? null : 'an owner is a person of the review (or null)';
  }
  if (kind === 'representative' || kind === 'group' || TAG_KINDS.includes(kind) || CHECK_KINDS.includes(kind)) {
    let v;
    try {
      v = JSON.parse(value);
    } catch (e) {
      v = undefined;
    }
    if (kind === 'group') return v === null || (typeof v === 'string' && GROUP_ID.test(v)) ? null : 'a group is an id like product-detail-g3 (or null)';
    const what = (TAG_KINDS.includes(kind) && 'a tag') || (CHECK_KINDS.includes(kind) && 'a check') || 'representative';
    return typeof v === 'boolean' ? null : `${what} is true or false`;
  }
  const problem = batchProblem(value);
  return problem && problem.replace(/a batch/g, `a ${kind}`);
};
/** the page statuses each side may set */
export const STATES_BY_ROLE = {
  reviewer: ['in-review', 'waiting-aoe', 'approved', 'provisional', 'skip'],
  aoe: ['waiting-customer'],
};

const json = (v) => {
  if (typeof v !== 'string') return v;
  try {
    return JSON.parse(v);
  } catch (e) {
    return v;
  }
};

/** the side an entry was written by */
export const roleOf = (r) => (r.role === 'aoe' || r.reviewer === 'AOE' ? 'aoe' : 'reviewer');

/** the thread an entry belongs to: 'comment' / 'note' (opener, message, done mark, status row) */
export function threadKindOf(kind) {
  const m = /^(?:reply:|status:|done:)?(comment|note)(?::|$)/.exec(kind || '');
  return m ? m[1] : null;
}

const isOpener = (r) => r.kind === 'comment' || r.kind === 'note';
const isMessage = (r) => (r.kind || '').startsWith('reply:') || (r.kind || '').startsWith('status:');

/** a message (or a comment's own text) withdrawn by its author: withdrawn: true */
export const isWithdrawn = (value) => {
  const v = json(value);
  return !!v && typeof v === 'object' && v.withdrawn === true;
};

/**
 * the value a message gets when its author withdraws it: everything kept, withdrawn: true (a
 * comment's own text, a string: { withdrawn: true, text })
 */
export function withdrawnOf(value) {
  const v = json(value);
  if (typeof v === 'string') return { withdrawn: true, text: v };
  return { ...(v && typeof v === 'object' ? v : {}), withdrawn: true };
}

// (key order never matters when two values are compared)
const canonical = (v) => {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
};

/** what is wrong with a withdrawal (the stored value → the one sent), or null */
export function withdrawalProblem(stored, sent) {
  if (isWithdrawn(stored)) return 'this message is withdrawn already';
  return canonical(withdrawnOf(stored)) === canonical(json(sent)) ? null : 'a withdrawn message keeps what it said';
}

/** a QA note deleted (folded away, its thread done) */
export const isDeletedNote = (r) => r?.kind === 'note' && !!(json(r.value) || {}).deleted;

/**
 * a thread's first words (its rows: opener and messages, any order): a comment's own text, an
 * older QA note's text, else the first message not withdrawn ('' when none)
 */
export function firstText(rows) {
  const sorted = [...rows].sort((a, b) => (a.time < b.time ? -1 : 1));
  const opener = sorted.find(isOpener);
  const ov = opener ? json(opener.value) : null;
  if (opener?.kind === 'comment' && typeof ov === 'string' && ov.trim()) return ov;
  if (opener?.kind === 'note' && ov && typeof ov === 'object' && ov.text) return ov.text;
  const first = sorted
    .find((r) => isMessage(r) && !isWithdrawn(r.value) && (json(r.value) || {}).text);
  return first ? json(first.value).text : '';
}

/** is an opener a real thread (a comment with text, a QA note not deleted) */
export function opens(r) {
  const v = json(r.value);
  if (r.kind === 'comment') return typeof v === 'string' && v.trim().length > 0;
  if (r.kind === 'note') return !!v && typeof v === 'object' && !v.deleted;
  return false;
}

/** may this side set this page status ('' clears it) */
export function stateAllowed(value, role) {
  return value === '' || value === null || (STATES_BY_ROLE[role] || []).includes(value);
}

/**
 * A thread from its rows (opener, messages, done marks; any order).
 * → { done, replies, last, status, owner }
 */
export function threadState(rows) {
  const sorted = [...rows].sort((a, b) => (a.time < b.time ? -1 : 1));
  const opener = sorted.find(isOpener);
  // (withdrawn messages count for nothing)
  const msgs = sorted.filter(isMessage).filter((r) => !isWithdrawn(r.value));
  const marks = sorted.filter((r) => (r.kind || '').startsWith('done:'));
  let done = false;
  // (a deleted QA note: done, whatever its Done tick says)
  if (isDeletedNote(opener)) done = true;
  else if (marks.length) done = json(marks[marks.length - 1].value) === true;
  else {
    // (before Done marks: a thread closed with `action: resolve`)
    const moves = msgs.filter((r) => ['resolve', 'handover'].includes((json(r.value) || {}).action));
    done = moves.length > 0 && json(moves[moves.length - 1].value).action === 'resolve';
    // (a QA note resolved by its own status)
    if (!moves.length && opener?.kind === 'note') done = (json(opener.value) || {}).status === 'resolved';
  }
  const answer = [...msgs].reverse().find((r) => {
    const v = json(r.value) || {};
    return roleOf(r) === 'aoe' && (r.kind.startsWith('status:') ? v.state : v.status);
  });
  let status = null;
  if (answer) {
    const v = json(answer.value) || {};
    status = { ...(answer.kind.startsWith('status:') ? v : v.status), time: answer.time };
  }
  const last = msgs[msgs.length - 1] || opener;
  const first = opener || msgs[0];
  return {
    done,
    replies: msgs.length,
    last: last ? { by: last.reviewer, role: roleOf(last), time: last.time } : null,
    status,
    owner: first ? roleOf(first) : 'reviewer',
  };
}

/**
 * A page's status from its rows, newest per item + kind:
 *   skipped           "Skip: don't migrate"                                       (black)
 *   waiting-aoe       sent to the AOE team                                        (red)
 *   waiting-customer  sent back to the customer                                  (blue)
 *   resolved          approved, after feedback (threads or design choices)       (green)
 *   approved          approved, never any feedback                               (light green)
 *   provisional       approved without a review (set as such; counts as approved)  (sage green)
 *   in-review         marked in review, or any activity                          (yellow)
 *   unreviewed        nothing yet                                                (gray)
 * → { state, pageState, set: { by, role, at } | null, threads: { open, done }, choices, approved,
 *     reviewers, last, lastAoe, batch, group, representative }
 * (organisation rows, ORG_KINDS, only give the batch, group and representative: no activity)
 */
export function pageState(allRows) {
  const org = new Map();
  [...allRows].filter(isOrg).sort((a, b) => (a.time < b.time ? -1 : 1))
    .forEach((r) => org.set(r.kind, r));
  const orgValue = (kind) => {
    try {
      return org.has(kind) ? JSON.parse(org.get(kind).value) : null;
    } catch (e) {
      return null;
    }
  };
  const batch = orgValue('batch');
  const group = orgValue('group');
  const rows = allRows.filter((r) => !isOrg(r));
  const newest = new Map();
  [...rows].sort((a, b) => (a.time < b.time ? -1 : 1)).forEach((r) => newest.set(`${r.item}|${r.kind}`, r));
  const threads = { open: 0, done: 0 };
  newest.forEach((r) => {
    if (!isOpener(r)) return;
    const own = rows
      .filter((x) => x.item === r.item && threadKindOf(x.kind) === r.kind && !isOpener(x));
    // (a comment whose own text was withdrawn stays a thread while a message of it stands; a
    // deleted QA note counts as done)
    const live = opens(r) || isDeletedNote(r) || (r.kind === 'comment' && isWithdrawn(r.value)
      && own.some((x) => isMessage(x) && !isWithdrawn(x.value)));
    if (!live) return;
    threads[threadState([r, ...own]).done ? 'done' : 'open'] += 1;
  });
  const CHOICES = ['variant', 'width', 'background', 'text'];
  const choices = [...newest.values()].filter((r) => CHOICES.includes(r.kind) && roleOf(r) === 'reviewer'
    && json(r.value) !== null && json(r.value) !== undefined).length;
  const chosen = newest.get('page|state');
  const legacy = newest.get('page|reviewed');
  let setting = chosen ? json(chosen.value) : '';
  if (!PAGE_STATES.includes(setting)) setting = '';
  if (!chosen && legacy && json(legacy.value) === true) setting = 'approved';
  const mark = chosen || legacy;
  const set = setting && mark ? { by: mark.reviewer, role: roleOf(mark), at: mark.time } : null;
  const lastOf = (list) => list.reduce((a, r) => (!a || r.time > a.time ? r : a), null);
  const lastAny = lastOf(rows);
  const lastAoe = lastOf(rows.filter((r) => roleOf(r) === 'aoe'));
  let state = 'unreviewed';
  if (setting === 'skip') state = 'skipped';
  else if (setting === 'waiting-aoe' || setting === 'waiting-customer') state = setting;
  else if (setting === 'approved') state = threads.open + threads.done || choices ? 'resolved' : 'approved';
  else if (setting === 'provisional') state = 'provisional';
  else if (setting === 'in-review' || rows.length) state = 'in-review';
  return {
    state,
    pageState: setting,
    set,
    threads,
    choices,
    // (provisionally approved counts as approved: provisional true says which)
    approved: (setting === 'approved' && set) || (setting === 'provisional' && set && { ...set, provisional: true }) || null,
    reviewers: [...new Set(rows.filter((r) => roleOf(r) === 'reviewer').map((r) => r.reviewer))],
    last: lastAny ? { by: lastAny.reviewer, role: roleOf(lastAny), at: lastAny.time } : null,
    lastAoe: lastAoe ? { by: lastAoe.reviewer, at: lastAoe.time } : null,
    batch: Number.isInteger(batch) ? batch : null,
    group: groupOf(group),
    // (a representative only of a group)
    representative: !!groupOf(group) && orgValue('representative') === true,
    // (each side's owner: a person's code, or null)
    owners: { aoe: refOf(orgValue('owner-aoe')), reviewer: refOf(orgValue('owner-reviewer')) },
    // (its colour tags, in palette order)
    tags: TAG_COLOURS.filter((c) => orgValue(`tag-${c}`) === true),
    // (its QA checklist: the categories checked, by whom and when)
    checks: Object.fromEntries(CHECK_CATEGORIES.filter((c) => orgValue(`check-${c}`) === true)
      .map((c) => [c, { by: org.get(`check-${c}`).reviewer, at: org.get(`check-${c}`).time }])),
  };
}

/**
 * does a page of an approved group count as approved with it? Not reviewed yet or in review: yes,
 * except a page set to "In review" by hand after the group's approval (30 Nov 2026: someone chose
 * to review it again; their choice stands). s: a pageState, approval: { at } (the group's first)
 */
export function approvedWithGroup(s, approval) {
  if (!approval || !['unreviewed', 'in-review'].includes(s.state)) return false;
  const chosenSince = s.pageState === 'in-review' && s.set?.at && s.set.at > approval.at;
  return !chosenSince;
}

/**
 * Group approval (the user's rule, 23 Nov 2026; since 3 Dec 2026 only the representative's): when
 * the group's representative is approved, every other page of the group gets groupApproved
 * { page, by, at }; those not reviewed yet or in review count as approved (approvedWithGroup: not
 * a page set to In review after the approval). Pages in another state (sent to the AOE team,
 * skipped, set to In review since, …) keep it and show the group's approval next to it. Approving
 * any other page of the group approves that page only (the client checks important pages one by
 * one, then approves the representative). The representative: the chosen one (representative),
 * else the group's first page by path among the published ones (published: a Set of paths; none
 * given: every page counts as published), as the status page marks it (☆). Derived: nothing is
 * written on the other pages, so a page moved out of the group leaves the approval. A
 * representative provisionally approved (18 Dec 2026) makes the others provisionally approved.
 */
export function withGroupApproval(states, { published = null } = {}) {
  const groups = new Map();
  states.filter((s) => s.group).forEach((s) => {
    if (!groups.has(s.group)) groups.set(s.group, []);
    groups.get(s.group).push(s);
  });
  groups.forEach((members) => {
    // (no page of the group published: its first page)
    const live = members.filter((m) => !published || published.has(m.page));
    const rep = members.find((m) => m.representative)
      || [...(live.length ? live : members)].sort((a, b) => (a.page < b.page ? -1 : 1))[0];
    if (!rep?.approved) return;
    const { by, at, provisional } = rep.approved;
    members.filter((m) => m !== rep && !m.approved).forEach((m) => {
      const groupApproved = { page: rep.page, by, at };
      if (provisional) groupApproved.provisional = true;
      Object.assign(m, { groupApproved });
      if (approvedWithGroup(m, rep.approved)) Object.assign(m, { state: provisional ? 'provisional' : 'approved' });
    });
  });
  return states;
}

/** every page with rows → its status (group choices, page `*`, are not a page) */
export function pageStates(rows) {
  const byPage = new Map();
  rows.filter((r) => r.page !== '*').forEach((r) => {
    if (!byPage.has(r.page)) byPage.set(r.page, []);
    byPage.get(r.page).push(r);
  });
  return [...byPage].map(([page, list]) => ({ page, ...pageState(list) }));
}
