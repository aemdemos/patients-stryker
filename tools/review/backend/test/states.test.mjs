#!/usr/bin/env node
/*
 * Test of the shared review rules (tools/review/threads.js): page statuses (who may set which,
 * precedence, older reviewed mark), threads as plain chats with a Done mark (older resolve moves,
 * AOE status rows), thread counts.
 * usage: node tools/review/backend/test/states.test.mjs
 */
import {
  pageState, threadState, stateAllowed, batchProblem, orgProblem, withdrawnOf, withdrawalProblem,
  withGroupApproval, approvedWithGroup, nextGroupId, compareGroups, groupOf, ORG_BY_ROLE,
  STATE_LABELS, isApprovedState, CHECK_CATEGORIES, checkCategory, isOrg, NOTE_CATEGORIES, CHECK_KINDS,
} from '../../threads.js';

let n = 0;
const row = (item, kind, value, reviewer = 'Jane', role = 'reviewer') => {
  n += 1;
  return {
    page: '/p', item, kind, value: JSON.stringify(value), reviewer, role, time: `2026-11-17T10:${String(n).padStart(2, '0')}:00.000Z`,
  };
};
const aoe = (item, kind, value) => row(item, kind, value, 'Iustin', 'aoe');
const B = 'b:columns:1';
let failures = 0;
const check = (label, ok, detail = '') => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${detail}`}`);
};

// who may set which status
check('reviewers: in review, send to the AOE team, approve, skip, clear', ['in-review', 'waiting-aoe', 'approved', 'skip', ''].every((s) => stateAllowed(s, 'reviewer')));
check('reviewers cannot send to the customer', !stateAllowed('waiting-customer', 'reviewer'));
check('the AOE team: send back to the customer only', stateAllowed('waiting-customer', 'aoe') && !['in-review', 'waiting-aoe', 'approved', 'skip'].some((s) => stateAllowed(s, 'aoe')));

// threads
const opener = row(B, 'comment', 'too small');
const msg = row(B, 'reply:comment:r1', { text: 'Ann, do you agree?' });
const answer = aoe(B, 'reply:comment:a1', { text: 'enlarged', status: { state: 'done', release: 'r2' } });
const t1 = threadState([opener, msg, answer]);
check('a thread: open, its messages counted, the AOE status kept', !t1.done && t1.replies === 2 && t1.status?.state === 'done' && t1.status.release === 'r2', JSON.stringify(t1));
check('ticked Done', threadState([opener, msg, row(B, 'done:comment', true)]).done === true);
check('unticked again', threadState([opener, row(B, 'done:comment', true), aoe(B, 'done:comment', false)]).done === false);
check('older data: a thread closed with resolve is done', threadState([opener, row(B, 'reply:comment:r9', { action: 'resolve' })]).done === true);
check('older data: a status row is an AOE status', threadState([opener, row(B, 'status:comment', { state: 'wontdo' }, 'AOE', 'aoe')]).status?.state === 'wontdo');

// page statuses
const cases = [
  ['nothing yet', [], 'unreviewed'],
  ['activity only (a design choice)', [row(B, 'variant', 'card-grid')], 'in-review'],
  ['a comment only', [opener], 'in-review'],
  ['marked in review', [row('page', 'state', 'in-review')], 'in-review'],
  ['sent to the AOE team', [opener, row('page', 'state', 'waiting-aoe')], 'waiting-aoe'],
  ['sent back to the customer', [opener, row('page', 'state', 'waiting-aoe'), aoe('page', 'state', 'waiting-customer')], 'waiting-customer'],
  ['approved, never any feedback', [row('page', 'state', 'approved')], 'approved'],
  ['approved after a comment', [opener, row('page', 'state', 'approved')], 'resolved'],
  ['approved after a design choice', [row(B, 'variant', 'card-grid'), row('page', 'state', 'approved')], 'resolved'],
  ['skip', [opener, row('page', 'state', 'skip')], 'skipped'],
  ['skip taken back', [row('page', 'state', 'skip'), row('page', 'state', '')], 'in-review'],
  ['the older reviewed mark counts as approved', [row('page', 'reviewed', true)], 'approved'],
  ['a deleted QA note counts as done (feedback: resolved)', [row('note:n1', 'note', { id: 'n1', text: 'x', deleted: true }), row('page', 'state', 'approved')], 'resolved'],
  ['a removed comment (empty) is no thread', [row(B, 'comment', 'x'), row(B, 'comment', ''), row('page', 'state', 'approved')], 'approved'],
];
cases.forEach(([label, rows, want]) => {
  const got = pageState(rows);
  check(`page: ${label}: ${got.state}`, got.state === want, `(want ${want}) ${JSON.stringify(got)}`);
});
const p = pageState([opener, msg, row(B, 'done:comment', true), row('note:n1', 'note', { id: 'n1', text: 'odd' }), aoe('page', 'state', 'waiting-customer')]);
check('counts open / done threads; who set the status', p.threads.open === 1 && p.threads.done === 1 && p.set?.by === 'Iustin' && p.set.role === 'aoe'
  && p.reviewers.join() === 'Jane', JSON.stringify(p));
