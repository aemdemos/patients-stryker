/*
 * The outage notice (3 Dec 2026), for the AOE team: when Adobe's file storage (App Builder Files)
 * fails and the backend's workaround takes over (statuses, chats and notes kept in the database),
 * the backend's answers carry `outage` (backend core.mjs outageOf; the AOE team only), and a card
 * in the bottom-left corner says so: since when, what may not work, and to check with the App
 * Builder team. Gone once Files has answered for 30 minutes; Hide hides it until another outage.
 * store.js `call` passes every answer's `outage` on as the window event `review-outage`.
 * mountOutage() on every page: bar.js, launch.js.
 */
import { storageKey } from './config.js';
import { lastOutage } from './store.js';

const HIDDEN_KEY = storageKey('outage-hidden');
const STATUS_URL = 'https://status.adobe.com/';

function el(tag, attrs = {}, ...children) {
  const n = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
  n.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
  return n;
}

// (a time today as 14:05, another day with its date)
function when(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const today = d.toDateString() === new Date().toDateString();
  return today
    ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}

function texts(o) {
  const parts = 'pictures in chats, the source screenshots and their refresh, the capture details on the status page and the scope table';
  if (o.ongoing) {
    return {
      title: 'Adobe\'s file storage is failing',
      lines: [
        `Since ${when(o.since)} the review's file storage (Adobe App Builder Files) keeps failing (last at ${when(o.last)}). The review runs on its database meanwhile: statuses, chats and QA notes are saved, but these may not work: ${parts}.`,
        o.temporaryKey ? `The sign-in had to use a temporary key from ${when(o.temporaryKey)}: everyone signed in before had to sign in again, and will once more when the storage is back.` : null,
        'Check with the App Builder team (Adobe support) before looking for a fault in the review.',
      ],
    };
  }
  return {
    title: 'Adobe\'s file storage was failing',
    lines: [
      `From ${when(o.since)} to ${when(o.last)} the review's file storage (Adobe App Builder Files) failed, and it seems to answer again. If ${parts} still don't work, check with the App Builder team.`,
      o.temporaryKey ? 'Sign-ins made while it failed end now: sign in again if asked.' : null,
    ],
  };
}

export default function mountOutage() {
  if (document.querySelector('.ui-outage')) return;
  const card = el('aside', { class: 'ui-outage', role: 'status', hidden: '' });
  document.body.append(card);
  let shown = '';
  const show = (o) => {
    const hidden = window.localStorage.getItem(HIDDEN_KEY) || '';
    if (!o || hidden === o.since) {
      card.hidden = true;
      shown = '';
      return;
    }
    const key = JSON.stringify(o);
    card.hidden = false;
    if (key === shown) return;
    shown = key;
    const t = texts(o);
    const hide = el('button', { type: 'button', class: 'ui-outage-hide', title: 'Hide this until another outage' }, 'Hide');
    hide.addEventListener('click', () => {
      window.localStorage.setItem(HIDDEN_KEY, o.since);
      card.hidden = true;
    });
    card.classList.toggle('ui-outage-over', !o.ongoing);
    card.replaceChildren(
      el('div', { class: 'ui-outage-head' }, el('b', {}, t.title), hide),
      ...t.lines.filter(Boolean).map((line) => el('p', {}, line)),
      el('p', {}, el('a', { href: STATUS_URL, target: '_blank', rel: 'noopener' }, 'Adobe status ↗')),
    );
  };
  window.addEventListener('review-outage', (e) => show(e.detail));
  if (lastOutage() !== undefined) show(lastOutage());
}
