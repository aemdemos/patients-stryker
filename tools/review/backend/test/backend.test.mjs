#!/usr/bin/env node
/*
 * End-to-end test of the review backend on a workspace (default Stage): invitations, scope,
 * loading, saving, conflicts, limits, CORS, AOE statuses, revocation. Works on the test page
 * /test/backend and a test group (`group:test|backend`) only, and removes both at the end; the
 * test invitation is revoked. Tokens are never printed.
 * usage: node tools/review/backend/test/backend.test.mjs [--ns <namespace, default Stage (tests): backend/target.mjs>]
 */
import { TEST, apiOf, webBase } from '../target.mjs';
const args = process.argv.slice(2);
const i = args.indexOf('--ns');
const ns = i >= 0 ? args[i + 1] : TEST.ns;
const WEB = webBase(ns);
// (--api: the Runtime API host whose Settings key opens --ns: Production runtime.adobe.io)
const j = args.indexOf('--api');
const HOST = j >= 0 ? args[j + 1] : apiOf(ns);
const PAGE = '/test/backend';
const ORIGIN = 'https://standardise-v3--stryker-com--strykerenterprise.aem.page';

async function admin(params) {
  const resp = await fetch(`https://${HOST}/api/v1/namespaces/${ns}/actions/std-review/admin?blocking=true&result=true`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(params),
  });
  return (await resp.json()).body;
}
async function web(path, { method = 'GET', invite, body, origin = ORIGIN } = {}) {
  const headers = { origin };
  if (invite) headers['x-review-invite'] = invite;
  if (body) headers['content-type'] = 'application/json';
  const resp = await fetch(`${WEB}/${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await resp.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch (e) {
    json = null;
  }
  return { status: resp.status, json, headers: resp.headers };
}
const state = (invite, page = PAGE) => web(`state?page=${encodeURIComponent(page)}`, { invite });
const save = (invite, changes, page = PAGE) => web('save', { method: 'POST', invite, body: { page, changes } });

let failures = 0;
const check = (label, ok, detail = '') => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${detail}`}`);
};

await admin({ op: 'purge-test', page: PAGE });
const inv = await admin({
  op: 'invite', name: 'backend test', paths: [PAGE], days: 1,
});
check('invitation created with a link', !!inv.token && inv.link.includes('invite=') && inv.scope.paths[0] === PAGE, JSON.stringify(inv.error || ''));
const noGroups = await admin({
  op: 'invite', name: 'backend test (no groups)', paths: [PAGE], days: 1, groups: false,
});
const T = inv.token;

let r = await state('');
check('no invitation: 401', r.status === 401 && r.json?.error.code === 'no-invite', r.status);
r = await state(`${T.slice(0, -4)}AAAA`);
check('a forged token: 401', r.status === 401 && r.json?.error.code === 'bad-invite', r.status);
r = await state(T, '/us/en/foot-and-ankle/products/prophecy');
check('a page outside the invitation: 403', r.status === 403, r.status);
r = await state(T);
check('load: 200, the reviewer from the invitation, no rows yet', r.status === 200 && r.json.reviewer === 'backend test' && r.json.rows.filter((x) => x.page === PAGE).length === 0, JSON.stringify(r.json).slice(0, 200));

r = await save(T, [{
  item: 's1b0', kind: 'variant', value: '"card-grid"', rev: 0, reviewer: 'someone else',
}]);
check('save: ok, rev 1', r.status === 200 && r.json.results[0].ok && r.json.results[0].rev === 1, JSON.stringify(r.json));
r = await save(T, [{
  item: 's1b0', kind: 'variant', value: '"image-row"', rev: 0,
}]);
check('a save from an old state: conflict, nothing written', r.json?.results[0].conflict === true && r.json.results[0].rev === 1, JSON.stringify(r.json));
r = await save(T, [{
  item: 's1b0', kind: 'variant', value: '"media-text"', rev: 1,
}, {
  item: 'note:t1', kind: 'note', value: JSON.stringify({ id: 't1', text: 'a test note', status: 'open' }), rev: 0,
}]);
check('two changes in one save', r.json?.results.every((x) => x.ok), JSON.stringify(r.json));
// the rev check inside the database's write: saves of one entry at the same moment, one wins
for (const from of [0, 1]) {
  const race = await Promise.all([1, 2, 3, 4, 5, 6].map((n) => save(T, [{
    item: 's9b9', kind: 'variant', value: `"race-${from}-${n}"`, rev: from,
  }])));
  const won = race.filter((x) => x.json?.results?.[0]?.ok);
  const lost = race.filter((x) => x.json?.results?.[0]?.conflict === true);
  check(`6 saves at once from rev ${from}: one written, 5 conflicts`, won.length === 1 && lost.length === 5 && won[0].json.results[0].rev === from + 1, JSON.stringify(race.map((x) => x.json?.results?.[0] || x.status)));
}
r = await state(T);
check('the entry raced: rev 2, the winner\'s value', r.json?.rows.some((x) => x.page === PAGE && x.item === 's9b9' && x.rev === 2 && /^"race-1-/.test(x.value)), JSON.stringify(r.json?.rows.filter((x) => x.item === 's9b9')));
r = await save(T, [{
  page: '*', item: 'group:test|backend', kind: 'variant', value: '"card-grid"', rev: 0,
}]);
check('a group choice (page *) with the group right', r.json?.results?.[0].ok === true, JSON.stringify(r.json));
r = await save(noGroups.token, [{
  page: '*', item: 'group:test|backend', kind: 'width', value: '"wide-first"', rev: 0,
}]);
check('a group choice without the group right: 403', r.status === 403, r.status);
r = await save(T, [{
  item: 's1b0', kind: 'status:comment', value: '{}', rev: 0,
}]);
check('a reviewer cannot write an AOE status: 400', r.status === 400, r.status);
r = await save(T, [{
  item: 's1b0', kind: 'comment', value: JSON.stringify('x'.repeat(21000)), rev: 0,
}]);
check('a value over 20 KB: 400', r.status === 400, r.status);
r = await save(T, [{
  item: 's1b0', kind: 'comment', value: '"hi"', rev: 0,
}], '/us/en/foot-and-ankle/products/prophecy');
check('saving on a page outside the invitation: 403', r.status === 403, r.status);

r = await state(T);
const rows = r.json?.rows || [];
const v = rows.find((x) => x.page === PAGE && x.item === 's1b0' && x.kind === 'variant');
check('load after saves: newest value, rev 2, reviewer from the invitation', v?.value === '"media-text"' && v.rev === 2 && v.reviewer === 'backend test', JSON.stringify(v));
check('load includes the group choice', rows.some((x) => x.page === '*' && x.item === 'group:test|backend'));

const st = await admin({ op: 'status', rows: [{ page: PAGE, item: 'note:t1', kind: 'status:note', value: { state: 'done', release: 'r1', reason: 'test' } }] });
check('AOE status via the admin action', st.results?.[0].ok === true, JSON.stringify(st));
r = await state(T);
check('the status shows on load, by AOE', (r.json?.rows || []).some((x) => x.kind === 'status:note' && x.reviewer === 'AOE'));
const ex = await admin({ op: 'export' });
check('export has the entries', (ex.rows || []).some((x) => x.page === PAGE && x.item === 's1b0'));

// threads: plain chat messages from both sides, a Done mark; the page status says whose turn it is
const aoe = await admin({
  op: 'invite', name: 'backend test (AOE)', paths: [PAGE], days: 1, role: 'aoe',
});
check('an AOE invitation: role aoe, results on', aoe.scope?.role === 'aoe' && aoe.scope.results === true, JSON.stringify(aoe.scope));
const rep = (token, id, value, rev = 0) => save(token, [{
  item: 's1b0', kind: `reply:comment:${id}`, value: JSON.stringify(value), rev,
}]);
r = await rep(aoe.token, 'answer01', { text: 'Widened the image column.', status: { state: 'done', release: 'r1' } });
check('the AOE team writes a message with a status', r.json?.results?.[0].ok === true, JSON.stringify(r.json));
r = await rep(T, 'reply001', { text: 'Thanks, looks better.' });
check('a reviewer writes a message', r.json?.results?.[0].ok === true, JSON.stringify(r.json));
r = await rep(T, 'reply001', { text: 'edited' }, 1);
check('a message is written once (no edit)', r.status === 400 && r.json?.error.code === 'bad-reply', r.status);
r = await rep(T, 'status01', { text: 'x', status: { state: 'done' } });
check('a reviewer cannot give a status', r.status === 400, r.status);
r = await rep(T, 'move0001', { action: 'resolve' });
check('a message cannot change whose turn it is (that is the page status)', r.status === 400, r.status);
const tick = (token, value) => save(token, [{
  item: 's1b0', kind: 'done:comment', value: JSON.stringify(value), rev: 0,
}]);
r = await tick(aoe.token, true);
check('either side ticks a thread Done (the AOE team here)', r.json?.results?.[0].ok === true, JSON.stringify(r.json));
r = await save(T, [{
  item: 's1b0', kind: 'done:comment', value: '"yes"', rev: 1,
}]);
check('a Done mark is true or false', r.status === 400 && r.json?.error.code === 'bad-done', r.status);
r = await state(T);
const thread = (r.json?.rows || []).filter((x) => x.item === 's1b0' && x.kind.startsWith('reply:comment:'));
check('load: the messages with roles, visible to both sides', thread.length === 2 && thread.some((x) => x.role === 'aoe' && x.reviewer === 'backend test (AOE)')
  && thread.some((x) => x.role === 'reviewer'), JSON.stringify(thread.map((x) => [x.reviewer, x.role])));
r = await state(aoe.token);
check('the AOE team sees the reviewers\' messages too', (r.json?.rows || []).filter((x) => x.item === 's1b0' && x.kind.startsWith('reply:')).length === 2);
// withdrawing (saved at once since 25 Nov 2026): the author only; since 30 Nov 2026 the message
// keeps what it said and gets withdrawn: true (the tool folds it away, anyone may open it)
r = await rep(T, 'oops0001', { text: 'Sent by mistake.' });
check('a message by mistake: sent', r.json?.results?.[0].ok === true, JSON.stringify(r.json));
r = await rep(aoe.token, 'oops0001', { text: 'Sent by mistake.', withdrawn: true }, 1);
check('someone else cannot withdraw it', r.status === 403 && r.json?.error.code === 'not-yours', `${r.status} ${JSON.stringify(r.json)}`);
r = await rep(T, 'oops0001', { text: 'changed' }, 1);
check('its author cannot edit it either (written once)', r.status === 400 && r.json?.error.code === 'bad-reply', r.status);
r = await rep(T, 'oops0001', { text: 'Edited while withdrawing.', withdrawn: true }, 1);
check('a withdrawal that changes the text: refused', r.status === 400 && r.json?.error.code === 'bad-withdrawal', `${r.status} ${JSON.stringify(r.json)}`);
r = await rep(T, 'oops0001', { withdrawn: true, text: 'Sent by mistake.' }, 1);
check('its author withdraws it (the same message, withdrawn)', r.json?.results?.[0].ok === true && r.json.results[0].rev === 2, JSON.stringify(r.json));
// (the older tool, the live review until the switch-over, sends { withdrawn: true } alone)
r = await rep(T, 'oops0002', { text: 'Sent by the older tool by mistake.' });
r = await rep(T, 'oops0002', { withdrawn: true }, 1);
check('the older tool\'s withdrawal ({ withdrawn: true } alone): accepted', r.json?.results?.[0].ok === true, JSON.stringify(r.json));
const older = ((await state(T)).json?.rows || []).find((x) => x.kind === 'reply:comment:oops0002');
check('… and the message keeps what it said', older && JSON.parse(older.value).withdrawn === true && JSON.parse(older.value).text === 'Sent by the older tool by mistake.', JSON.stringify(older));
r = await state(T);
const oops = (r.json?.rows || []).find((x) => x.kind === 'reply:comment:oops0001');
check('withdrawn: kept whole, marked withdrawn', oops && JSON.parse(oops.value).withdrawn === true && JSON.parse(oops.value).text === 'Sent by mistake.', JSON.stringify(oops));
r = await rep(T, 'oops0001', { withdrawn: true, text: 'Sent by mistake.' }, 2);
check('withdrawn once only', r.status === 400 && r.json?.error.code === 'bad-withdrawal', `${r.status} ${JSON.stringify(r.json)}`);
const audit = await admin({ op: 'audit', page: PAGE });
check('the audit keeps the original', JSON.stringify(audit).includes('Sent by mistake.'), JSON.stringify(audit).slice(0, 200));
const ans = await admin({ op: 'answer', rows: [{ page: PAGE, item: 's1b0', thread: 'comment', text: 'From the command line.', status: { state: 'progress' } }] });
check('admin answer: an AOE message in the thread', ans.results?.[0].ok === true && /^reply:comment:/.test(ans.results[0].kind), JSON.stringify(ans));
// page statuses: each side its own
const status = (token, value, rev = 0) => save(token, [{
  item: 'page', kind: 'state', value: JSON.stringify(value), rev,
}]);
r = await status(T, 'waiting-aoe');
check('a reviewer sends the page to the AOE team', r.json?.results?.[0].ok === true, JSON.stringify(r.json));
r = await status(T, 'waiting-customer', 1);
check('a reviewer cannot send it to the customer', r.status === 400 && r.json?.error.code === 'bad-state', r.status);
r = await status(aoe.token, 'approved', 1);
check('the AOE team cannot approve or skip', r.status === 400, r.status);
r = await status(aoe.token, 'waiting-customer', 1);
check('the AOE team sends it back to the customer', r.json?.results?.[0].ok === true, JSON.stringify(r.json));
let ov = await web('overview', { invite: T });
check('overview: waiting for the customer', ov.json?.pages?.find((p) => p.page === PAGE)?.state === 'waiting-customer', JSON.stringify(ov.json?.pages));
const back = await admin({ op: 'answer', rows: [{ page: PAGE, item: 's1b0', thread: 'comment', text: 'Done, please check.', sendBack: true }] });
check('admin answer with sendBack keeps it with the customer', back.results?.[0].ok === true, JSON.stringify(back));
r = await status(T, 'maybe', 3);
check('an unknown page status is refused', r.status === 400, r.status);
r = await status(T, 'approved', 3);
check('a reviewer approves the page', r.json?.results?.[0].ok === true, JSON.stringify(r.json));
ov = await web('overview', { invite: T });
const mine = ov.json?.pages?.find((p) => p.page === PAGE);
check('overview: resolved (approved after feedback), threads counted', mine?.state === 'resolved' && mine.threads.open + mine.threads.done >= 1, JSON.stringify(mine));

// bulk statuses (30 Nov 2026, the status page's selection): page statuses on many pages in one
// save; each side its own statuses, each page within the person's pages, the rev read by the backend
const bulk = (invite, pages, value) => save(invite, pages.map((p) => ({
  page: p, item: 'page', kind: 'state', value: JSON.stringify(value),
})));
r = await bulk(T, [PAGE], 'in-review');
check('bulk: a reviewer sets In review (no rev given: the stored one is used)', r.json?.results?.[0].ok === true, JSON.stringify(r.json));
r = await bulk(T, [PAGE, '/test/backend-elsewhere'], 'skip');
check('bulk: a page outside the reviewer\'s pages: refused', r.status === 403 && r.json?.error.code === 'out-of-scope', `${r.status} ${JSON.stringify(r.json)}`);
r = await bulk(T, [PAGE], 'waiting-customer');
check('bulk: a reviewer cannot send back to the reviewer', r.status === 400 && r.json?.error.code === 'bad-state', r.status);
r = await bulk(aoe.token, [PAGE], 'approved');
check('bulk: the AOE team cannot approve', r.status === 400 && r.json?.error.code === 'bad-state', r.status);
r = await bulk(aoe.token, [PAGE], 'waiting-customer');
check('bulk: the AOE team sends back to the reviewer', r.json?.results?.[0].ok === true, JSON.stringify(r.json));
ov = await web('overview', { invite: T });
check('… the overview shows it', ov.json?.pages?.find((p) => p.page === PAGE)?.state === 'waiting-customer', JSON.stringify(ov.json?.pages?.find((p) => p.page === PAGE)));

// groups (30 Nov 2026): ids by template (template-gN), both sides; batches the AOE team's;
// what a group consists of, described by whoever defines it
const orgSave = (invite, kind, value) => save(invite, [{
  page: PAGE, item: 'page', kind, value: JSON.stringify(value), rev: 0,
}]);
r = await orgSave(T, 'group', 'backend-test-g1');
check('a reviewer puts a page in a group', r.json?.results?.[0].ok === true, `${r.status} ${JSON.stringify(r.json)}`);
r = await orgSave(T, 'representative', true);
check('… and makes it the representative', r.json?.results?.[0].ok === true, `${r.status} ${JSON.stringify(r.json)}`);
r = await orgSave(T, 'batch', 3);
check('a reviewer cannot plan batches', r.status === 403 && r.json?.error.code === 'aoe-only', `${r.status} ${JSON.stringify(r.json)}`);
r = await orgSave(aoe.token, 'group', 4);
check('a group is an id, not a number any more', r.status === 400 && r.json?.error.code === 'bad-org', `${r.status} ${JSON.stringify(r.json)}`);
const info = (invite, id, description) => web('overview', { method: 'POST', invite, body: { op: 'group-info', id, description } });
r = await info(T, 'backend-test-g1', 'Test pages: a hero and a table');
check('a reviewer describes a group of theirs', r.status === 200 && r.json?.group?.description === 'Test pages: a hero and a table', `${r.status} ${JSON.stringify(r.json)}`);
r = await info(T, 'news-detail-g999', 'Not mine');
check('… not a group without a page of theirs', r.status === 403 && r.json?.error.code === 'not-your-group', `${r.status} ${JSON.stringify(r.json)}`);
r = await info(aoe.token, 'not a group id', 'x');
check('… a group id only', r.status === 400 && r.json?.error.code === 'bad-group-info', r.status);
ov = await web('overview', { invite: aoe.token });
const grouped = ov.json?.pages?.find((p) => p.page === PAGE);
check('the overview: the page\'s group, its representative, the group\'s description', grouped?.group === 'backend-test-g1' && grouped.representative === true
  && ov.json?.groups?.['backend-test-g1']?.description === 'Test pages: a hero and a table' && ov.json.groups['backend-test-g1'].by === 'backend test', JSON.stringify({ grouped, groups: ov.json?.groups }));
r = await info(aoe.token, 'backend-test-g1', '');
await orgSave(aoe.token, 'group', null);
ov = await web('overview', { invite: aoe.token });
check('clean-up: the description and the group gone', r.status === 200 && r.json.group === null && !ov.json?.groups?.['backend-test-g1']
  && !ov.json?.pages?.find((p) => p.page === PAGE)?.group, JSON.stringify(r.json));
await admin({ op: 'revoke', id: aoe.id });

// the summary page (since 25 Nov 2026): every invitation, its pages, with its role
r = await web('results', { invite: T });
check('summary: a reviewer\'s invitation reads the entries in scope, with its role', r.status === 200 && r.json.role === 'reviewer'
  && r.json.rows.some((x) => x.page === PAGE && x.item === 's1b0') && r.json.rows.every((x) => x.page === '*' || x.page === PAGE), `${r.status} ${JSON.stringify(r.json).slice(0, 200)}`);
const withLink = await admin({
  op: 'invite', name: 'backend test (summary)', paths: [PAGE], days: 1,
});
check('every invitation gets a summary link (on Stage naming its backend)', !!withLink.summary && /summary\.html\?(backend=stage&)?invite=/.test(withLink.summary), JSON.stringify(Object.keys(withLink)));
await admin({ op: 'revoke', id: withLink.id });

r = await web(`state?page=${encodeURIComponent(PAGE)}`, { method: 'OPTIONS' });
check('CORS preflight from the review preview', r.status === 204 && r.headers.get('access-control-allow-origin') === ORIGIN, `${r.status} ${r.headers.get('access-control-allow-origin')}`);
r = await web(`state?page=${encodeURIComponent(PAGE)}`, { method: 'OPTIONS', origin: 'https://example.com' });
check('no CORS for another site', !r.headers.get('access-control-allow-origin'), r.headers.get('access-control-allow-origin'));

await admin({ op: 'revoke', id: inv.id });
await admin({ op: 'revoke', id: noGroups.id });
r = await state(T);
check('a revoked invitation: 401', r.status === 401 && r.json?.error.code === 'revoked', r.status);
const purge = await admin({ op: 'purge-test', page: PAGE });
check('clean-up: test entries and test group choice removed', purge.deleted >= 3 && purge.groups === 1, JSON.stringify(purge));

console.log(failures ? `${failures} failures` : 'all passed');
process.exit(failures ? 1 : 0);
