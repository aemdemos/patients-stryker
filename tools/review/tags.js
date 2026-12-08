/*
 * Colour tags in the tools (7 Dec 2026): 8 fixed colours (threads.js TAG_COLOURS, light gray
 * first), several per page, shared by both sides for whatever they want them to mean. Each colour
 * may have a name (the Tags box on the status page; either side writes it); without one it is
 * just its colour. A page's tags are organisation entries (tag-<colour>: true / false), saved with
 * markOrg like groups; they change no status.
 * - setTagNames(names): the overview's tagNames { <colour>: { name, by, at } }
 * - tagLabel(colour): its name, else the colour's own name ("Red")
 * - tagDots(tags): the dots of a page's tags (one empty light-gray dot when none)
 * - openTagMenu(button, tags, onToggle): a menu of the 8 colours, ticked as the page has them;
 *   onToggle(colour, on) when one is clicked
 * - saveTagName(colour, name) → { ok, error }
 */
import { TAG_COLOURS } from './threads.js';
import { call } from './store.js';

export { TAG_COLOURS };
// (light gray first: the neutral one)
export const TAG_HEX = {
  gray: '#c9ced4',
  red: '#e5484d',
  orange: '#f76b15',
  yellow: '#ffc53d',
  green: '#30a46c',
  blue: '#0090ff',
  purple: '#8e4ec6',
  pink: '#e93d82',
};
const COLOUR_NAMES = {
  gray: 'Light gray',
  red: 'Red',
  orange: 'Orange',
  yellow: 'Yellow',
  green: 'Green',
  blue: 'Blue',
  purple: 'Purple',
  pink: 'Pink',
};

let names = {};
export function setTagNames(tagNames) {
  names = tagNames && typeof tagNames === 'object' ? tagNames : {};
}
export const tagName = (colour) => names[colour]?.name || '';
export const tagLabel = (colour) => tagName(colour) || COLOUR_NAMES[colour] || colour;

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  });
  children.flat().filter((c) => c !== null && c !== undefined && c !== false)
    .forEach((c) => e.append(c));
  return e;
}

/** one colour's dot */
export const tagDot = (colour, { empty = false } = {}) => el('span', {
  class: `ui-tag-dot${empty ? ' ui-tag-empty' : ''}`,
  style: empty ? '' : `--tag: ${TAG_HEX[colour]}`,
  title: empty ? 'No tags' : tagLabel(colour),
  'aria-hidden': 'true',
});

/** a page's tags as dots, in palette order (an empty light-gray one when none) */
export function tagDots(tags = []) {
  const on = TAG_COLOURS.filter((c) => tags.includes(c));
  return el(
    'span',
    { class: 'ui-tag-dots' },
    ...(on.length ? on.map((c) => tagDot(c)) : [tagDot('gray', { empty: true })]),
    el('span', { class: 'ui-visually-hidden' }, on.length ? `Tags: ${on.map(tagLabel).join(', ')}` : 'No tags'),
  );
}

// (one menu at a time, closed by a click elsewhere or Esc)
let openMenu = null;
function closeMenu() {
  if (!openMenu) return;
  openMenu.menu.remove();
  openMenu.button.setAttribute('aria-expanded', 'false');
  document.removeEventListener('mousedown', openMenu.outside, true);
  document.removeEventListener('keydown', openMenu.esc, true);
  openMenu = null;
}

/** the 8 colours to tick on and off for a page; onToggle(colour, on) */
export function openTagMenu(button, tags, onToggle) {
  const again = openMenu?.button === button;
  closeMenu();
  if (again) return;
  const have = new Set(tags || []);
  const menu = el('div', { class: 'ui-tag-menu', role: 'menu', 'aria-label': 'Tags' }, ...TAG_COLOURS.map((c) => {
    const item = el(
      'button',
      {
        type: 'button', role: 'menuitemcheckbox', class: 'ui-tag-item', 'aria-checked': String(have.has(c)),
      },
      tagDot(c),
      el('span', { class: 'ui-tag-name' }, tagLabel(c)),
      el('span', { class: 'ui-tag-tick', 'aria-hidden': 'true' }, have.has(c) ? '✓' : ''),
    );
    item.addEventListener('click', () => {
      const on = !have.has(c);
      if (on) have.add(c);
      else have.delete(c);
      item.setAttribute('aria-checked', String(on));
      item.querySelector('.ui-tag-tick').textContent = on ? '✓' : '';
      onToggle(c, on);
    });
    return item;
  }), el('p', { class: 'ui-tag-hint' }, 'Names: the Tags box on the status page'));
  document.body.append(menu);
  const r = button.getBoundingClientRect();
  const w = 240;
  menu.style.top = `${Math.round(Math.min(r.bottom + 4, window.innerHeight - menu.offsetHeight - 8))}px`;
  menu.style.left = `${Math.round(Math.max(8, Math.min(r.left, window.innerWidth - w - 8)))}px`;
  button.setAttribute('aria-expanded', 'true');
  const outside = (e) => {
    if (!menu.contains(e.target) && !button.contains(e.target)) closeMenu();
  };
  const esc = (e) => {
    if (e.key === 'Escape') {
      closeMenu();
      button.focus();
    }
  };
  document.addEventListener('mousedown', outside, true);
  document.addEventListener('keydown', esc, true);
  openMenu = {
    menu, button, outside, esc,
  };
  menu.querySelector('button')?.focus();
}

/** a colour's name set (empty: the colour without a name) → { ok, error } */
export async function saveTagName(colour, name) {
  const { status, body } = await call('overview', { method: 'POST', body: JSON.stringify({ op: 'tag-name', colour, name }) });
  if (status === 200) {
    names = { ...names };
    if (body.tag) names[colour] = body.tag;
    else delete names[colour];
    return { ok: true };
  }
  return { ok: false, error: body?.error?.message || String(status) };
}
