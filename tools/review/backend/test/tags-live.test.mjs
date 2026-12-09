#!/usr/bin/env node
/*
 * Colour tags on the deployed backend (7 Dec 2026, Stage): a reviewer and an AOE member tag
 * pages (several colours on one page, many pages in one save), take a tag off; the overview gives
 * each page's tags in palette order; tags change no status; a colour's name set by either side,
 * then removed; bad values refused. Test people and two published pages nobody used (removed after).
 * usage: node tools/review/backend/test/tags-live.test.mjs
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
const ORG = ['batch', 'group', 'representative'];
const used = new Set((await admin({ op: 'export' })).rows.filter((r) => !ORG.includes(r.kind)).map((r) => r.page));
const live = await (await fetch('https://main--stryker-com--strykerenterprise.aem.live/us/en/query-index.json?limit=2000')).json();
const [A, B] = live.data.map((p) => p.path).filter((p) => !used.has(p) && /\/news\/2020\//.test(p)).sort();
console.log(`test pages: ${A}, ${B}`);
const NAME = 'tool test tags';
const rev = await testPerson(admin, { name: NAME, space: SPACE });
const aoe = await testPerson(admin, { name: `${NAME} aoe`, role: 'aoe', space: SPACE });
const headers = (who) => ({ 'x-review-invite': who.token, 'content-type': 'application/json' });
const save = async (who, changes) => {
  const r = await fetch(`${web}/save`, { method: 'POST', headers: headers(who), body: JSON.stringify({ page: changes[0].page, changes }) });
  return { status: r.status, body: await r.json() };
};
const tag = (page, colour, on) => ({
  page, item: 'page', kind: `tag-${colour}`, value: JSON.stringify(on), rev: 0,
});
const overview = async (who) => (await fetch(`${web}/overview`, { headers: headers(who) })).json();
const pageOf = (ov, page) => (ov.pages || []).find((p) => p.page === page);
try {
  let r = await save(rev, [tag(A, 'red', true), tag(A, 'gray', true), tag(B, 'red', true)]);
  check('a reviewer tags two pages in one save, two colours on one', r.status === 200 && r.body.results.every((x) => x.ok), JSON.stringify(r.body));
  r = await save(aoe, [tag(A, 'blue', true)]);
  check('the AOE team tags too', r.status === 200 && r.body.results[0].ok, JSON.stringify(r.body));
  let ov = await overview(rev);
  check('overview: the tags, in palette order', JSON.stringify(pageOf(ov, A)?.tags) === JSON.stringify(['gray', 'red', 'blue']) && JSON.stringify(pageOf(ov, B)?.tags) === JSON.stringify(['red']), JSON.stringify([pageOf(ov, A)?.tags, pageOf(ov, B)?.tags]));
  check('tags change no status', pageOf(ov, A)?.state === 'unreviewed' && pageOf(ov, B)?.state === 'unreviewed', JSON.stringify([pageOf(ov, A)?.state, pageOf(ov, B)?.state]));
  r = await save(rev, [tag(A, 'gray', false)]);
  ov = await overview(aoe);
  check('a tag taken off (by the other side\'s colour too)', r.status === 200 && JSON.stringify(pageOf(ov, A)?.tags) === JSON.stringify(['red', 'blue']), JSON.stringify(pageOf(ov, A)?.tags));
  r = await save(rev, [{ ...tag(A, 'red', true), value: '"yes"' }]);
  check('a tag is true or false', r.status === 400 && /tag/.test(r.body.error?.message), JSON.stringify(r.body));
  r = await save(rev, [{ ...tag(A, 'red', true), kind: 'tag-black' }]);
  check('only the 8 colours', r.status === 400, JSON.stringify(r.body));

  const name = async (who, colour, n) => {
    const x = await fetch(`${web}/overview`, { method: 'POST', headers: headers(who), body: JSON.stringify({ op: 'tag-name', colour, name: n }) });
    return { status: x.status, body: await x.json() };
  };
  r = await name(rev, 'red', 'tool test: check the hero');
  check('a reviewer names a colour', r.status === 200 && r.body.tag?.name === 'tool test: check the hero', JSON.stringify(r.body));
  ov = await overview(aoe);
  check('… the AOE team sees the name', ov.tagNames?.red?.name === 'tool test: check the hero', JSON.stringify(ov.tagNames));
  r = await name(aoe, 'red', 'tool test: hero (renamed)');
  check('… and renames it', r.status === 200 && r.body.tag?.name === 'tool test: hero (renamed)', JSON.stringify(r.body));
  r = await name(rev, 'black', 'x');
  check('a name for one of the 8 colours only', r.status === 400, JSON.stringify(r.body));
  r = await name(rev, 'red', 'x'.repeat(41));
  check('a name up to 40 characters', r.status === 400, JSON.stringify(r.body));
  r = await name(rev, 'red', '');
  ov = await overview(rev);
  check('a name removed: the colour without a name, its pages still tagged', r.status === 200 && !ov.tagNames?.red && pageOf(ov, B)?.tags?.includes('red'), JSON.stringify({ names: ov.tagNames, b: pageOf(ov, B)?.tags }));
} finally {
  await admin({ op: 'purge-by', by: NAME });
  await admin({ op: 'purge-by', by: `${NAME} aoe` });
  await dropPerson(admin, rev);
  await dropPerson(admin, aoe);
  await admin({ op: 'rebuild-summary' });
  const left = (await admin({ op: 'export' })).rows.filter((x) => [A, B].includes(x.page) && !ORG.includes(x.kind)).length;
  check('clean-up: nothing left on the test pages', left === 0, left);
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
