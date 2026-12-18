/*
 * The Status page's views as tabs (18 Dec 2026, the client's redesign): a view is a set of
 * filters with a name and a description. The built-in ones (My team's turn, Assigned to me, New
 * for me, All pages) can't be overwritten; your own (saved) ones can; + New view opens one with
 * no filters, not saved yet (in italics, with ×) until Save. A view changed since it was saved
 * gets a yellow dot, and its ▾ menu says Save changes / Discard changes. Its ▾ also has Save as a
 * new view, Duplicate (a copy, not saved yet), Rename, Edit description, Delete.
 * Every tab keeps its own filters, changes included, in this browser until they are saved,
 * discarded or the tab closed (they survive a refresh). Your views are yours only: kept in this
 * browser under your name (19 Dec 2026: per person, also when two people use one browser), never
 * sent to the review backend; the built-in ones are everyone's (My team's turn for each team).
 * The open tab's filters are the shared filters (batches.js): the review tool lists the pages of
 * the view open here. "New since my last visit" (onlyNew) belongs to the Status page only.
 * The saved views of before (views.js, a select) become saved views here, once.
 * DOM only; mountViewTabs(boxes, hooks) → { draw, changed, active }.
 */
import { storageKey } from './config.js';
import { getFilters, setFilters, clearFilters } from './batches.js';
import ask from './ask.js';

// (per person: hooks.person(); the browser's views of before the 19 Dec 2026 split taken over once)
const keyOf = (person) => storageKey(`view-tabs-${person}`);
const SHARED_KEY = storageKey('view-tabs');
const OLD_KEY = storageKey('views');
const MAX = 40;

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (v === null || v === undefined || v === false) return;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  });
  children.flat().filter((c) => c !== null && c !== undefined && c !== false)
    .forEach((c) => e.append(c));
  return e;
}

// (a view's filters: everything but the order, which is no filter, plus onlyNew)
const EMPTY = {
  batches: [], groups: [], reps: false, owners: [], tags: [], checks: [], checkMode: 'missing', areas: [], templates: [], states: [], search: '',
};
const snapshot = (onlyNew) => {
  const { order, ...rest } = getFilters();
  return { filters: rest, onlyNew: !!onlyNew };
};
const norm = (s) => {
  const f = { ...EMPTY, ...(s?.filters || {}) };
  return JSON.stringify(Object.keys(EMPTY).map((k) => [k, Array.isArray(f[k]) ? [...f[k]].map(String).sort() : f[k]]).concat([['onlyNew', !!s?.onlyNew]]));
};
const same = (a, b) => norm(a) === norm(b);

/** the built-in views, for the viewer's side */
function builtins(role, hasMe) {
  const aoe = role === 'aoe';
  return [
    {
      id: 'turn',
      name: 'My team\'s turn',
      desc: aoe
        ? 'Pages assigned to Adobe: answer the reviewers\' notes, fix the page, then send it back (or it is approved).'
        : 'Pages assigned to Stryker: review them, then approve them or send them to the AOE team.',
      base: { filters: { states: [aoe ? 'waiting-aoe' : 'waiting-customer'] }, onlyNew: false },
    },
    hasMe ? {
      id: 'me', name: 'Assigned to me', desc: 'Pages where you are your team\'s owner.', base: { filters: { owners: ['me'] }, onlyNew: false },
    } : null,
    {
      id: 'new', name: 'New for me', desc: 'Pages with activity by someone else since your last visit.', base: { filters: {}, onlyNew: true },
    },
    {
      id: 'all', name: 'All pages', desc: 'Every page of the review.', base: { filters: {}, onlyNew: false },
    },
  ].filter(Boolean).map((v) => ({ ...v, kind: 'builtin' }));
}

function read(key) {
  const parse = (k) => {
    try {
      const v = JSON.parse(window.localStorage.getItem(k));
      return v && Array.isArray(v.views) ? v : null;
    } catch (e) {
      return null;
    }
  };
  const kept = parse(key) || parse(SHARED_KEY);
  if (kept) return kept;
  // (the saved views of before: saved views here)
  let old = [];
  try {
    old = JSON.parse(window.localStorage.getItem(OLD_KEY)) || [];
  } catch (e) {
    old = [];
  }
  const views = (Array.isArray(old) ? old : []).filter((v) => v?.name && v.filters)
    .map((v, i) => ({
      id: `v${Date.now().toString(36)}${i}`, kind: 'saved', name: String(v.name).slice(0, 60), desc: '', base: { filters: v.filters, onlyNew: false }, work: null,
    }));
  return { active: '', views, temps: 0 };
}

