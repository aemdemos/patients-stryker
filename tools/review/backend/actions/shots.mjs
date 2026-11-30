/*
 * Web action `shots`: a page's source shots (every snapshot of its source page, kept for
 * evidence) and the requests for a new one (lib/shots.mjs).
 * GET ?page=/us/en/…            → { versions (oldest first; anchors only in the newest), request }
 * GET ?page=…&version=<id>      → { version } (with its anchors)
 * POST { page }                 → { request, already } a new shot of the page, the AOE team only;
 *                                 the capture action is started at once and takes it (also every
 *                                 15 minutes), adding it to the history
 * POST { page, op: 'check' }    → { check } has the source page changed since its newest shot?
 *                                 (30 Nov 2026: before a QA note on the source screenshot) the
 *                                 daily check's steps for this page now, in the capture action; a
 *                                 confirmed change takes a new shot. Anyone of the review, at most
 *                                 once per page every 10 minutes (then the last check's outcome)
 * GET answers have check too: the page's last "check now" ({ at, state, result, shot } or null)
 * Any invitation reads (its space, its pages); header x-review-invite: <token>.
 */
import {
  open, checkInvite, inScope, reply, fail, isPreflight, inviteOf, spaceOf,
} from '../lib/core.mjs';
import { movedMessage } from '../lib/move.mjs';
import {
  readHistory, readRequest, requestShot, withoutLeaves,
} from '../lib/shots.mjs';
import { startCapture, startCheckPage } from '../lib/runtime.mjs';
import {
  readPageState, historyOf, readNow, nowFile, writeJson,
} from '../lib/changes.mjs';

// a page is checked at most once in this time (the last outcome stands meanwhile)
const CHECK_EVERY_MS = 10 * 60 * 1000;
// a check that started and never said how it ended counts as gone after this
const CHECK_GONE_MS = 5 * 60 * 1000;

export async function main(params) {
  if (isPreflight(params)) return reply(params, 204, '');
  if (movedMessage(params)) return fail(params, 410, 'moved', movedMessage(params));
  try {
    const stores = await open(params);
    const { invite, error } = await checkInvite(stores, inviteOf(params));
    if (error) return fail(params, 401, error, 'This review link is not valid (any more): ask for a new one.');
    const page = String(params.page || '');
    if (!page.startsWith('/') || page.length > 400) return fail(params, 400, 'bad-page', 'page must be a path');
    if (!inScope(invite.scope, page)) return fail(params, 403, 'out-of-scope', 'This page is not part of your review.');
    const space = spaceOf(invite.scope);
    const { files } = stores;
    const method = (params.__ow_method || 'get').toLowerCase();
    if (method === 'post' && params.op === 'check') {
      const last = await readNow(files, space, page);
      const age = last ? Date.now() - Date.parse(last.at) : Infinity;
      const running = last?.state === 'running' && age < CHECK_GONE_MS;
      if (running || (last?.state === 'done' && age < CHECK_EVERY_MS)) return reply(params, 200, { check: last, again: true });
      const check = { at: new Date().toISOString(), state: 'running', by: invite.name };
      await writeJson(files, nowFile(space, page), check);
      const started = await startCheckPage(space, page).catch(() => ({ status: 0 }));
      if (started.status !== 202) {
        const failed = { ...check, state: 'failed', reason: 'the check could not be started' };
        await writeJson(files, nowFile(space, page), failed);
        return reply(params, 200, { check: failed });
      }
      return reply(params, 200, { check });
    }
    if (method === 'post') {
      if (invite.role !== 'aoe') return fail(params, 403, 'aoe-only', 'Only the AOE team asks for new source shots.');
      const history = await readHistory(files, space, page);
      if (!history.versions.length) {
        return fail(params, 409, 'no-first-shot', 'This page has no source shot yet: the backend takes the first one once the page is published and in the migration scope table.');
      }
      const result = await requestShot(files, space, page, { by: invite.name, role: invite.role, inv: invite.id });
      // (the capture starts now; if one is running already, the request waits for the next)
      const started = await startCapture(space).catch(() => ({ status: 0 }));
      return reply(params, 200, { ...result, started: started.status === 202 });
    }
    const history = await readHistory(files, space, page);
    if (params.version) {
      const version = history.versions.find((v) => v.id === params.version);
      if (!version) return fail(params, 404, 'no-version', 'No such shot of this page.');
      return reply(params, 200, { version });
    }
    const last = history.versions.length - 1;
    return reply(params, 200, {
      versions: history.versions.map((v, i) => (i === last ? v : withoutLeaves(v))),
      request: await readRequest(files, space, page),
      check: await readNow(files, space, page),
      // the daily change check's record of the page (null: not in the check)
      changes: historyOf(await readPageState(files, space, page)),
    });
  } catch (e) {
    return fail(params, 500, 'server', String(e.message || e).slice(0, 200));
  }
}
