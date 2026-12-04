/*
 * When each migrated page was last published and previewed (29 Nov 2026), as Adobe's admin
 * service says. The backend can't ask it (the site's login); the AOE team's browsers can (Sidekick
 * adds their login), so they hand the times over: the Status page (a bulk status job for the
 * site), the review page (the page opened), the "send back to the reviewer" check. Everyone,
 * reviewers included, gets them from here (the state action), for the label of the migrated side.
 * <space>/published.json { at, by, pages: { <path>: { live, preview } } } (ISO times, null: not yet)
 */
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
