/*
 * Saved views of the filters (2 Dec 2026): the filters set now saved under a name, applied again
 * in one click; kept in this browser (they don't follow you to another computer). A built-in
 * "Assigned to me" when the viewer is a person of the review (owners.js). The filters are the
 * shared ones (batches.js): a view applied on the status page reaches the review tool too.
 * mountViews(box, { onApply }) draws a select of the views, Save these filters…, Delete. DOM only.
 */
import { storageKey } from './config.js';
import { getFilters, setFilters, clearFilters } from './batches.js';
import { myRef } from './owners.js';

const KEY = storageKey('views');
const MAX = 30;

export function savedViews() {
  try {
    const list = JSON.parse(window.localStorage.getItem(KEY));
    return Array.isArray(list) ? list.filter((v) => v && typeof v.name === 'string' && v.filters) : [];
  } catch (e) {
    return [];
  }
}
const keep = (list) => window.localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));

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

// (the order is no filter: a view keeps the order chosen now)
const filtersOf = () => {
  const { order, ...rest } = getFilters();
  return rest;
};

/** the views control in box; onApply after a view's filters are set */
export function mountViews(box, { onApply = () => {} } = {}) {
  let naming = false;
  const draw = () => {
    const views = savedViews();
    const builtIn = myRef() ? [{ name: 'Assigned to me', filters: { owners: ['me'] }, builtIn: true }] : [];
    const all = [...builtIn, ...views];
    if (naming) {
      const name = el('input', {
        type: 'text', class: 'ui-view-name', maxlength: '60', placeholder: 'Name of this view', 'aria-label': 'Name of this view',
      });
      const save = () => {
        const n = name.value.trim();
        if (!n) {
          name.focus();
          return;
        }
        keep([{ name: n, filters: filtersOf() }, ...views.filter((v) => v.name !== n)]);
        naming = false;
        draw();
      };
      name.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') save();
        if (e.key === 'Escape') {
          naming = false;
          draw();
        }
      });
      box.replaceChildren(name, el('button', { type: 'button', class: 'rs-btn', onclick: save }, 'Save view'), el('button', {
        type: 'button',
        class: 'rs-btn',
        onclick: () => {
          naming = false;
          draw();
        },
      }, 'Cancel'));
      name.focus();
      return;
    }
    const pick = el(
      'select',
      {
        class: 'ui-views',
        'aria-label': 'Saved views',
        onchange: (e) => {
          const v = all[Number(e.target.value)];
          if (!v) return;
          clearFilters();
          setFilters(v.filters);
          onApply(v);
          draw();
        },
      },
      el('option', { value: '' }, all.length ? 'Saved views…' : 'No saved views yet'),
      ...all.map((v, i) => el('option', { value: String(i) }, v.name)),
    );
    const del = views.length ? el('select', {
      class: 'ui-views-del',
      'aria-label': 'Delete a saved view',
      onchange: (e) => {
        const n = e.target.value;
        if (n) keep(views.filter((v) => v.name !== n));
        draw();
      },
    }, el('option', { value: '' }, 'Delete a view…'), ...views.map((v) => el('option', { value: v.name }, v.name))) : null;
    box.replaceChildren(...[pick, el('button', {
      type: 'button',
      class: 'rs-btn',
      title: 'Save the filters set now under a name (in this browser)',
      onclick: () => {
        naming = true;
        draw();
      },
    }, 'Save these filters'), del].filter(Boolean));
  };
  draw();
  return { draw };
}
