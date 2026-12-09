#!/usr/bin/env node
/*
 * Page statuses imported (30 Nov 2026), e.g. from the spreadsheet the review used before the
 * tool: a CSV / TSV / JSON export with a page column (the stryker.com address or the EDS path), a
 * status column (In review, Send to the AOE team / Waiting for the AOE team, Approved, Skip,
 * Waiting for the reviewer, Not reviewed yet …) and, if it has one, who set it. Through the
 * backend's private admin action `page-states` (the workspace credential is added by the
 * environment): each page matched through the migration scope table, each status written with the
 * side that sets it (reviewers' statuses as the reviewer named, "Send back" as the AOE team), the
 * usual rev check.
 *   A dry run unless --apply: what would change, what is already so, and what isn't understood.
 *   --apply writes them (tagged with the import's id) and saves the statuses before in
 *   migration-work/status-imports/<id>.json; --undo <that file> puts those back exactly: a page
 *   that had none is not reviewed yet again (the import's entry removed), one that had a status
 *   gets it back with the name of whoever set it; a page changed since the import stays as it is.
 * usage: node tools/review/import-statuses.mjs <export.csv|.tsv|.json> [--by "Name"]
 *   [--target stage|production] [--apply] [--import <id>]
 *        node tools/review/import-statuses.mjs --undo migration-work/status-imports/<id>.json
 *   [--target …] [--apply]
 * Columns (any case): page | url | path | address | source | eds; status | state; by | reviewer |
 *   name | who. --by: the name for rows without one.
 */
import {
  readFileSync, writeFileSync, mkdirSync, existsSync,
} from 'fs';
import { basename } from 'path';
import { actionUrl, WORKSPACES } from './backend/target.mjs';

const args = process.argv.slice(2);
const opt = (name, fallback = '') => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const where = opt('--target', 'stage');
const apply = args.includes('--apply');
const undo = opt('--undo');
const file = undo || args.find((a, i) => !a.startsWith('--') && !['--by', '--target', '--import', '--undo'].includes(args[i - 1]));
if (!WORKSPACES[where] || !file || !existsSync(file)) {
  console.log('usage: import-statuses.mjs <export.csv|.tsv|.json> [--by "Name"] [--target stage|production] [--apply] [--import <id>]');
  console.log('       import-statuses.mjs --undo migration-work/status-imports/<id>.json [--target …] [--apply]');
  process.exit(2);
}

/** a CSV or TSV text → rows of cells (quotes, doubled quotes and line breaks in quotes kept) */
function cellsOf(text, sep) {
  const out = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cell);
      out.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    out.push(row);
  }
  return out.filter((r) => r.some((x) => x.trim()));
}

