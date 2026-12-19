/*
 * Review tool: a filter of several choices (15 Dec 2026), the same on the status page and in the
 * review tool's filter panel: a button saying what is chosen ("Template: All", "Owner: Me, Ana
 * +2"), opening a list of ticks with a search box on top (words of a choice's name) and Clear. None
 * ticked: all. Chosen ticks stay chosen while the search hides them. Closes on Esc and on a click
 * elsewhere. inline: the list opens in place (in the tool's filter panel, which scrolls), not over
 * the page.
 */

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (v === null || v === undefined || v === false) return;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  });
  children.flat().filter((c) => c !== null && c !== undefined && c !== false)
    .forEach((c) => e.append(c));
  return e;
}

const SHOW_NAMES = 2;
/** batch → batches, tag → tags */
export const plural = (w) => (/(s|x|ch|sh)$/.test(w) ? `${w}es` : `${w}s`);

// (a click elsewhere closes every open one: one listener for all of them, however often a panel
// draws them again)
let listening = false;
function closeOnClickElsewhere() {
  if (listening) return;
  listening = true;
  document.addEventListener('click', (e) => {
    document.querySelectorAll('details.ui-ms[open]').forEach((d) => {
      if (!d.contains(e.target)) d.open = false;
    });
  });
}

/**
 * name: what is filtered ("Template"); choices [{ value, label, short?, dot? }] (short: the name in
 * the button, without the counts; dot: a colour shown before the name, a tag's); picked: the
 * values chosen; onChange(values): after each tick, in the choices' order; cls: an extra
 * class (the field's own, e.g. st-f-template)
 * → { el, update({ choices?, picked? }), picked }
 */
export default function multiSelect({
  name, choices = [], picked = [], onChange, cls = '', inline = false,
}) {
  let list = choices;
  let chosen = new Set(picked);
  const summary = el('summary', { class: 'ui-ms-sum' });
  const search = el('input', {
    type: 'search', class: 'ui-ms-search', placeholder: `Search ${plural(name.toLowerCase())}`, 'aria-label': `Search the ${name.toLowerCase()} choices`,
  });
  const items = el('div', { class: 'ui-ms-list', role: 'group', 'aria-label': name });
  const none = el('p', { class: 'ui-ms-none', hidden: true }, 'Nothing matches.');
  const clear = el('button', { type: 'button', class: 'ui-ms-clear' }, 'Clear');
  const box = el(
    'details',
    { class: `ui-ms${inline ? ' ui-ms-inline' : ''}${cls ? ` ${cls}` : ''}`, 'data-filter': name.toLowerCase() },
    summary,
    el('div', { class: 'ui-ms-body' }, el('div', { class: 'ui-ms-top' }, search, clear), items, none),
  );
  const ordered = () => list.map((c) => c.value).filter((v) => chosen.has(v));
  const drawSummary = () => {
    const names = list.filter((c) => chosen.has(c.value)).map((c) => c.short ?? c.label);
    const more = names.length - SHOW_NAMES;
    summary.textContent = `${name}: ${names.length ? `${names.slice(0, SHOW_NAMES).join(', ')}${more > 0 ? ` +${more}` : ''}` : 'All'}`;
    summary.title = names.length ? `${name}: ${names.join(', ')}` : `${name}: all (none ticked)`;
    summary.classList.toggle('ui-ms-on', names.length > 0);
    clear.disabled = !names.length;
  };
  const filterList = () => {
    const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    [...items.children].forEach((row) => {
      const hit = words.every((w) => row.dataset.text.includes(w));
      row.hidden = !hit;
      if (hit) shown += 1;
    });
    none.hidden = shown > 0 || !list.length;
  };
  const drawList = () => {
    // (a tick in use keeps its focus)
    const focused = items.contains(document.activeElement) ? document.activeElement.value : null;
    items.replaceChildren(...list.map((c) => el('label', { class: 'ui-ms-item', 'data-text': `${c.label} ${c.short ?? ''}`.toLowerCase() }, el('input', {
      type: 'checkbox',
      value: c.value,
      checked: chosen.has(c.value),
      onchange: (e) => {
        if (e.target.checked) chosen.add(c.value);
        else chosen.delete(c.value);
        drawSummary();
        onChange(ordered());
      },
    }), c.dot ? el('span', {
      class: 'ui-tag-dot', style: `--tag: ${c.dot}`, 'aria-hidden': 'true',
    }) : null, el('span', {}, c.label))));
    if (focused !== null) items.querySelector(`input[value="${CSS.escape(focused)}"]`)?.focus();
    filterList();
  };
  search.addEventListener('input', filterList);
  search.addEventListener('keydown', (e) => {
    // (Enter ticks the only choice left)
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const left = [...items.children].filter((r) => !r.hidden);
    if (left.length === 1) left[0].querySelector('input').click();
  });
  clear.addEventListener('click', () => {
    chosen = new Set();
    items.querySelectorAll('input').forEach((i) => { i.checked = false; });
    drawSummary();
    onChange([]);
  });
  box.addEventListener('toggle', () => {
    if (box.open) search.focus();
    else {
      search.value = '';
      filterList();
    }
  });
  box.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !box.open) return;
    e.stopPropagation();
    box.open = false;
    summary.focus();
  });
  closeOnClickElsewhere();
  drawSummary();
  drawList();
  return {
    el: box,
    get picked() { return ordered(); },
    /** new choices (counts changed) or chosen values (the filters changed elsewhere) */
    update({ choices: c, picked: p } = {}) {
      if (c) list = c;
      if (p) chosen = new Set(p);
      drawSummary();
      if (c) drawList();
      else items.querySelectorAll('input').forEach((i) => { i.checked = chosen.has(i.value); });
    },
  };
}
