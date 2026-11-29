/*
 * When the migrated pages were last published and previewed (29 Nov 2026). Only Adobe's admin
 * service knows exactly, and it answers people signed in to Sidekick: the AOE team's browsers
 * (Sidekick adds their login to these requests). They read the times and hand them to the review
 * backend (pages, op published), which gives them to everyone with a page's entries (state), for
 * the migrated side's label. Reviewers never ask Adobe themselves.
 */
import { call } from './store.js';

const ADMIN = 'https://admin.hlx.page';
const SITE = 'strykerenterprise/stryker-com/main';
const iso = (t) => (t ? new Date(t).toISOString() : null);

/** a page's last publish and preview ({ live, preview }, null: not yet), or null (not asked) */
export async function adminTimes(page) {
  try {
    const resp = await fetch(`${ADMIN}/status/${SITE}${page}`);
    if (!resp.ok) return null;
    const s = await resp.json();
    const at = (x) => (x?.status === 200 ? iso(x.lastModified) : null);
    return { live: at(s.live), preview: at(s.preview) };
  } catch (e) {
    return null;
  }
}

/** the times handed to the backend (the AOE team only) → { pages, changed } or null */
export async function handOverTimes(pages) {
  if (!pages || !Object.keys(pages).length) return null;
  const { status, body } = await call('pages', { method: 'POST', body: JSON.stringify({ op: 'published', pages }) });
  return status === 200 ? body : null;
}

/**
 * every page's times at once: a bulk status job of Adobe's admin service (a minute or so for the
 * site), → { <path>: { live, preview } } or null (not asked, not finished in time)
 */
export async function bulkTimes({ paths = ['/*'], waitMs = 180000 } = {}) {
  try {
    const start = await fetch(`${ADMIN}/status/${SITE}/*`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ paths, select: ['live', 'preview'] }),
    });
    if (!start.ok) return null;
    const self = (await start.json()).links?.self;
    if (!self) return null;
    const until = Date.now() + waitMs;
    // (asked every 3 seconds until the job has stopped, or the time is up)
    const poll = async () => {
      if (Date.now() > until) return null;
      await new Promise((ok) => { setTimeout(ok, 3000); });
      const resp = await fetch(`${self}/details`);
      const job = resp.ok ? await resp.json() : null;
      if (job?.state !== 'stopped') return poll();
      const out = {};
      (job.data?.resources || []).filter((r) => r.path && !/\.[a-z]+$/.test(r.path)).forEach((r) => {
        out[r.path] = { live: iso(r.publishLastModified), preview: iso(r.previewLastModified) };
      });
      return out;
    };
    return await poll();
  } catch (e) {
    return null;
  }
}
