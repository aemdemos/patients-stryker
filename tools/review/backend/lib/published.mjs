/*
 * When each migrated page was last published and previewed (29 Nov 2026), as Adobe's admin
 * service says. Since 9 Dec 2026 the backend asks it itself, every 10 minutes (a bulk status job
 * for the site with the Admin API key, core.mjs adminKey; admin op published-refresh, scheduled
 * by lib/runtime.mjs). The AOE team's browsers still hand over what they read (Sidekick adds
 * their login): the Status page (a bulk status job), the review page (the page opened), the
 * "send back to the reviewer" check. Everyone, reviewers included, gets them from here (the state
 * action), for the label of the migrated side.
 * <space>/published.json { at, by, pages: { <path>: { live, preview } } } (ISO times, null: not yet)
 */
import { SPACES, adminKey } from './core.mjs';

const fileOf = (space) => `${space === 'std' ? '' : `${space}/`}published.json`;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const KEEP_MS = 60 * 1000;
const kept = new Map();

/** every page's times (kept a minute in a warm container: every page load asks) */
export async function readPublished(files, space, { fresh = false } = {}) {
  const k = kept.get(space);
  if (!fresh && k && Date.now() - k.at < KEEP_MS) return k.data;
  let data = { pages: {} };
  try {
    data = JSON.parse((await files.read(fileOf(space))).toString());
  } catch (e) {
    data = { pages: {} };
  }
  kept.set(space, { at: Date.now(), data });
  return data;
}

/** the times handed over, merged with the kept ones → { pages (how many), changed } */
export async function writePublished(files, space, pages, by) {
  const clean = (v) => (typeof v === 'string' && ISO.test(v) ? v : null);
  const given = Object.entries(pages || {})
    .filter(([path, v]) => typeof path === 'string' && path.startsWith('/') && path.length < 400 && v && typeof v === 'object')
    .slice(0, 20000);
  const data = await readPublished(files, space, { fresh: true });
  let changed = 0;
  given.forEach(([path, v]) => {
    const next = { live: clean(v.live), preview: clean(v.preview) };
    const before = data.pages[path];
    if (!before || before.live !== next.live || before.preview !== next.preview) {
      data.pages[path] = next;
      changed += 1;
    }
  });
  if (changed) {
    const out = { at: new Date().toISOString(), by, pages: data.pages };
    await files.write(fileOf(space), JSON.stringify(out));
    kept.set(space, { at: Date.now(), data: out });
  }
  return { pages: Object.keys(data.pages).length, changed };
}

const iso = (t) => (t ? new Date(t).toISOString() : null);
const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

/**
 * every page's times from Adobe's admin service (a bulk status job of the whole site, a minute
 * or so), those of the given pages kept (the review's: the site has fragments, drafts, …)
 * → { pages, changed, asked, took } or { skipped } (no key, no status address) or throws
 */
export async function refreshPublished(files, space, paths, { waitMs = 240000 } = {}) {
  const url = SPACES[space]?.status;
  const key = adminKey();
  if (!url) return { skipped: 'the space has no status address' };
  if (!key) return { skipped: 'no Admin API key (REVIEW_ADMIN_KEY)' };
  const started = Date.now();
  const headers = { 'x-auth-token': key };
  const start = await fetch(`${url}/*`, {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json' },
    body: JSON.stringify({ paths: ['/*'], select: ['live', 'preview'] }),
  });
  if (!start.ok) throw new Error(`status job: ${start.status} ${start.headers.get('x-error') || ''}`.trim());
  const self = (await start.json()).links?.self;
  if (!self || !self.startsWith('https://admin.hlx.page/')) throw new Error('status job: no job address');
  let job = null;
  while (Date.now() - started < waitMs) {
    await wait(3000);
    const resp = await fetch(`${self}/details`, { headers });
    job = resp.ok ? await resp.json() : null;
    if (job?.state === 'stopped') break;
  }
  if (job?.state !== 'stopped') throw new Error(`status job: not finished in ${Math.round(waitMs / 1000)} s`);
  const wanted = new Set(paths);
  const times = {};
  (job.data?.resources || []).filter((r) => wanted.has(r.path)).forEach((r) => {
    times[r.path] = { live: iso(r.publishLastModified), preview: iso(r.previewLastModified) };
  });
  const written = await writePublished(files, space, times, { name: 'the backend (schedule)' });
  return { ...written, asked: Object.keys(times).length, took: Date.now() - started };
}
