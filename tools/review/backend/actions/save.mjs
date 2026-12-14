/*
 * Web action `save`: a reviewer's changes.
 * POST { page, changes: [{ page?, item, kind, value (JSON string), rev }] } with header
 * x-review-invite → { at, results: [{ page, item, kind, ok, rev, conflict? }] }
 * The reviewer's name comes from the invitation, never from the request. A change whose stored
 * rev differs from the one it started from is refused (conflict: someone else changed it).
 * A change's own `page` is `*` for a group choice (needs the invitation's group right).
 * Messages (kind `reply:<comment|note>:<id>`) are written once (rev 0); their value is checked for
 * the writer's role (core.mjs replyProblem); page statuses per side (stateProblem); Done marks.
 * Bulk statuses (30 Nov 2026, the status page's selection): changes all of kind `state`, each
 * with its own `page`, up to MAX_ORG_CHANGES; each side its own statuses (stateProblem), each
 * page within the person's pages; each saved with the usual rev check against the page's status
 * as stored now. Organising: batches the AOE team's, groups and representatives both sides'
 * (threads.js ORG_BY_ROLE). Owners (2 Dec 2026): each side's owner of a page, a person's code
 * (people.mjs personRef); the person must be of this review, of that side, with the page in
 * their pages; the AOE team assigns both sides, reviewers their own.
 * Withdrawing (25 Nov 2026): a message, or a comment's own text, written by this invitation
 * gets withdrawn: true (its rev, the author only: the stored entry's invitation). Since 30 Nov
 * 2026 it keeps what it said (threads.js withdrawnOf: the tool folds it away, anyone may open it);
 * a withdrawal that changes anything else is refused. The older tool (client-review-v3, the live
 * review until the switch-over) sends { withdrawn: true } alone: the backend makes it the full
 * withdrawn message from the stored one, so it keeps what it said too.
 */
import {
  open, checkInvite, inScope, saveChanges, reply, fail, isPreflight, inviteOf,
  REVIEW_KINDS, MAX_VALUE, MAX_CHANGES, MAX_ORG_CHANGES, REPLY_KIND, replyProblem, stateProblem, doneProblem, spaceOf,
} from '../lib/core.mjs';
import { movedMessage } from '../lib/move.mjs';
import { updateSummary, readSummary } from '../lib/summary.mjs';
import {
  ORG_KINDS, ORG_BY_ROLE, orgProblem, isWithdrawn, withdrawalProblem, withdrawnOf, tagColour, checkCategory,
} from '../../threads.js';
import { entryOf, entriesOf } from '../lib/dbstate.mjs';
import { peopleByRef } from '../lib/people.mjs';

