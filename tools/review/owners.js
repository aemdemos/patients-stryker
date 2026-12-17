/*
 * Page owners in the tools (2 Dec 2026): each side's owner of a page, one person or none
 * (threads.js OWNER_KINDS; the backend keeps them as person codes and gives the names, never
 * emails: overview `people`, `me`). The status page, the review page, the start page and the
 * summary read the people once per load (setPeople) and share these helpers: names, who may own
 * a page (the backend's own rule: that side, their pages include it, not removed), a picker, the
 * owner filter. DOM only (no innerHTML).
 */
import { OWNER_KINDS } from './threads.js';

export const SIDES = { aoe: 'AOE Team', reviewer: 'Reviewers' };
export { OWNER_KINDS };

const known = { people: {}, me: null, role: 'reviewer' };

/** the people by code (overview `people`), the viewer's own code and side */
export function setPeople(people, me, role) {
  known.people = people || {};
  known.me = me || null;
  known.role = role === 'aoe' ? 'aoe' : 'reviewer';
}
export const myRef = () => known.me;
export const mySide = () => known.role;

/** a person's name by code ('' for none; one no longer in the review says so) */
export function nameOf(ref) {
  if (!ref) return '';
  const p = known.people[ref];
  if (!p) return 'someone no longer in the review';
  return `${p.name}${p.removed ? ' (no longer in the review)' : ''}`;
}

// (the backend's rule: a page within one of the person's paths)
const covers = (paths, page) => (paths || ['/']).some((p) => p === '/' || page === p || page.startsWith(p.endsWith('/') ? p : `${p}/`));

/** who may own these pages on a side: that side's people whose pages include every one of them */
export function candidates(side, pages) {
  const mineFirst = (a, b) => (a.ref === known.me ? -1 : 0) - (b.ref === known.me ? -1 : 0);
  return Object.entries(known.people)
    .filter(([, p]) => !p.removed && p.role === side
      && pages.every((page) => covers(p.paths, page)))
    .map(([ref, p]) => ({ ref, name: p.name }))
    .sort((a, b) => mineFirst(a, b) || a.name.localeCompare(b.name));
}

/** a page's owners, worded: "AOE Team: Maria · Reviewers: Ana" ('' when none) */
export function ownersText(owners = {}) {
  return ['aoe', 'reviewer'].filter((s) => owners?.[s])
    .map((s) => `${SIDES[s]}: ${nameOf(owners[s])}${owners[s] === known.me ? ' (you)' : ''}`).join(' · ');
}

/**
 * a select of who may own these pages on a side: Nobody, then me (when I may), then the others;
 * current preselected (a current owner not in the list is kept as an option)
 */
export function ownerPicker(side, pages, current = '') {
  const pick = document.createElement('select');
  pick.className = 'ui-owner-pick';
  pick.setAttribute('aria-label', `Owner for ${SIDES[side]}`);
  const add = (value, text) => {
    const o = document.createElement('option');
    o.value = value;
    o.textContent = text;
    pick.append(o);
  };
  add('', 'Nobody');
  const list = candidates(side, pages);
  list.forEach((c) => add(c.ref, c.ref === known.me ? `Me (${c.name})` : c.name));
  if (current && !list.some((c) => c.ref === current)) add(current, nameOf(current));
  pick.value = current || '';
  return pick;
}

/**
 * does a page pass the owner filter: '' any, 'me' mine (either side), 'none' no owner on the
 * viewer's side, else that person (either side)
 */
export function ownerMatches(owners, filter) {
  if (!filter) return true;
  const o = owners || {};
  if (filter === 'me') return !!known.me && (o.aoe === known.me || o.reviewer === known.me);
  if (filter === 'none') return !o[known.role];
  return o.aoe === filter || o.reviewer === filter;
}

/**
 * the owner filter's choices: Me, Nobody on my side, then everyone by side (short: the name in
 * the filter's button, multiselect.js)
 */
export function ownerChoices() {
  const people = Object.entries(known.people).filter(([, p]) => !p.removed);
  const bySide = (side) => people.filter(([, p]) => p.role === side)
    .sort((a, b) => a[1].name.localeCompare(b[1].name))
    .map(([ref, p]) => ({ value: ref, label: `${SIDES[side]}: ${p.name}`, short: p.name }));
  return [
    ...(known.me ? [{ value: 'me', label: 'Assigned to me', short: 'Me' }] : []),
    { value: 'none', label: `No owner for ${SIDES[known.role]} yet`, short: 'no owner' },
    ...bySide('aoe'),
    ...bySide('reviewer'),
  ];
}
