#!/usr/bin/env node
/*
 * The people of a review and their review sessions (the DA sign-in, branch da-app-v3, 27 Nov 2026),
 * against the Stage backend: invitations still work; people added, listed, removed by the AOE
 * team (never oneself); a session per person (test sessions: Stage only), limited to its pages,
 * refused once the person is removed, forged ones refused; a sign-in not made by DA refused; the
 * published site allowed (CORS). Test people (@example.com) and invitations removed after.
 * usage: node tools/review/backend/test/people-sessions.test.mjs
 */
import { actionUrl, webBase, TEST } from '../target.mjs';
const admin = async (p) => (await (await fetch(actionUrl(TEST.ns), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ space: 'main', ...p }) })).json()).body;
const web = (a, opts = {}) => fetch(`${webBase(TEST.ns)}/${a}`, opts).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }));
let failed = 0;
const check = (w, ok, d = '') => { if (!ok) failed += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${w}${ok ? '' : ` ${JSON.stringify(d).slice(0, 300)}`}`); };
// the old way still works: an invitation
const inv = await admin({ op: 'invite', name: 'tool test smoke', paths: ['/'], days: 1, role: 'reviewer' });
const st = await web(`state?page=${encodeURIComponent('/us/en/about/news/2024/stryker-s-stiles-shares-how-our-latest-orthopaedic-innovations-d')}`, { headers: { 'x-review-invite': inv.token } });
check('an invitation still works (state)', st.status === 200 && st.body.reviewer === 'tool test smoke', st.status);
await admin({ op: 'revoke', id: inv.id });
// people and sessions
const aoe = 'zz-aoe@example.com'; const rev = 'zz-reviewer@example.com';
check('person-put refuses a bad email', !!(await admin({ op: 'person-put', email: 'nope', name: 'x' })).error);
await admin({ op: 'person-put', email: aoe, name: 'ZZ AOE test', role: 'aoe', paths: ['/'] });
await admin({ op: 'person-put', email: rev, name: 'ZZ Reviewer test', role: 'reviewer', paths: ['/us/en/about'] });
const sa = await admin({ op: 'test-session', email: aoe });
const sr = await admin({ op: 'test-session', email: rev });
check('test sessions on Stage', !!sa.session && !!sr.session, { sa, sr });
const H = (t) => ({ headers: { 'x-review-invite': t, origin: 'https://da-app-v3--stryker-com--strykerenterprise.aem.live' } });
const sp = await web(`state?page=${encodeURIComponent('/us/en/about/news/2024/stryker-s-stiles-shares-how-our-latest-orthopaedic-innovations-d')}`, H(sr.session));
check('… its person, role and pages', sp.status === 200 && sp.body.reviewer === 'ZZ Reviewer test' && sp.body.role === 'reviewer', sp.body);
const out = await web(`state?page=${encodeURIComponent('/us/en/joint-replacement')}`, H(sr.session));
check('… a page outside its pages is refused', out.status === 403, out.status);
const pg = await web('people', H(sa.session));
check('people: the AOE member lists the people', pg.status === 200 && pg.body.people.some((p) => p.email === rev) && pg.body.me === aoe, pg.body);
const pgr = await web('people', H(sr.session));
check('people: a reviewer is refused', pgr.status === 403, pgr.status);
const self = await web('people', { method: 'POST', headers: { ...H(sa.session).headers, 'content-type': 'application/json' }, body: JSON.stringify({ op: 'remove', email: aoe }) });
check('people: one can\'t remove oneself', self.status === 400, self.body);
const rm = await web('people', { method: 'POST', headers: { ...H(sa.session).headers, 'content-type': 'application/json' }, body: JSON.stringify({ op: 'remove', email: rev }) });
check('people: the AOE member removes the reviewer', rm.status === 200 && rm.body.person.removed, rm.body);
const after = await web(`state?page=${encodeURIComponent('/us/en/about/news/2024/stryker-s-stiles-shares-how-our-latest-orthopaedic-innovations-d')}`, H(sr.session));
check('… the removed reviewer\'s session is refused at once', after.status === 401, after.status);
const cors = await fetch(`${webBase(TEST.ns)}/pages`, { method: 'OPTIONS', headers: { origin: 'https://da-app-v3--stryker-com--strykerenterprise.aem.live', 'access-control-request-headers': 'x-review-invite' } });
check('the published site may call the backend (CORS)', cors.headers.get('access-control-allow-origin') === 'https://da-app-v3--stryker-com--strykerenterprise.aem.live', cors.status);
const si = await web('signin?space=main', { headers: { authorization: 'Bearer a.b.c' } });
check('signin: a token not from DA is refused', si.status === 401 && si.body.error.code === 'other-app', si.body);
// (a character in the middle of the signature: the last one carries bits that don't count)
const real = (await admin({ op: 'test-session', email: aoe })).session;
const cut = real.lastIndexOf('.') + 10;
const forged = `${real.slice(0, cut)}${real[cut] === 'A' ? 'B' : 'A'}${real.slice(cut + 1)}`;
check('a forged session is refused', (await web(`state?page=${encodeURIComponent('/us/en/about/news/2024/stryker-s-stiles-shares-how-our-latest-orthopaedic-innovations-d')}`, H(forged))).status === 401);
// an AOE member testing as a reviewer (29 Nov 2026): a reviewer's rights, a name of its own; on
// Stage it saves (marked: "(testing as reviewer)"), view only (as on Production) it doesn't
const PG = '/us/en/about/news/2024/stryker-s-stiles-shares-how-our-latest-orthopaedic-innovations-d';
const tr = (await admin({ op: 'test-session', email: aoe, asReviewer: true })).session;
const ts = await web(`state?page=${encodeURIComponent(PG)}`, H(tr));
check('testing as a reviewer: a reviewer\'s rights, named as a test', ts.status === 200 && ts.body.role === 'reviewer' && ts.body.reviewer === 'ZZ AOE test (testing as reviewer)', ts.body);
check('… no People page', (await web('people', H(tr))).status === 403);
const post = (t, body) => web('save', { method: 'POST', headers: { ...H(t).headers, 'content-type': 'application/json' }, body: JSON.stringify(body) });
const saved = await post(tr, { page: PG, changes: [{ item: 'page', kind: 'comment', value: JSON.stringify({ text: 'zz test as reviewer' }), rev: 0 }] });
const rows = (await admin({ op: 'export' })).rows.filter((r) => r.page === PG && r.reviewer === 'ZZ AOE test (testing as reviewer)');
check('… on Stage it saves, under the test name', saved.status === 200 && rows.length > 0, { status: saved.status, body: saved.body, rows: rows.length });
const vo = (await admin({ op: 'test-session', email: aoe, asReviewer: true, viewOnly: true })).session;
const refused = await post(vo, { page: PG, changes: [{ item: 'page', kind: 'comment', value: JSON.stringify({ text: 'zz view only' }), rev: 0 }] });
check('… view only (as on Production): saving refused, said why', refused.status === 403 && refused.body?.error?.code === 'test-view', refused.body);
const pic = await web('images', { method: 'POST', headers: { ...H(vo).headers, 'content-type': 'application/json' }, body: JSON.stringify({ op: 'part', page: PG }) });
check('… view only: no picture uploads', pic.status === 403 && pic.body?.error?.code === 'test-view', pic.body);
const rev2 = 'zz-reviewer2@example.com';
await admin({ op: 'person-put', email: rev2, name: 'ZZ Reviewer2 test', role: 'reviewer', paths: ['/'] });
const plain = (await admin({ op: 'test-session', email: rev2, asReviewer: true })).session;
const ps = await web(`state?page=${encodeURIComponent(PG)}`, H(plain));
check('a reviewer\'s "test as reviewer" is just their own session (no test name)', ps.status === 200 && ps.body.reviewer === 'ZZ Reviewer2 test' && ps.body.role === 'reviewer', ps.body);
await admin({ op: 'person-forget', email: rev2 });
const purged = await admin({ op: 'purge-invite', id: `p:${aoe}#reviewer` });
check('… the test entries removed (purge-invite p:<email>#reviewer)', (purged?.deleted || 0) >= 1 && !(await admin({ op: 'export' })).rows.some((r) => r.reviewer === 'ZZ AOE test (testing as reviewer)'), purged);
// clean-up
await admin({ op: 'person-forget', email: aoe });
await admin({ op: 'person-forget', email: rev });
await admin({ op: 'forget-test-invites' });
check('clean-up: test people gone', !(await admin({ op: 'people' })).people.some((p) => /zz-.*@example\.com/.test(p.email)));
console.log(failed ? `${failed} FAILED` : 'all passed');
