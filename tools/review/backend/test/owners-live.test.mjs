#!/usr/bin/env node
/*
 * Owners on the deployed backend (2 Dec 2026, Stage): each side's owner of a page, a person's
 * code. The AOE team assigns both sides, a reviewer only the reviewers' owner; an owner must be a
 * person of the review, of that side, whose pages include the page; the overview gives the
 * owners, the people by code (names, never emails) and the viewer's own code; clearing works.
 * Test people (an AOE member, a reviewer, a reviewer for another area) and a page nobody used;
 * everything removed after.
 * usage: node tools/review/backend/test/owners-live.test.mjs
 */
import { REVIEW } from '../../config.js';
import { TEST, actionUrl, webBase } from '../target.mjs';
import { testPerson, dropPerson } from './test-person.mjs';

const SPACE = REVIEW.space;
const admin = async (p) => (await (await fetch(actionUrl(TEST.ns), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ space: SPACE, ...p }) })).json()).body;
let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${String(detail).slice(0, 300)}`}`);
  if (!ok) failed += 1;
};
const web = webBase(TEST.ns);
// (a page nobody wrote on: batch, group and representative entries don't count, every Stage
// page is in a batch since 2 Dec 2026)
const ORG = ['batch', 'group', 'representative'];
const used = new Set((await admin({ op: 'export' })).rows.filter((r) => !ORG.includes(r.kind)).map((r) => r.page));
const live = await (await fetch('https://main--stryker-com--strykerenterprise.aem.live/us/en/query-index.json?limit=2000')).json();
const PAGE = live.data.map((p) => p.path).filter((p) => !used.has(p) && p.startsWith('/us/en/about/')).sort()[0];
console.log(`test page: ${PAGE}`);
const aoe = await testPerson(admin, {
  name: 'tool test owners AOE', role: 'aoe', paths: ['/'], space: SPACE,
});
const rev = await testPerson(admin, { name: 'tool test owners reviewer', paths: ['/us/en/about'], space: SPACE });
const other = await testPerson(admin, { name: 'tool test owners elsewhere', paths: ['/us/en/trauma'], space: SPACE });
const headers = (who) => ({ 'x-review-invite': who.token, 'content-type': 'application/json', origin: 'http://localhost:3223' });
const overview = async (who) => (await fetch(`${web}/overview`, { headers: headers(who) })).json();
const save = async (who, kind, value) => {
  const r = await fetch(`${web}/save`, {
    method: 'POST',
    headers: headers(who),
    body: JSON.stringify({ page: PAGE, changes: [{ page: PAGE, item: 'page', kind, value: JSON.stringify(value), rev: 0 }] }),
  });
  return { status: r.status, body: await r.json() };
};
try {
  // (the backend keeps the people list for 10 seconds: the new test people after that)
  await new Promise((ok) => { setTimeout(ok, 11000); });
  const o1 = await overview(aoe);
  const codeOf = (name) => Object.entries(o1.people || {}).find(([, p]) => p.name === name)?.[0];
  const aoeRef = codeOf('tool test owners AOE');
  const revRef = codeOf('tool test owners reviewer');
  const otherRef = codeOf('tool test owners elsewhere');
  check('overview: the people by code, names only (no emails)', aoeRef && revRef && otherRef && !JSON.stringify(o1.people).includes('@'), JSON.stringify(o1.people).slice(0, 200));
  check('overview: my own code', o1.me === aoeRef, `${o1.me} vs ${aoeRef}`);
  let r = await save(aoe, 'owner-aoe', aoeRef);
  check('the AOE team assigns an AOE owner (itself)', r.status === 200 && r.body.results?.[0]?.ok, JSON.stringify(r.body));
  r = await save(aoe, 'owner-reviewer', revRef);
  check('… and a reviewers\' owner', r.status === 200 && r.body.results?.[0]?.ok, JSON.stringify(r.body));
  r = await save(rev, 'owner-aoe', aoeRef);
  check('a reviewer can\'t assign an AOE owner', r.status === 403, JSON.stringify(r));
  r = await save(rev, 'owner-reviewer', revRef);
  check('a reviewer assigns a reviewers\' owner (itself)', r.status === 200 && r.body.results?.[0]?.ok, JSON.stringify(r.body));
  r = await save(aoe, 'owner-aoe', revRef);
  check('an AOE owner must be an AOE member', r.status === 400 && /AOE team/.test(r.body.error?.message), JSON.stringify(r.body));
  r = await save(aoe, 'owner-reviewer', otherRef);
  check('an owner\'s pages must include the page', r.status === 400 && /don't include/.test(r.body.error?.message), JSON.stringify(r.body));
  r = await save(aoe, 'owner-reviewer', 'abcdef123456');
  check('an unknown code is refused', r.status === 400 && /not part of this review/.test(r.body.error?.message), JSON.stringify(r.body));
  r = await save(aoe, 'owner-reviewer', 'bob@example.com');
  check('an email is no code', r.status === 400 && r.body.error?.code === 'bad-org', JSON.stringify(r.body));
  const o2 = await overview(rev);
  const mine = o2.pages?.find((p) => p.page === PAGE);
  check('the reviewer\'s overview: the page with both owners, my code', mine?.owners?.aoe === aoeRef && mine?.owners?.reviewer === revRef && o2.me === revRef, JSON.stringify({ owners: mine?.owners, me: o2.me }));
  check('… the AOE owner\'s name, no emails anywhere', o2.people?.[aoeRef]?.name === 'tool test owners AOE' && !JSON.stringify(o2).includes('@example.com'), JSON.stringify(o2.people?.[aoeRef]));
  r = await save(aoe, 'owner-reviewer', null);
  const o3 = await overview(aoe);
  check('clearing an owner', r.status === 200 && o3.pages?.find((p) => p.page === PAGE)?.owners?.reviewer === null, JSON.stringify(o3.pages?.find((p) => p.page === PAGE)?.owners));
} finally {
  await dropPerson(admin, rev);
  await dropPerson(admin, other);
  await dropPerson(admin, aoe);
  // (owners are the page's organisation, kept when a person goes: removed by the test's names)
  await admin({ op: 'purge-by', by: 'tool test owners AOE' });
  await admin({ op: 'purge-by', by: 'tool test owners reviewer' });
  await admin({ op: 'rebuild-summary' });
  const left = (await admin({ op: 'export' })).rows.filter((x) => x.page === PAGE && !ORG.includes(x.kind)).length;
  check('clean-up: nothing left on the test page', left === 0, left);
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