// group approval: the others count as approved, except a page set to In review since (30 Nov 2026)
const member = (page, rows) => ({ page, ...pageState(rows) });
const approvedRow = row('page', 'state', 'approved');
const inReviewAfter = row('page', 'state', 'in-review');
const group = withGroupApproval([
  member('/a', [aoe('page', 'group', 'news-detail-g4'), approvedRow]),
  member('/b', [aoe('page', 'group', 'news-detail-g4')]),
  member('/c', [aoe('page', 'group', 'news-detail-g4'), row('page', 'comment', 'hi')]),
  member('/d', [aoe('page', 'group', 'news-detail-g4'), inReviewAfter]),
  member('/e', [aoe('page', 'group', 'news-detail-g4'), row('page', 'state', 'waiting-aoe')]),
]);
const byPage = Object.fromEntries(group.map((s) => [s.page, s]));
check('group approved: a page not reviewed yet counts as approved', byPage['/b'].state === 'approved' && byPage['/b'].groupApproved?.page === '/a', JSON.stringify(byPage['/b']));
check('… a page in review by activity only (a comment) too', byPage['/c'].state === 'approved', byPage['/c'].state);
check('… a page set to In review after the approval keeps In review (the approval shown next to it)', byPage['/d'].state === 'in-review' && byPage['/d'].groupApproved?.page === '/a', JSON.stringify(byPage['/d']));
check('… a page sent to the AOE team keeps it', byPage['/e'].state === 'waiting-aoe', byPage['/e'].state);
// (3 Dec 2026) only the representative approves its group: the chosen one, else the first published page
const repGroup = 'news-detail-g5';
const second = Object.fromEntries(withGroupApproval([
  member('/a', [aoe('page', 'group', repGroup)]),
  member('/b', [aoe('page', 'group', repGroup), approvedRow]),
  member('/c', [aoe('page', 'group', repGroup)]),
]).map((x) => [x.page, x]));
check('a page that is not the representative: approved alone', second['/b'].state === 'approved' && second['/a'].state !== 'approved' && !second['/a'].groupApproved && !second['/c'].groupApproved, JSON.stringify(second));
const chosen = Object.fromEntries(withGroupApproval([
  member('/a', [aoe('page', 'group', repGroup), approvedRow]),
  member('/b', [aoe('page', 'group', repGroup), aoe('page', 'representative', true)]),
  member('/c', [aoe('page', 'group', repGroup)]),
]).map((x) => [x.page, x]));
check('a chosen representative not approved yet: the first page\'s approval approves only it', chosen['/a'].state === 'approved' && !chosen['/c'].groupApproved, JSON.stringify(chosen['/c']));
const chosenOk = Object.fromEntries(withGroupApproval([
  member('/a', [aoe('page', 'group', repGroup)]),
  member('/b', [aoe('page', 'group', repGroup), aoe('page', 'representative', true), approvedRow]),
  member('/c', [aoe('page', 'group', repGroup)]),
]).map((x) => [x.page, x]));
check('the chosen representative approved: the group with it', chosenOk['/a'].state === 'approved' && chosenOk['/c'].groupApproved?.page === '/b', JSON.stringify(chosenOk['/a']));
const live = Object.fromEntries(withGroupApproval([
  member('/a', [aoe('page', 'group', repGroup)]),
  member('/b', [aoe('page', 'group', repGroup), approvedRow]),
  member('/c', [aoe('page', 'group', repGroup)]),
], { published: new Set(['/b', '/c']) }).map((x) => [x.page, x]));
check('none chosen: the first published page is the representative (/a not published)', live['/c'].groupApproved?.page === '/b' && live['/c'].state === 'approved', JSON.stringify(live['/c']));
const before = pageState([row('page', 'state', 'in-review')]);
check('… a page set to In review before the approval counts as approved', approvedWithGroup(before, { at: '2099-01-01T00:00:00.000Z' }) && !approvedWithGroup(before, { at: '2000-01-01T00:00:00.000Z' }));
// a deleted QA note (30 Nov 2026): a done thread, whatever its tick said
const del = pageState([row('note:n2', 'note', { id: 'n2' }), row('note:n2', 'done:note', false), row('note:n2', 'note', { id: 'n2', deleted: true })]);
check('a deleted QA note: done, not open', del.threads.open === 0 && del.threads.done === 1, JSON.stringify(del.threads));
check('its thread: done', threadState([row('note:n3', 'note', { id: 'n3', deleted: true }), row('note:n3', 'done:note', false)]).done === true);
// a withdrawn message (30 Nov 2026): kept whole, counts for nothing
const said = { text: 'Oops.', images: [{ id: 'img-aaaaaaaaaaaaaaaa', w: 10, h: 10 }] };
check('withdrawn: everything kept', JSON.stringify(withdrawnOf(JSON.stringify(said))) === JSON.stringify({ ...said, withdrawn: true }));
check('a comment\'s own text withdrawn: kept as text', withdrawnOf(JSON.stringify('123')).text === '123' && withdrawnOf(JSON.stringify('123')).withdrawn === true);
check('a withdrawal: the same message only (any key order)', !withdrawalProblem(JSON.stringify(said), JSON.stringify({ withdrawn: true, images: said.images, text: 'Oops.' }))
  && withdrawalProblem(JSON.stringify(said), JSON.stringify({ withdrawn: true })) && withdrawalProblem(JSON.stringify(said), JSON.stringify({ ...said, text: 'x', withdrawn: true }))
  && withdrawalProblem(JSON.stringify({ ...said, withdrawn: true }), JSON.stringify({ ...said, withdrawn: true })));
