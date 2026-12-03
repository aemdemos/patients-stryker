/*
 * The review's top bar on every page (25 Nov 2026): the brand (to the start page), the tools in
 * the order of the work (Summary, Status, Review tool; People for the AOE team), who you are
 * (a red AOE team chip or a blue Reviewer chip), then ⓘ (help.js; the brand opens the start
 * page). DOM only.
 * mountBar(page, bar) → { setRole(role, name) }; page: review | status | summary | people
 * The AOE team's name opens a menu (3 Dec 2026): View as a reviewer (test), on this very page;
 * back to their own view while testing; Sign in again. The backend gives the other session
 * (signin ?as=reviewer | aoe); the page opens with it where that view is, as the sign-in page
 * opens them: reviewers on the published site (.aem.live), the AOE team on the branch preview
 * (.aem.page); elsewhere (localhost) on the same address.
 */
import { mountHelp } from './help.js';
import { call, signInUrl } from './store.js';
import { REVIEW } from './config.js';
import mountOutage from './outage.js';

const css = document.createElement('link');
css.rel = 'stylesheet';
css.href = './ui.css';
// (first in the head: the pages' own stylesheets refine it)
if (!document.querySelector('link[href="./ui.css"]')) document.head.prepend(css);

const el = (tag, attrs = {}, ...children) => {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? '' : v);
  });
  children.filter((c) => c !== null && c !== undefined && c !== false).forEach((c) => e.append(c));
  return e;
};

// the order of the work: where things stand, the list of pages, each page
export const TOOLS = [
  { key: 'summary', href: './summary.html', label: 'Summary' },
  { key: 'status', href: './status.html', label: 'Status' },
  { key: 'review', href: './index.html', label: 'Review tool' },
  {
    key: 'people', href: './people.html', label: 'People', aoe: true,
  },
];

export function mountBar(page, bar) {
  bar.classList.add('ui-bar');
  const brand = el(
    'a',
    { class: 'ui-brand', href: './launch.html', title: 'The start page' },
    el('span', { class: 'ui-mark', 'aria-hidden': 'true' }),
    el('span', {}, el('b', {}, 'Adobe'), ' ', el('span', { class: 'ui-brand-name' }, 'Review')),
  );
  const nav = el('nav', { class: 'ui-nav', 'aria-label': 'The review' }, ...TOOLS.map((t) => el('a', {
    class: `ui-nav-${t.key}`,
    href: t.href,
    'aria-current': t.key === page ? 'page' : null,
    hidden: t.aoe,
  }, t.label)));
  const who = el('span', { class: 'ui-who', hidden: true });
  const menu = el('div', { class: 'ui-who-menu', role: 'menu', hidden: true });
  bar.prepend(brand, nav);
  bar.append(who);
  document.body.append(menu);
  mountOutage();
  const help = mountHelp(page, bar);
  let shown = '';
  // (this page where the other view is, with its session; the People page, the AOE team's only,
  // goes to the status page)
  const addressFor = (as, session) => {
    const u = new URL(window.location.href);
    u.hostname = u.hostname.replace(/\.aem\.(page|live)$/, as === 'reviewer' ? '.aem.live' : '.aem.page');
    if (as === 'reviewer' && page === 'people') u.pathname = u.pathname.replace(/people\.html$/, 'status.html');
    const hash = new URLSearchParams(u.hash.slice(1));
    hash.set('session', session);
    u.hash = hash.toString();
    return u;
  };
  const switchTo = async (as, item) => {
    menu.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    item.textContent = 'Switching…';
    const { status, body } = await call(`signin?as=${as}&space=${encodeURIComponent(REVIEW.space)}`).catch(() => ({ status: 0 }));
    if (status !== 200 || !body?.session) {
      item.textContent = body?.error?.message || 'The view couldn\'t be switched just now: try again.';
      menu.querySelectorAll('button').forEach((b) => { b.disabled = false; });
      return;
    }
    const to = addressFor(as, body.session);
    const here = new URL(window.location.href);
    window.location.assign(to);
    // (the same address but the session: only the hash changed, so the page loads again by hand)
    const same = to.origin === here.origin && to.pathname === here.pathname;
    if (same && to.search === here.search) window.location.reload();
  };
  const close = () => {
    menu.hidden = true;
    who.querySelector('.ui-who-btn')?.setAttribute('aria-expanded', 'false');
  };
  const open = (button) => {
    const r = button.getBoundingClientRect();
    menu.style.top = `${Math.round(r.bottom + 6)}px`;
    menu.style.right = `${Math.round(window.innerWidth - r.right)}px`;
    menu.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    menu.querySelector('button, a')?.focus();
  };
  document.addEventListener('mousedown', (e) => {
    if (!menu.hidden && !menu.contains(e.target) && !who.contains(e.target)) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) {
      close();
      who.querySelector('.ui-who-btn')?.focus();
    }
  });
  return {
    setRole(role, name) {
      const aoe = role === 'aoe';
      help.setRole(role);
      nav.querySelector('.ui-nav-people').hidden = !aoe;
      // (drawn again only when it changes: the pages call this on every update)
      const key = `${aoe}|${name || ''}`;
      if (key === shown) return;
      shown = key;
      // (an AOE member testing as a reviewer: said plainly; view only on Production)
      const testing = /\(testing as reviewer\)$/.test(name || '');
      const parts = [
        name ? el('span', { class: 'ui-who-name' }, testing ? name.replace(/ \(testing as reviewer\)$/, '') : name) : null,
        el('span', { class: `ui-role ui-role-${aoe ? 'aoe' : 'reviewer'}` }, aoe ? 'AOE team' : 'Reviewer'),
        testing ? el('span', { class: 'ui-testing', title: 'An AOE member seeing the review as a reviewer does. On the live review nothing is saved, unless the developers opened it for testing (then what you write carries "(testing as reviewer)" and is removed after).' }, 'Test') : null,
      ].filter(Boolean);
      // (the AOE team, testing or not: a menu to switch the view; reviewers: just who they are)
      if (aoe || testing) {
        const button = el('button', {
          type: 'button', class: 'ui-who-btn', 'aria-haspopup': 'menu', 'aria-expanded': 'false', title: 'Switch view, or sign in again',
        }, ...parts, el('span', { class: 'ui-who-caret', 'aria-hidden': 'true' }, '▾'));
        button.addEventListener('click', () => (menu.hidden ? open(button) : close()));
        who.replaceChildren(button);
        const item = (text, note, onclick) => {
          const b = el('button', { type: 'button', role: 'menuitem', class: 'ui-who-item' }, el('b', {}, text), note ? el('small', {}, note) : null);
          b.addEventListener('click', () => onclick(b));
          return b;
        };
        menu.replaceChildren(...[
          aoe ? item('View as a reviewer (test)', `This page as a reviewer sees it${REVIEW.backendEnv === 'production' ? '; on the live review nothing is saved' : ''}.`, (b) => switchTo('reviewer', b)) : null,
          testing ? item('Back to my AOE team view', 'This page with your own rights again.', (b) => switchTo('aoe', b)) : null,
          el('a', { role: 'menuitem', class: 'ui-who-item', href: signInUrl() }, el('b', {}, 'Sign in again'), el('small', {}, 'The sign-in page, through Document Authoring.')),
        ].filter(Boolean));
      } else who.replaceChildren(...parts);
      who.hidden = false;
    },
  };
}
