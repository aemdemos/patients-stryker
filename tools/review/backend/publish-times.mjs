#!/usr/bin/env node
/*
 * The review's pages' exact publish and preview times (29 Nov 2026), for the migrated side's
 * label: a bulk status job of Adobe's admin service (this machine's credentials: Settings), kept
 * to the pages of the migration scope table (a local copy of the sheet's JSON), handed to a review
 * backend (admin op published). The AOE team's Status page does the same every 10 minutes
 * (published.js); this fills a backend at once, e.g. Production on the switch-over day.
 * usage: node tools/review/backend/publish-times.mjs <stage|production> <scope table JSON file>
 */
import { readFileSync, existsSync } from 'fs';
import { actionUrl, WORKSPACES } from './target.mjs';

const [where = 'stage', table = ''] = process.argv.slice(2);
if (!WORKSPACES[where] || !existsSync(table)) {
  console.log('usage: publish-times.mjs <stage|production> <scope table JSON file>');
  process.exit(2);
}
const ADMIN = 'https://admin.hlx.page/status/strykerenterprise/stryker-com/main';
const rows = JSON.parse(readFileSync(table, 'utf8')).data || [];
const inScope = new Set(rows.map((r) => String(r.eds || '').trim()).filter((p) => p.startsWith('/')));
const start = await (await fetch(`${ADMIN}/*`, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ paths: ['/*'], select: ['live', 'preview'] }),
})).json();
const self = start.links?.self;
if (!self) {
  console.log('the bulk status job could not be started', JSON.stringify(start).slice(0, 200));
  process.exit(1);
}
const poll = async (tries) => {
  await new Promise((ok) => { setTimeout(ok, 3000); });
  const job = await (await fetch(`${self}/details`)).json();
  return job.state === 'stopped' || tries <= 0 ? job : poll(tries - 1);
};
const job = await poll(100);
const iso = (t) => (t ? new Date(t).toISOString() : null);
const pages = {};
(job.data?.resources || []).filter((r) => inScope.has(r.path)).forEach((r) => {
  pages[r.path] = { live: iso(r.publishLastModified), preview: iso(r.previewLastModified) };
});
console.log(`job ${job.state}: ${(job.data?.resources || []).length} resources, ${Object.keys(pages).length} of the ${inScope.size} scope pages, ${Object.values(pages).filter((p) => p.live).length} published`);
const r = await (await fetch(actionUrl(WORKSPACES[where].ns), {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ op: 'published', space: 'main', pages }),
})).json();
console.log(where, JSON.stringify(r.body));
