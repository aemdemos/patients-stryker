/*
 * Web action `signin` (27 Nov 2026, branch da-app-v3): the DA sign-in. The tool's start page,
 * opened as a Document Authoring app, sends the user's Adobe token (authorization: Bearer …) and
 * the review (?space=main); Adobe IMS says whose token it is (people.mjs adobeId), the review's
 * people list says whether that email may review and how; a review session of 12 hours comes back
 * (people.mjs issueSession), the Adobe token is not kept.
 * GET ?space=… → { session, expires, email, name, role, paths }; an AOE member's answer has
 * reviewerTest too: a second session with a reviewer's rights, to test as a reviewer (29 Nov
 * 2026; view only on Production)
 *   401 the sign-in not accepted · 403 { error: not-in-review, email } signed in, not on the list
 * Switching view (3 Dec 2026), with the review session instead of an Adobe token (header
 * x-review-invite): GET ?as=reviewer from an AOE member's session → { session, expires, viewOnly }
 * (the "test as reviewer" one, view only on Production as at the sign-in); GET ?as=aoe from that
 * test session → the AOE member's own session again. Only for a person of the review whose role
 * is the AOE team (the person is read again: a removed one is refused).
 */
import {
  open, reply, fail, isPreflight, SPACES, testWritesOpen, checkInvite, inviteOf,
} from '../lib/core.mjs';
import { movedMessage } from '../lib/move.mjs';
import {
  adobeId, getPerson, issueSession, isProduction,
} from '../lib/people.mjs';

export async function main(params) {
  if (isPreflight(params)) return reply(params, 204, '');
  if (movedMessage(params)) return fail(params, 410, 'moved', movedMessage(params));
  const space = String(params.space || 'main');
  if (!SPACES[space]) return fail(params, 400, 'bad-space', 'No such review.');
  if (params.as === 'reviewer' || params.as === 'aoe') {
    try {
      const stores = await open(params);
      const { invite, error } = await checkInvite(stores, inviteOf(params));
      if (error) return fail(params, 401, error, 'Your sign-in is not valid: sign in again.');
      // (an AOE member's own session, or their test session as a reviewer)
      const aoeMember = invite.session && (invite.role === 'aoe' || invite.testing);
      if (!aoeMember || !invite.email) return fail(params, 403, 'aoe-only', 'Only the AOE team can switch to the reviewers\' view.');
      if (params.as === 'reviewer') {
        const viewOnly = isProduction() && !(await testWritesOpen(stores.files));
        return reply(params, 200, { ...(await issueSession(stores.files, space, invite.email, { asReviewer: true })), viewOnly });
      }
      return reply(params, 200, await issueSession(stores.files, space, invite.email));
    } catch (e) {
      return fail(params, 500, 'server', String(e.message || e).slice(0, 200));
    }
  }
  const token = String(params.__ow_headers?.authorization || '').replace(/^Bearer\s+/i, '').trim();
  const who = await adobeId(token);
  if (who.error) return fail(params, who.error.status, who.error.code, who.error.message);
  try {
    const stores = await open(params);
    const person = await getPerson(stores.state, space, who.email);
    if (!person || person.removed) {
      return reply(params, 403, {
        email: who.email,
        error: { code: 'not-in-review', message: `You're signed in as ${who.email}, which isn't part of this review: ask the AOE team to add it.` },
      });
    }
    const { session, expires } = await issueSession(stores.files, space, who.email);
    const reviewerTest = person.role === 'aoe'
      ? { ...(await issueSession(stores.files, space, who.email, { asReviewer: true })), viewOnly: isProduction() && !(await testWritesOpen(stores.files)) }
      : undefined;
    return reply(params, 200, {
      session, expires, email: person.email, name: person.name, role: person.role, paths: person.paths, reviewerTest,
    });
  } catch (e) {
    return fail(params, 500, 'server', String(e.message || e).slice(0, 200));
  }
}
