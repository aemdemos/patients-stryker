#!/usr/bin/env node
/*
 * Scope pages the live index leaves out (11 Dec 2026: /us/en/drafts/…) count as published when
 * Adobe's admin service says so (the publish times the backend reads every 10 minutes), so they
 * get their first shot like any other: the AOE team's page list has them published. A test AOE
 * member, removed after.
 * usage: node tools/review/backend/test/drafts-published.test.mjs [page]
 */
import { REVIEW } from '../../config.js';
import { TEST, actionUrl, webBase } from '../target.mjs';
import { testPerson } from './test-person.mjs';

const SPACE = REVIEW.space;
const PAGE = process.argv[2] || '/us/en/drafts/standardisation/operon-d860';
const admin = async (p) => (await (await fetch(actionUrl(TEST.ns), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ space: SPACE, ...p }) })).json()).body;
let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${String(detail).slice(0, 300)}`}`);
  if (!ok) failed += 1;
};
const aoe = await testPerson(admin, { name: 'tool test drafts published', paths: ['/'], days: 1, role: 'aoe' });
try {
  const body = await (await fetch(`${webBase(TEST.ns)}/pages?space=${SPACE}&fresh=1`, { headers: { 'x-review-invite': aoe.token } })).json();
  const pages = body.pages || [];
  const drafts = pages.filter((p) => p.path.includes('/drafts/'));
  const page = pages.find((p) => p.path === PAGE);
  check(`the page is in the scope (${PAGE})`, !!page, JSON.stringify(page));
  check('… and counts as published (Adobe\'s admin service publishes it; the live index leaves /drafts/ out)', page?.published === true, JSON.stringify(page));
  console.log(`  draft pages in the scope: ${drafts.length}, published: ${drafts.filter((p) => p.published).length}`);
  const times = await admin({ op: 'published' });
  check(`the publish times are read (${times?.pages} pages, last ${times?.at})`, (times?.pages || 0) > 0, JSON.stringify(times));
} finally {
  await admin({ op: 'person-forget', email: aoe.email, ...aoe.where });
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
