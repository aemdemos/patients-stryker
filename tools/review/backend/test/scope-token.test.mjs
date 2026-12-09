#!/usr/bin/env node
/*
 * The site token (9 Dec 2026): the backend reads the scope table behind the site login itself
 * (REVIEW_SITE_TOKEN, lib/scope.mjs), so the AOE team's pages answer that the copy is not in use,
 * with every row of the table, and the copy matches the table. A test AOE member, removed after.
 * usage: node tools/review/backend/test/scope-token.test.mjs [--api … --ns …]
 */
import { REVIEW } from '../../config.js';
import { TEST, actionUrl, webBase } from '../target.mjs';
import { testPerson } from './test-person.mjs';

const SPACE = REVIEW.space;
const admin = async (p) => (await (await fetch(actionUrl(TEST.ns), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ space: SPACE, ...p }) })).json()).body;
let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${String(detail).slice(0, 300)}`}`);
  if (!ok) failed += 1;
};

const aoe = await testPerson(admin, {
  name: 'tool test scope token', paths: ['/'], days: 1, role: 'aoe',
});
try {
  const r = await fetch(`${webBase(TEST.ns)}/pages?space=${SPACE}&fresh=1`, { headers: { 'x-review-invite': aoe.token } });
  const body = await r.json();
  check('the AOE team\'s page list answers', r.ok && Array.isArray(body.pages), r.status);
  check('… read from the table itself: the copy not in use', body.scopeCopy && body.scopeCopy.used === false, JSON.stringify(body.scopeCopy));
  const copy = await admin({ op: 'scope-copy' });
  check(`… the copy in step with the table (${body.pages?.length} pages, copy of ${copy?.at})`, !!copy?.hash && copy.hash === body.scopeCopy?.hash, JSON.stringify(copy).slice(0, 200));
} finally {
  await admin({ op: 'person-forget', email: aoe.email, ...aoe.where });
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