/**
 * boxes: { tabs, desc } (the tab row and the description line); hooks: { person(), role(), hasMe(),
 * onlyNew(), setOnlyNew(v), applied() (after a view's filters were set) }
 */
export default function mountViewTabs(boxes, hooks) {
  const KEY = keyOf(hooks.person());
  const state = read(KEY);
  const save = () => window.localStorage.setItem(KEY, JSON.stringify({
    ...state, views: state.views.slice(0, MAX),
  }));
  // (the tabs drawn again: set below)
  const ui = { draw: () => {} };
  // every view: the built-ins (with their changes, if any), then yours, then the unsaved ones
  const all = () => {
    const own = state.views.filter((v) => v.kind !== 'builtin');
    const work = new Map(state.views.filter((v) => v.kind === 'builtin').map((v) => [v.id, v.work]));
    return [
      ...builtins(hooks.role(), hooks.hasMe()).map((b) => ({ ...b, work: work.get(b.id) || null })),
      ...own.filter((v) => v.kind === 'saved'),
      ...own.filter((v) => v.kind === 'temp'),
    ];
  };
  const find = (id) => all().find((v) => v.id === id);
  const activeView = () => find(state.active) || all()[0];
  const current = (v) => v.work || v.base;
  const changed = (v) => v.kind !== 'temp' && !!v.work && !same(v.work, v.base);
  // (a view's working filters: kept per view; a built-in's only as its changes)
  const setWork = (v, work) => {
    const keep = work && !same(work, v.base) ? work : null;
    if (v.kind === 'builtin') {
      state.views = state.views.filter((x) => !(x.kind === 'builtin' && x.id === v.id));
      if (keep) state.views.push({ id: v.id, kind: 'builtin', work: keep });
    } else {
      const own = state.views.find((x) => x.id === v.id);
      if (own) {
        if (own.kind === 'temp') own.base = work || own.base;
        else own.work = keep;
      }
    }
    save();
  };

  /** the open view's filters become the shared filters (and New since my last visit here) */
  function apply(v) {
    const { filters, onlyNew } = current(v);
    const { order } = getFilters();
    clearFilters();
    setFilters({ ...EMPTY, ...filters, order });
    hooks.setOnlyNew(!!onlyNew);
    hooks.applied();
  }
  function open(id) {
    state.active = id;
    save();
    apply(activeView());
    ui.draw();
  }
  const newId = () => `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const addTemp = (name, base, desc = '') => {
    state.temps = (state.temps || 0) + 1;
    const v = {
      id: newId(), kind: 'temp', name: name || `New view ${state.temps}`, desc, base, work: null,
    };
    state.views.push(v);
    open(v.id);
  };

  /** a name (and a description) asked in the one dialog of the tool (ask.js) */
  async function nameAndDesc(head, { name = '', desc = '', withName = true } = {}) {
    const nameIn = el('input', {
      type: 'text', class: 'sp-view-name', maxlength: '60', value: name, 'aria-label': 'Name of the view',
    });
    const descIn = el('textarea', {
      class: 'sp-view-desc', maxlength: '300', rows: '3', 'aria-label': 'Description of the view',
    });
    descIn.value = desc;
    const body = el(
      'div',
      { class: 'ui-ask sp-view-ask' },
      el('p', { class: 'ui-ask-head' }, head),
      withName ? el('label', {}, 'Name', nameIn) : null,
      el('label', {}, 'Description (what this view is for; optional)', descIn),
    );
    window.setTimeout(() => (withName ? nameIn : descIn).focus(), 50);
    const ok = await ask(body, [['Save', true, 'primary'], ['Cancel', false]]);
    if (!ok) return null;
    const n = nameIn.value.trim();
    if (withName && !n) return null;
    return { name: n.slice(0, 60), desc: descIn.value.trim().slice(0, 300) };
  }

  const actions = {
    async saveChanges(v) {
      const own = state.views.find((x) => x.id === v.id);
      if (!own) return;
      own.base = own.work || own.base;
      own.work = null;
      save();
      ui.draw();
    },
    async saveTemp(v) {
      const got = await nameAndDesc('Save this view', { name: v.name.startsWith('New view') ? '' : v.name, desc: v.desc });
      if (!got) return;
      const own = state.views.find((x) => x.id === v.id);
      Object.assign(own, { kind: 'saved', ...got, work: null });
      save();
      ui.draw();
    },
    async saveAsNew(v) {
      const got = await nameAndDesc('Save as a new view', { name: '', desc: v.kind === 'builtin' ? '' : v.desc });
      if (!got) return;
      const nv = {
        id: newId(), kind: 'saved', ...got, base: current(v), work: null,
      };
      // (the view it came from goes back to its saved filters)
      setWork(v, null);
      state.views.push(nv);
      state.active = nv.id;
      save();
      ui.draw();
    },
    discard(v) {
      setWork(v, null);
      apply(find(v.id));
      ui.draw();
    },
    duplicate(v) {
      addTemp(`${v.name} (copy)`, current(v), v.desc);
    },
    async rename(v) {
      const got = await nameAndDesc('Rename this view', { name: v.name, desc: v.desc });
      if (!got) return;
      Object.assign(state.views.find((x) => x.id === v.id), got);
      save();
      ui.draw();
    },
    async describe(v) {
      const got = await nameAndDesc(`The description of "${v.name}"`, { desc: v.desc, withName: false });
      if (!got) return;
      state.views.find((x) => x.id === v.id).desc = got.desc;
      save();
      ui.draw();
    },
    async remove(v) {
      if (v.kind === 'saved' && !(await ask(`Delete the view "${v.name}"? Its filters are gone (the pages stay as they are).`, [['Delete it', true, 'danger'], ['Cancel', false]]))) return;
      state.views = state.views.filter((x) => x.id !== v.id);
      if (state.active === v.id) state.active = 'all';
      save();
      apply(activeView());
      ui.draw();
    },
  };

  // the open tab's menu (one at a time; closed by Esc or a click elsewhere)
  let menu = null;
  let menuCaret = null;
  const placeMenu = () => {
    if (!menu || !menuCaret) return;
    const r = menuCaret.getBoundingClientRect();
    menu.style.left = `${Math.max(8, Math.min(r.left - 12, window.innerWidth - menu.offsetWidth - 8))}px`;
    menu.style.top = `${r.bottom + 6}px`;
  };
  const closeMenu = () => {
    menu?.remove();
    menu = null;
    boxes.tabs.querySelectorAll('[aria-expanded="true"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  };
  function openMenu(v, caret) {
    closeMenu();
    const item = (label, hint, fn, cls = '') => el('button', {
      type: 'button', role: 'menuitem', class: `sp-menu-item ${cls}`, onclick: () => { closeMenu(); fn(v); },
    }, el('b', {}, label), hint ? el('small', {}, hint) : null);
    const isChanged = changed(v);
    const parts = [];
    if (isChanged) parts.push(el('p', { class: 'sp-menu-note' }, '● Changed since it was saved'));
    if (v.kind === 'builtin') {
      parts.push(item('Save as a new view…', 'A built-in view stays as it is: your changes become a view of your own.', actions.saveAsNew));
      if (isChanged) parts.push(item('Discard changes', 'Back to the built-in filters.', actions.discard));
    } else if (v.kind === 'temp') {
      parts.push(item('Save this view…', 'Give it a name (and a description) to keep it.', actions.saveTemp));
    } else {
      if (isChanged) parts.push(item('Save changes', 'Keep the filters as they are now.', actions.saveChanges));
      parts.push(item('Save as a new view…', isChanged ? 'Keep the saved one as it was.' : '', actions.saveAsNew));
      if (isChanged) parts.push(item('Discard changes', 'Back to the saved filters.', actions.discard));
    }
    parts.push(el('hr'), item('Duplicate', 'A new tab with the same filters, not saved yet.', actions.duplicate));
    if (v.kind !== 'builtin') {
      parts.push(item(v.kind === 'temp' ? 'Name…' : 'Rename…', '', v.kind === 'temp' ? actions.saveTemp : actions.rename));
      parts.push(item('Edit description…', 'The line under the tabs: what this view is for.', actions.describe));
      parts.push(el('hr'), item(v.kind === 'temp' ? 'Close tab' : 'Delete view…', v.kind === 'temp' ? 'Its filters are dropped (it was never saved).' : 'Asks first.', actions.remove, 'sp-danger'));
    }
    menu = el('div', { class: 'sp-menu', role: 'menu' }, ...parts);
    document.body.append(menu);
    menuCaret = caret;
    placeMenu();
    caret.setAttribute('aria-expanded', 'true');
    menu.querySelector('button')?.focus();
  }
  document.addEventListener('click', (e) => {
    if (menu && !menu.contains(e.target) && !e.target.closest('.sp-tab-caret')) closeMenu();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu) closeMenu();
  });
  // (under its tab, also when the page scrolls)
  window.addEventListener('scroll', () => placeMenu(), { passive: true });

  function draw() {
    const views = all();
    const on = activeView();
    boxes.tabs.replaceChildren(el('span', { class: 'sp-views-label' }, 'Views:'), ...views.map((v) => {
      const isOn = v.id === on.id;
      const tab = el(
        'div',
        {
          class: `sp-tab${isOn ? ' sp-on' : ''}${v.kind === 'temp' ? ' sp-temp' : ''}`,
          'data-view': v.id,
          title: (v.kind === 'builtin' && 'A built-in view') || (v.kind === 'temp' && 'Not saved yet') || 'Your saved view',
        },
        el('button', {
          type: 'button', role: 'tab', class: 'sp-tab-btn', 'aria-selected': String(isOn), onclick: () => { if (!isOn) open(v.id); },
        }, v.name, changed(v) ? el('span', { class: 'sp-changed', title: 'Changed since it was saved' }) : null),
        isOn ? el('button', {
          type: 'button', class: 'sp-tab-caret', 'aria-label': `Options of the view ${v.name}`, 'aria-haspopup': 'menu', 'aria-expanded': 'false', title: 'Save, duplicate, rename…', onclick: (e) => openMenu(v, e.currentTarget),
        }, '▾') : null,
        v.kind === 'temp' ? el('button', {
          type: 'button', class: 'sp-tab-x', 'aria-label': `Close the view ${v.name}`, title: 'Close (it was never saved)', onclick: () => actions.remove(v),
        }, '×') : null,
      );
      return tab;
    }), el('button', {
      type: 'button', class: 'sp-tab sp-newtab', title: 'A new view with no filters', onclick: () => addTemp('', { filters: {}, onlyNew: false }),
    }, '+ New view'));
    boxes.tabs.querySelector('.sp-on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    // the description: the view's, yours to edit (✎) on your own views
    boxes.desc.replaceChildren(...[
      el('span', { class: 'sp-desc-text' }, on.desc || (on.kind === 'builtin' ? '' : 'No description yet.')),
      on.kind === 'builtin' ? null : el('button', {
        type: 'button', class: 'sp-desc-edit', title: 'Edit the description', 'aria-label': 'Edit the description', onclick: () => actions.describe(on),
      }, '✎'),
    ].filter(Boolean));
  }

  ui.draw = draw;
  // the first view: the one open last time; the shared filters as they are now are its changes
  // (the review tool may have changed them since)
  if (!find(state.active)) {
    // (a first visit: All pages, as the page showed before the views; filters set before (in the
    // tool, or the old filters bar) become a view of their own, not saved yet)
    const now = snapshot(hooks.onlyNew());
    if (same(now, { filters: {}, onlyNew: false })) {
      state.active = 'all';
      save();
      apply(activeView());
    } else {
      state.temps = (state.temps || 0) + 1;
      const v = {
        id: newId(), kind: 'temp', name: 'My filters', desc: 'The filters you had set before the views; save this view to keep them.', base: now, work: null,
      };
      state.views.push(v);
      state.active = v.id;
      save();
    }
  } else {
    // (the shared filters as they are now are the open view's: the tool may have changed them)
    setWork(activeView(), snapshot(hooks.onlyNew()));
  }
  draw();
  return {
    draw,
    /** the filters changed (here or in the tool): they are the open view's */
    changed() {
      setWork(activeView(), snapshot(hooks.onlyNew()));
      draw();
    },
    active: () => activeView(),
  };
}