const gone = threadState([row(B, 'comment', 'hi'), row(B, 'reply:comment:m1', { text: 'Oops.', withdrawn: true })]);
check('a withdrawn message counts for nothing', gone.replies === 0, JSON.stringify(gone));
// batches: organisation, not activity
const onlyBatch = pageState([aoe('page', 'batch', 3)]);
check('a batch mark alone: not reviewed yet, no activity, its batch', onlyBatch.state === 'unreviewed' && onlyBatch.last === null && onlyBatch.batch === 3, JSON.stringify(onlyBatch));
const moved = pageState([aoe('page', 'batch', 3), row('page', 'comment', 'hi'), aoe('page', 'batch', 5)]);
check('the newest batch wins; activity still counts', moved.batch === 5 && moved.state === 'in-review' && moved.last?.by === 'Jane', JSON.stringify(moved));
check('unmarked (null): no batch', pageState([aoe('page', 'batch', 2), aoe('page', 'batch', null)]).batch === null);
check('batch values: 1–999 or null', !batchProblem('1') && !batchProblem('999') && !batchProblem('null') && ['0', '1000', '2.5', '"3"', 'x'].every((v) => batchProblem(v)));
// groups and representatives
const g = pageState([aoe('page', 'group', 'product-detail-g7'), aoe('page', 'representative', true)]);
check('a group and its representative: organisation, no activity', g.group === 'product-detail-g7' && g.representative === true && g.state === 'unreviewed' && g.last === null, JSON.stringify(g));
check('a group from before (a number) reads as g<N>', pageState([aoe('page', 'group', 7)]).group === 'g7');
check('a representative only within a group', pageState([aoe('page', 'representative', true)]).representative === false);
check('out of the group: no representative', pageState([aoe('page', 'group', 'base-g7'), aoe('page', 'representative', true), aoe('page', 'group', null)]).representative === false);
check('group / representative values: a group is an id (template-gN) or null', !orgProblem('group', '"product-detail-g12"') && !orgProblem('group', 'null') && !orgProblem('group', '"g3"')
  && ['12', '"a"', '"product-detail-12"', '"Product-g1"', '"product-detail-g0"'].every((v) => orgProblem('group', v)) && !orgProblem('representative', 'false') && orgProblem('representative', '1'));
