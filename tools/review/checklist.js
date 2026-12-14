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

/**
 * The checklist filter's controls: which categories, and whether the pages shown are those not
 * checked yet for one of them or those checked for all of them.
 * @param {object} f the filters (batches.js getFilters)
 * @param {Function} set (change) the filters to change
 * @param {Function} [countLeft] (category) how many pages are not checked yet for it
 * @param {string} [prefix] the class prefix of the page it is on ('rv' or 'st')
 */
export function checkFilter(f, set, countLeft = null, prefix = 'rv') {
  const mode = el('select', {
    'aria-label': 'Checklist: which pages',
    class: `${prefix}-checks-mode`,
    onchange: (e) => set({ checkMode: e.target.value }),
  }, el('option', { value: 'missing' }, 'Not checked yet for one of'), el('option', { value: 'done' }, 'Checked for all of'));
  mode.value = f.checkMode === 'done' ? 'done' : 'missing';
  const boxes = CHECK_CATEGORIES.map((c) => el('label', { class: `${prefix}-check ${prefix}-checks-cat` }, el('input', {
    type: 'checkbox',
    checked: f.checks.includes(c),
    'data-category': c,
    onchange: (e) => {
      const now = f.checks.filter((x) => x !== c);
      set({ checks: e.target.checked ? [...now, c] : now });
    },
  }), `${checkLabel(c)}${countLeft ? ` (${countLeft(c)} left)` : ''}`));
  return el('div', { class: `${prefix}-checks-filter` }, mode, el('div', { class: `${prefix}-checks-cats` }, ...boxes));
}
