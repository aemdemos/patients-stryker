/*
 * The QA checklist in the tools (14 Dec 2026, the customer's request): per page, which of the QA
 * notes' categories the team has checked (threads.js CHECK_CATEGORIES, the same names as the
 * notes' dropdown), so the customer's team keeps track of what was looked at already. Either side
 * ticks; who ticked and when shows next to each. Saved as organisation entries
 * (check-<category>: true / false), like the tags: no status depends on it.
 * - checkLabel(category): its name ("Content")
 * - checkCount(checks): "3 of 7 checked"
 * - checklistItems(checks, onToggle, when): the list of the review page's Checklist box
 * - checkFilter(filters, set, countLeft): the filter's controls (the status page and the tool):
 *   the categories, and "Not checked yet" (a page with one of them left) or "Checked" (all done)
 */
import { CHECK_CATEGORIES, NOTE_CATEGORIES } from './threads.js';

export { CHECK_CATEGORIES };
export const checkLabel = (category) => NOTE_CATEGORIES[category] || category;
/** how many of the categories are checked, in words */
export function checkCount(checks) {
  const n = CHECK_CATEGORIES.filter((c) => checks?.[c]).length;
  return `${n} of ${CHECK_CATEGORIES.length} checked`;
}

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== false && v !== null && v !== undefined) e.setAttribute(k, v === true ? '' : v);
  });
  children.flat().filter((c) => c !== null && c !== undefined && c !== false)
    .forEach((c) => e.append(c));
  return e;
}

/**
 * The checklist's lines: a tick per category, and who ticked it when.
 * @param {object} checks { <category>: { by, at, saving } }
 * @param {Function} onToggle (category, on) when a tick changes
 * @param {Function} when a time in words
 * @param {boolean} [readOnly] shown, not changed (no review link)
 */
export function checklistItems(checks, onToggle, when, readOnly = false) {
  return CHECK_CATEGORIES.map((c) => {
    const done = checks?.[c];
    const box = el('input', {
      type: 'checkbox', checked: !!done, disabled: readOnly, onchange: (e) => onToggle(c, e.target.checked),
    });
    let meta = '';
    if (done?.saving) meta = 'saving…';
    else if (done) meta = `${done.by || 'someone'}${done.at ? ` · ${when(done.at)}` : ''}`;
    return el(
      'li',
      { class: `rv-check-item${done ? ' rv-check-done' : ''}` },
      el('label', {}, box, el('span', { class: 'rv-check-name' }, checkLabel(c))),
      meta ? el('span', { class: 'rv-check-by' }, meta) : null,
    );
  });
}

/** the QA checklist filter's two ways, said plainly (18 Dec 2026) */
export const CHECK_MODES = [
  ['missing', 'Still to check', 'at least one of them not checked yet'],
  ['done', 'All checked', 'every one of them checked'],
];
/** the filter in words, for a summary or a chip: "Content still to check" */
export const checkFilterWords = (f) => `${f.checks.map(checkLabel).join(', ')} ${f.checkMode === 'done' ? 'all checked' : 'still to check'}`;

/**
 * The checklist filter's controls (18 Dec 2026: a plain question, "Still to check" or "All
 * checked", with what each means): which categories, and whether the pages shown are those with
 * one of them not checked yet or those with all of them checked.
 * @param {object} f the filters (batches.js getFilters)
 * @param {Function} set (change) the filters to change
 * @param {Function} [countLeft] (category) how many pages are not checked yet for it
 * @param {string} [prefix] the class prefix of the page it is on ('rv' or 'st')
 */
export function checkFilter(f, set, countLeft = null, prefix = 'rv') {
  const name = `${prefix}-checks-mode-${Math.random().toString(36).slice(2, 7)}`;
  const now = f.checkMode === 'done' ? 'done' : 'missing';
  // (the categories ticked now: each tick adds to them, even before the list is drawn again)
  let ticked = [...f.checks];
  const hint = el('small', { class: `${prefix}-checks-hint` }, 'Tick one or more categories below first.');
  const radios = [];
  const modes = el(
    'div',
    { class: `${prefix}-checks-mode`, role: 'radiogroup', 'aria-label': 'QA checklist: which pages' },
    el('p', { class: `${prefix}-checks-q` }, 'Show the pages where the categories ticked below are…'),
    ...CHECK_MODES.map(([value, label, help]) => {
      const radio = el('input', {
        type: 'radio', name, value, checked: now === value, onchange: () => set({ checkMode: value }),
      });
      radios.push(radio);
      return el('label', { class: `${prefix}-checks-way` }, radio, el('span', {}, el('b', {}, label), el('small', {}, help)));
    }),
    hint,
  );
  // (19 Dec 2026: the two ways do nothing without a category: greyed out until one is ticked)
  const sync = () => {
    radios.forEach((r) => { r.disabled = !ticked.length; });
    modes.classList.toggle(`${prefix}-checks-off`, !ticked.length);
    hint.hidden = ticked.length > 0;
  };
  const boxes = CHECK_CATEGORIES.map((c) => el('label', { class: `${prefix}-check ${prefix}-checks-cat` }, el('input', {
    type: 'checkbox',
    checked: f.checks.includes(c),
    'data-category': c,
    onchange: (e) => {
      ticked = ticked.filter((x) => x !== c);
      if (e.target.checked) ticked.push(c);
      sync();
      set({ checks: [...ticked] });
    },
  }), `${checkLabel(c)}${countLeft ? ` (${countLeft(c)} to check)` : ''}`));
  sync();
  return el('div', { class: `${prefix}-checks-filter` }, modes, el('div', { class: `${prefix}-checks-cats` }, ...boxes));
}