/** the export → [{ page, status, by }] */
function rowsOf(path) {
  const text = readFileSync(path, 'utf8').replace(/^﻿/, '');
  let objects;
  if (/\.json$/i.test(path)) {
    const json = JSON.parse(text);
    objects = Array.isArray(json) ? json : (json.data || json.rows || []);
  } else {
    const sep = /\.tsv$/i.test(path) || (text.split('\n')[0].includes('\t') && !/\.csv$/i.test(path)) ? '\t' : ',';
    const [head, ...body] = cellsOf(text, sep);
    objects = body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
  }
  const pick = (o, names) => {
    const key = Object.keys(o).find((k) => names.includes(k.trim().toLowerCase()));
    return key ? String(o[key] ?? '').trim() : '';
  };
  return objects.map((o) => ({
    page: pick(o, ['page', 'url', 'path', 'address', 'source', 'eds']),
    status: pick(o, ['status', 'state']),
    by: pick(o, ['by', 'reviewer', 'name', 'who']),
  })).filter((r) => r.page);
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
const day = new Date().toISOString().slice(0, 10);
let rows;
let importId;
let by = opt('--by');
let undone = null;
if (undo) {
  undone = JSON.parse(readFileSync(undo, 'utf8'));
  // (the pages that had a status: it back; the others: the import's entries removed, below)
  rows = undone.rows.map((r) => ({ page: r.page, status: r.had ? r.before : '', by: r.byBefore || `undo of ${undone.import}` }));
  importId = `${undone.import}-undo`.slice(0, 67);
  by = by || `undo of ${undone.import}`;
  console.log(`undo of ${undone.import} (${undone.target}, ${undone.at}): ${rows.length} pages back to their status before`);
} else {
  rows = rowsOf(file);
  importId = opt('--import', `import:${day}-${slug(basename(file).replace(/\.[a-z]+$/i, ''))}`);
}
if (!rows.length) {
  console.log('no rows with a page in the file (columns: page/url/path/address/source/eds, status/state, by/reviewer/name/who)');
  process.exit(1);
}
console.log(`${apply ? 'IMPORT' : 'dry run'} ${importId} into ${where}: ${rows.length} rows`);

const CHUNK = 3000;
const all = [];
let saved = 0;
const conflicts = [];
for (let i = 0; i < rows.length; i += CHUNK) {
  const resp = await fetch(actionUrl(WORKSPACES[where].ns), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      op: 'page-states',
      space: 'main',
      rows: rows.slice(i, i + CHUNK),
      by,
      import: importId,
      // (an undo writes only the statuses that were there before; the rest: removed below)
      apply: apply && !undone,
      ...(undone ? { onlyFrom: undone.import } : {}),
    }),
  });
  const body = resp.ok ? (await resp.json()).body : null;
  if (!body || body.error) {
    console.log(`refused: ${body?.error?.message || resp.status}`);
    process.exit(1);
  }
  all.push(...body.rows.map((r) => ({ ...r, row: r.row + i })));
  saved += body.saved;
  conflicts.push(...body.conflicts);
}

const problems = all.filter((r) => r.problem);
const changes = all.filter((r) => !r.problem && !r.same);
const same = all.filter((r) => !r.problem && r.same);
const name = (s) => (s === '' ? 'no status' : s);
console.log(`\n${changes.length} to change, ${same.length} already so, ${problems.length} not imported`);
changes.forEach((r) => console.log(`  ${r.page}: ${name(r.before)} → ${name(r.to)} (by ${r.by})`));
if (problems.length) {
  console.log('\nnot imported:');
  problems.forEach((r) => console.log(`  row ${r.row}: ${r.from} (${r.status || 'no status'}): ${r.problem}`));
}
if (!apply) {
  console.log('\nnothing written (a dry run): add --apply to write these');
  process.exit(0);
}
if (undone) {
  // the pages that had a status: put back; then every entry still the import's removed (the
  // pages that had none: not reviewed yet again)
  const back = undone.rows.filter((r) => r.had && changes.some((c) => c.page === r.page));
  const post = async (body) => (await (await fetch(actionUrl(WORKSPACES[where].ns), {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ space: 'main', ...body }),
  })).json()).body;
  if (back.length) {
    const r = await post({
      op: 'page-states', rows: back.map((x) => ({ page: x.page, status: x.before, by: x.byBefore || by })), by, import: importId, apply: true, onlyFrom: undone.import,
    });
    saved = r.saved;
  }
  const purged = await post({ op: 'purge-invite', id: undone.import });
  await post({ op: 'rebuild-summary' });
  console.log(`\n${saved} status${saved === 1 ? '' : 'es'} put back, ${purged.deleted} imported entr${purged.deleted === 1 ? 'y' : 'ies'} removed (those pages: not reviewed yet again)`);
  process.exit(0);
}
console.log(`\n${saved} of ${changes.length} written${conflicts.length ? `; changed meanwhile, not written (run again): ${conflicts.join(', ')}` : ''}`);
if (!undo && saved) {
  mkdirSync('migration-work/status-imports', { recursive: true });
  const out = `migration-work/status-imports/${importId.replace(/^import:/, '')}.json`;
  writeFileSync(out, JSON.stringify({
    at: new Date().toISOString(),
    import: importId,
    target: where,
    rows: changes.filter((r) => !conflicts.includes(r.page)).map((r) => ({
      page: r.page, before: r.before, had: r.had, byBefore: r.byBefore, to: r.to,
    })),
  }, null, 2));
  console.log(`the statuses before: ${out} (--undo ${out} puts them back)`);
}
process.exit(conflicts.length ? 1 : 0);
