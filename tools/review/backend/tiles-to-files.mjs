#!/usr/bin/env node
/*
 * The first source shots into the backend's Files (the DA sign-in, 27 Nov 2026): they were kept
 * in Document Authoring (/review-snapshots-main, then /review/snapshots-main; deleted on 8 Dec 2026
 * once every version of Production and Stage was in Files: the script stays for the record), which only the branch preview serves, so the
 * published site (the reviewers' host since the DA sign-in) couldn't show them. For each page:
 * its first-shot versions (not yet in Files) from the history; each tile from the local capture
 * folder (the local capture of 23 Nov 2026, its scripts since removed), its SHA-256 checked against the history (the same picture that
 * was captured, or nothing is copied); uploaded through short-lived write links (admin op
 * tiles-upload); then the version marked as stored in Files (tiles-mark: every tile there).
 * Pages one after the other, a few tiles at a time; a page that fails is reported and left as it
 * was (its tiles keep coming from Document Authoring).
 * The tiles come from the local capture folder, or (--from-da <org/site/folder>, 29 Nov 2026: the
 * local folder was gone) from Document Authoring, where that capture uploaded them (the source
 * API; the same SHA-256 check). With --from-da, also the later shots kept there (a version with a
 * folder of its own, <page><dir>/<vp>/<file>: e.g. a refresh from before the backend took the
 * shots; 30 Nov 2026). --verify-only: every tile fetched and checked, nothing uploaded
 * or marked.
 * usage: node tools/review/backend/tiles-to-files.mjs <stage|production> <capture folder | ->
 *   <scope table, JSON (the DA sheet)> [--limit N] [--page /us/en/…]
 */
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import crypto from 'crypto';
import { actionUrl, WORKSPACES } from './target.mjs';

const [where = 'stage', folder = '', table = ''] = process.argv.slice(2);
const opt = (name) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : null;
};
const fromDa = opt('--from-da');
const verifyOnly = process.argv.includes('--verify-only');
if (!WORKSPACES[where] || (!fromDa && (!folder || !existsSync(folder))) || !existsSync(table)) {
  console.log('usage: tiles-to-files.mjs <stage|production> <capture folder> <scope table JSON> [--limit N] [--page /us/en/…]');
  process.exit(2);
}
const ns = WORKSPACES[where].ns;
const admin = async (p) => (await (await fetch(actionUrl(ns), {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ space: 'main', ...p }),
})).json()).body;

// the local folder of a page: its path without the slashes at either end
const dirOf = (page) => join(folder, page.replace(/^\/+|\/+$/g, ''));
// the scope's pages with a local capture (the first shots were taken of those)
const rows = JSON.parse(readFileSync(table, 'utf8')).data || [];
let pages = opt('--page') ? [opt('--page')]
  : [...new Set(rows.map((r) => String(r.eds || '').trim()).filter((p) => p.startsWith('/')))]
    .filter((p) => fromDa || existsSync(join(dirOf(p), '1440', 'meta.json')));
console.log(`${pages.length} pages${fromDa ? ` of the scope (tiles from Document Authoring: ${fromDa})` : ' with a local capture'}${verifyOnly ? ', verify only' : ''}`);
/** a tile's bytes: the local file, or Document Authoring's copy (source API) */
async function tileOf(page, vp, file, dir = '') {
  if (!fromDa) {
    const local = join(dirOf(page), String(vp), file);
    if (!existsSync(local)) throw new Error(`no local tile ${vp}/${file}`);
    return readFileSync(local);
  }
  const url = `https://admin.da.live/source/${fromDa}/${page.replace(/^\/+|\/+$/g, '')}${dir}/${vp}/${file}`;
  for (let i = 0; i < 3; i += 1) {
    const r = await fetch(url);
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    if (r.status === 404) throw new Error(`not in Document Authoring: ${vp}/${file}`);
    await new Promise((ok) => { setTimeout(ok, 2000 * (i + 1)); });
  }
  throw new Error(`Document Authoring didn't answer for ${vp}/${file}`);
}
const limit = Number(opt('--limit')) || pages.length;
pages = pages.slice(0, limit);
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
let copied = 0;
let skipped = 0;
const failed = [];
for (const page of pages) {
  const h = await admin({ op: 'shot-history', page });
  // (the first shots; from Document Authoring, the later ones kept there too)
  const first = (h?.versions || []).filter((v) => v.store !== 'files' && (!v.dir || fromDa));
  if (!first.length) {
    skipped += 1;
    continue;
  }
  try {
    for (const v of first) {
      // the local tiles, checked against the history
      const tiles = Object.entries(v.widths || {}).flatMap(([vp, w]) => (w.tiles || []).map((t) => ({ vp, ...t })));
      const local = [];
      for (const t of tiles) {
        const buf = await tileOf(page, t.vp, t.file, v.dir || '');
        if (t.sha256 && sha(buf) !== t.sha256) throw new Error(`${t.vp}/${t.file}: SHA-256 differs from the history`);
        local.push({ ...t, buf });
      }
      if (verifyOnly) {
        copied += 1;
        continue;
      }
      const { links, already } = await admin({ op: 'tiles-upload', page, id: v.id });
      if (already) continue;
      if (!links) throw new Error('no upload links');
      for (let i = 0; i < local.length; i += 4) {
        await Promise.all(local.slice(i, i + 4).map(async (t) => {
          const link = links.find((l) => String(l.vp) === String(t.vp) && l.file === t.file);
          const r = await fetch(link.url, {
            method: 'PUT', headers: { 'x-ms-blob-type': 'BlockBlob', 'content-type': 'image/jpeg' }, body: t.buf,
          });
          if (!r.ok) throw new Error(`${t.vp}/${t.file}: upload ${r.status}`);
        }));
      }
      const m = await admin({ op: 'tiles-mark', page, id: v.id });
      if (!m?.marked && !m?.already) throw new Error(`not marked: ${JSON.stringify(m).slice(0, 200)}`);
      copied += 1;
    }
  } catch (e) {
    failed.push({ page, error: String(e.message || e) });
  }
  if ((copied + skipped + failed.length) % 25 === 0) console.log(`… ${copied} ${verifyOnly ? 'verified' : 'copied'}, ${skipped} already / none, ${failed.length} failed`);
}
console.log(`${where}: ${copied} versions ${verifyOnly ? 'verified (all tiles there, SHA-256 as in the history)' : 'copied'}, ${skipped} pages with none to copy, ${failed.length} failed`);
failed.slice(0, 20).forEach((f) => console.log(`  ${f.page}: ${f.error}`));
process.exit(failed.length ? 1 : 0);