check('group ids: the next of a template, in order', nextGroupId('Product detail', ['product-detail-g1', 'product-detail-g4', 'news-detail-g9']) === 'product-detail-g5' && nextGroupId('base', []) === 'base-g1'
  && ['news-detail-g10', 'base-g2', 'news-detail-g2'].sort(compareGroups).join() === 'base-g2,news-detail-g2,news-detail-g10' && groupOf(4) === 'g4' && groupOf('x') === null);
check('who organises: batches the AOE team, groups and representatives both sides', ORG_BY_ROLE.batch.join() === 'aoe' && ORG_BY_ROLE.group.includes('reviewer') && ORG_BY_ROLE.representative.includes('reviewer'));

// Provisionally Approved (18 Dec 2026): the reviewers only, counts as approved, changes later
check('Provisionally approved: the reviewers may set it, the AOE team not', stateAllowed('provisional', 'reviewer') && !stateAllowed('provisional', 'aoe'));
const prov = pageState([row('page', 'state', 'provisional')]);
check('… its own state, counted as approved (provisional: true)', prov.state === 'provisional' && prov.approved?.by === 'Jane' && prov.approved.provisional === true && isApprovedState('provisional'), JSON.stringify(prov));
const provFeedback = pageState([row(B, 'comment', 'too small'), row('page', 'state', 'provisional')]);
check('… stays Provisionally Approved with feedback on the page (no Resolved & Approved)', provFeedback.state === 'provisional', provFeedback.state);
const changed = pageState([row('page', 'state', 'provisional'), row('page', 'state', 'approved')]);
check('… can be changed later: reviewed and approved', changed.state === 'approved' && !changed.approved.provisional, JSON.stringify(changed.approved));
const repRows = (page, extra = []) => [aoe('page', 'group', 'news-detail-g3'), ...extra].map((r) => ({ ...r, page }));
const groupStates = withGroupApproval([
  { page: '/a', ...pageState(repRows('/a', [aoe('page', 'representative', true), row('page', 'state', 'provisional')])) },
  { page: '/b', ...pageState(repRows('/b')) },
]);
check('… a provisionally approved representative: the group counts as provisionally approved', groupStates[1].state === 'provisional' && groupStates[1].groupApproved?.provisional === true && isApprovedState(groupStates[1].state), JSON.stringify(groupStates[1]));
check('the names (18 Dec 2026)', STATE_LABELS['waiting-aoe'] === 'Assigned to Adobe' && STATE_LABELS['waiting-customer'] === 'Assigned to Stryker' && STATE_LABELS.resolved === 'Resolved & Approved' && STATE_LABELS.approved === 'Approved' && STATE_LABELS.provisional === 'Provisionally Approved' && STATE_LABELS.unreviewed === 'Not reviewed');
check('approved: Resolved & Approved, Approved, Provisionally Approved only', ['resolved', 'approved', 'provisional'].every(isApprovedState) && !['in-review', 'unreviewed', 'skipped', 'waiting-aoe'].some(isApprovedState));
// (19 Dec 2026: Accessibility and Other no checklist categories any more; still note categories)
check('the checklist: 5 categories, no Accessibility, no Other', CHECK_CATEGORIES.join() === 'text,image,layout,responsive,link' && !!NOTE_CATEGORIES.accessibility && !!NOTE_CATEGORIES.other, CHECK_CATEGORIES.join());
const old = pageState([row('page', 'check-accessibility', true), row('page', 'check-other', true), row('page', 'check-text', true)]);
check('… their earlier ticks: no activity (Not reviewed), not read', old.state === 'unreviewed' && Object.keys(old.checks).join() === 'text' && checkCategory('check-other') === null && isOrg({ kind: 'check-accessibility' }), JSON.stringify(old));
// (the backend takes CHECK_KINDS only: lib/core.mjs REVIEW_KINDS)
check('… no new one saved (not a kind the backend takes)', !CHECK_KINDS.includes('check-accessibility') && !CHECK_KINDS.includes('check-other') && CHECK_KINDS.includes('check-text'));
console.log(failures ? `${failures} failures` : 'all passed');
process.exit(failures ? 1 : 0);
