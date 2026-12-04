#!/usr/bin/env node
/*
 * The request log on the deployed backend (4 Dec 2026, Stage): every request leaves one line in
 * the database (lib/log.mjs), read with admin `requests`. Requests refused (no sign-in, a bad
 * one), signed in as an AOE member (a test person), a page read, the view switch and admin
 * operations; then their lines: action, method, op, page, role, sign-in, refusal, status; the
 * errors-only and `where` filters; no email, name or token in any line. The test person is
 * removed after; the lines stay (they go after 30 days, like every line).
 * usage: node tools/review/backend/test/request-log-live.test.mjs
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
const PAGE = '/us/en/about/news/2016/innovative-product-and-service-offering-for-the-future-of-spinal-surgery-to-be-introduced-at-nass-2016';
const since = new Date(Date.now() - 1000).toISOString();
const aoe = await testPerson(admin, { name: 'tool test request log', role: 'aoe', space: SPACE });
const h = (t) => ({ 'x-review-invite': t });
try {
  await fetch(`${web}/overview`);
  await fetch(`${web}/people`, { headers: h('not-a-session') });
  await fetch(`${web}/overview`, { headers: h(aoe.token) });
  await fetch(`${web}/state?page=${encodeURIComponent(PAGE)}`, { headers: h(aoe.token) });
  await fetch(`${web}/signin?as=reviewer&space=${SPACE}`, { headers: h(aoe.token) });
  await admin({ op: 'db-stats' });
  await new Promise((ok) => { setTimeout(ok, 2000); });

  const { lines = [] } = await admin({ op: 'requests', since, limit: 200 });
  const find = (f) => lines.find(f);
  check('lines are there, newest first', lines.length >= 7 && lines.every((l, i) => i === 0 || lines[i - 1].t >= l.t), lines.length);
  const noSignIn = find((l) => l.action === 'overview' && l.refused === 'no-invite');
  check('no sign-in: refused, 401', noSignIn?.status === 401 && noSignIn.method === 'get', JSON.stringify(noSignIn));
  const bad = find((l) => l.action === 'people' && l.refused === 'bad-invite');
  check('a bad sign-in: refused, 401', bad?.status === 401, JSON.stringify(bad));
  const ov = find((l) => l.action === 'overview' && l.role === 'aoe');
  check('signed in: the role and the sign-in, 200, a duration', ov?.status === 200 && ov.signIn === 'session' && typeof ov.ms === 'number', JSON.stringify(ov));
  const st = find((l) => l.action === 'state' && l.page === PAGE);
  check('a page read: its page', st?.status === 200 && st.role === 'aoe', JSON.stringify(st));
  check('the view switch', !!find((l) => l.action === 'signin' && l.role === 'aoe' && l.status === 200));
  // (logged whatever it answered: a failure is a line too)
  check('admin operations: their op, no role', !!find((l) => l.action === 'admin' && l.op === 'db-stats' && l.status && !l.role));
  check('person-put logged without the email', !!find((l) => l.action === 'admin' && l.op === 'person-put'));
  const text = JSON.stringify(lines);
  check('no email, name or token in any line', !/@|zz-|tool test request log|eyJ|not-a-session/.test(text), text.match(/.{40}(@|zz-|tool test request log|eyJ|not-a-session).{40}/)?.[0]);

  const errs = (await admin({ op: 'requests', since, errors: true })).lines || [];
  check('errors only: the two refused, nothing else', errs.length >= 2 && errs.every((l) => l.status >= 400 || l.error || l.status === 'crash'), JSON.stringify(errs.map((l) => `${l.action}:${l.status}`)));
  const where = (await admin({ op: 'requests', since, where: { action: 'state' } })).lines || [];
  check('where: one action only', where.length >= 1 && where.every((l) => l.action === 'state'), JSON.stringify(where.map((l) => l.action)));
} finally {
  await dropPerson(admin, aoe);
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