export async function main(params) {
  if (isPreflight(params)) return reply(params, 204, '');
  if (movedMessage(params)) return fail(params, 410, 'moved', movedMessage(params));
  if ((params.__ow_method || '').toLowerCase() !== 'post') return fail(params, 405, 'method', 'POST only');
  try {
    const stores = await open(params);
    const { invite, error } = await checkInvite(stores, inviteOf(params));
    if (error) return fail(params, 401, error, 'This review link is not valid (any more): ask for a new one.');
    // (an AOE member testing as a reviewer on Production: view only)
    if (invite.viewOnly) return fail(params, 403, 'test-view', 'Testing as a reviewer on the live review: nothing is saved.');
    const page = String(params.page || '');
    const changes = Array.isArray(params.changes) ? params.changes : [];
    if (!page.startsWith('/') || page.length > 400) return fail(params, 400, 'bad-page', 'page must be a path');
    // (organisation entries may name other pages: a batch marks many pages in one save)
    const org = (c) => ORG_KINDS.includes(c.kind);
    // (the status page's bulk statuses: every change a page status, each its own page)
    const bulkStates = changes.length > 0 && changes.every((c) => c.kind === 'state' && typeof c.page === 'string');
    const many = (c) => org(c) || (bulkStates && c.kind === 'state');
    const max = changes.every(org) || bulkStates ? MAX_ORG_CHANGES : MAX_CHANGES;
    if (!changes.length || changes.length > max) return fail(params, 400, 'bad-changes', `1 to ${max} changes`);
    const bad = changes.find((c) => typeof c.item !== 'string' || !c.item || c.item.length > 300
      || !(REVIEW_KINDS.includes(c.kind) || REPLY_KIND.test(c.kind || ''))
      || typeof c.value !== 'string' || c.value.length > MAX_VALUE
      || (c.page !== undefined && c.page !== '*' && c.page !== page
        && !(many(c) && typeof c.page === 'string' && c.page.startsWith('/') && c.page.length <= 400)));
    if (bad) return fail(params, 400, 'bad-change', `not allowed: ${JSON.stringify(bad).slice(0, 120)}`);
    // a withdrawal: a message (or a comment's own text) already there gets withdrawn: true
    const withdrawal = (c) => (REPLY_KIND.test(c.kind) || c.kind === 'comment') && (c.rev ?? 0) > 0 && isWithdrawn(c.value);
    const badReply = changes.filter((c) => REPLY_KIND.test(c.kind) && !withdrawal(c))
      .map((c) => ({ c, problem: (c.rev ?? 0) !== 0 ? 'a reply is written once' : replyProblem(c.value, invite.role) }))
      .find((x) => x.problem);
    if (badReply) return fail(params, 400, 'bad-reply', badReply.problem);
    // (only its author withdraws a message: the invitation that wrote it)
    const withdrawals = changes.filter(withdrawal);
    if (withdrawals.length) {
      const space0 = spaceOf(invite.scope);
      const stored = await Promise.all(withdrawals.map((c) => entryOf(stores.client, space0, c.page || page, c.item, c.kind)));
      if (stored.some((e) => !e || e.inv !== invite.id)) return fail(params, 403, 'not-yours', 'Only its author can withdraw a message.');
      // (the older tool's { withdrawn: true } alone: the stored message, withdrawn)
      withdrawals.forEach((c, i) => {
        const sent = JSON.parse(c.value);
        if (Object.keys(sent).length === 1 && !isWithdrawn(stored[i].v)) Object.assign(c, { value: JSON.stringify(withdrawnOf(stored[i].v)) });
      });
      const kept = withdrawals.map((c, i) => withdrawalProblem(stored[i].v, c.value)).find(Boolean);
      if (kept) return fail(params, 400, 'bad-withdrawal', kept);
    }
    const badState = changes.filter((c) => c.kind === 'state')
      .map((c) => (c.item !== 'page' ? 'a page state is on item page' : stateProblem(c.value, invite.role)))
      .find(Boolean);
    if (badState) return fail(params, 400, 'bad-state', badState);
    const badDone = changes.filter((c) => c.kind.startsWith('done:')).map((c) => doneProblem(c.value)).find(Boolean);
    if (badDone) return fail(params, 400, 'bad-done', badDone);
    // batches the AOE team's; groups and representatives both sides' (on the page item)
    const orgChanges = changes.filter(org);
    const refused = orgChanges.find((c) => !ORG_BY_ROLE[c.kind].includes(invite.role));
    if (refused) return fail(params, 403, 'aoe-only', refused.kind === 'owner-aoe' ? 'Only the AOE team assigns pages to its members.' : 'Only the AOE team plans the batches.');
    const badOrg = orgChanges.map((c) => (c.item !== 'page' ? `a ${c.kind} is on item page` : orgProblem(c.kind, c.value))).find(Boolean);
    if (badOrg) return fail(params, 400, 'bad-org', badOrg);
    // owners (2 Dec 2026): a person of this review, of that side, whose pages include the page
    const owners = orgChanges.filter((c) => c.kind === 'owner-aoe' || c.kind === 'owner-reviewer');
    if (owners.some((c) => JSON.parse(c.value) !== null)) {
      let people = await peopleByRef(stores.state, spaceOf(invite.scope));
      // (someone added in the last seconds: read again once)
      if (owners.some((c) => JSON.parse(c.value) && !people.has(JSON.parse(c.value)))) {
        people = await peopleByRef(stores.state, spaceOf(invite.scope), { fresh: true });
      }
      const badOwner = owners.map((c) => {
        const ref = JSON.parse(c.value);
        if (ref === null) return null;
        const who = people.get(ref);
        const side = c.kind === 'owner-aoe' ? 'aoe' : 'reviewer';
        if (!who || who.removed) return 'that person is not part of this review';
        if (who.role !== side) return side === 'aoe' ? 'an AOE owner is a member of the AOE team' : 'a reviewers\' owner is a reviewer';
        return inScope({ paths: who.paths?.length ? who.paths : ['/'] }, c.page || page) ? null : `${who.name}'s pages don't include ${c.page || page}`;
      }).find(Boolean);
      if (badOwner) return fail(params, 400, 'bad-owner', badOwner);
    }
    orgChanges.forEach((c) => Object.assign(c, { org: true }));
    const pages = [...new Set(changes.map((c) => c.page || page))];
    const outside = pages.find((p) => !inScope(invite.scope, p));
    if (outside) return fail(params, 403, 'out-of-scope', outside === '*' ? 'Choices for all pages are not part of your review.' : 'This page is not part of your review.');
    const space = spaceOf(invite.scope);
    // bulk statuses: each page's status as stored now, its rev the one the change starts from
    if (bulkStates) {
      const now = await entriesOf(stores.client, space, pages, 'page', 'state');
      changes.forEach((c) => Object.assign(c, { rev: now.get(c.page)?.rev ?? 0 }));
    }
    // organisation changes: their values before from the review's summary (not read one by one)
    const summary = orgChanges.length ? await readSummary(stores.files, space) : null;
    const orgBefore = summary ? (p, kind) => {
      const s = summary.pages[p];
      if (!s) return null;
      if (kind === 'owner-aoe') return s.owners?.aoe ?? null;
      if (kind === 'owner-reviewer') return s.owners?.reviewer ?? null;
      if (tagColour(kind)) return (s.tags || []).includes(tagColour(kind));
      if (checkCategory(kind)) return !!s.checks?.[checkCategory(kind)];
      return kind === 'representative' ? !!s.representative : s[kind] ?? null;
    } : null;
    const result = await saveChanges(stores, {
      page, changes, by: invite.name, inv: invite.id, role: invite.role, space, orgBefore,
    });
    // the review's summary (the overview reads it): what was saved
    await updateSummary(stores, space, changes.filter((c, i) => result.results[i]?.ok)
      .map((c) => ({
        page: c.page || page, kind: c.kind, value: c.value, by: invite.name, at: new Date().toISOString(),
      })))
      .catch(() => null);
    return reply(params, 200, result);
  } catch (e) {
    return fail(params, 500, 'server', String(e.message || e).slice(0, 200));
  }
}
