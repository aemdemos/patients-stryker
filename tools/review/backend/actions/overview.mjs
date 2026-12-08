/*
 * Web action `overview`: the review state of every page with entries in the invitation's scope,
 * for the status page (lib/states.mjs). Any valid invitation (reviewers and the AOE team).
 * GET with header x-review-invite → { at, reviewer, role, scope, pages: [{ page, state, threads,
 * choices, reviewed, reviewers, last, lastAoe }] }; pages without entries are not listed (the
 * status page shows them as not reviewed yet). groups: what each group consists of (30 Nov 2026,
 * lib/groups.mjs: { <id>: { description, by, at } }). Owners (2 Dec 2026): each page's owners
 * { aoe, reviewer } (person codes), people: { <code>: { name, role, paths, removed } } (names,
 * never emails) and me: the viewer's own code (a review session; null for an invitation link).
 * POST { op: 'group-info', id, description } → { id, group } (the AOE team; a reviewer for a group
 * with a page of theirs; empty: removed).
 * Colour tags (7 Dec 2026): each page's tags (colours), tagNames: { <colour>: { name, by, at } }
 * (lib/tags.mjs); POST { op: 'tag-name', colour, name } → { colour, tag } (either side; empty:
 * the colour without a name).
 */
import {
  open, checkInvite, inScope, reply, fail, isPreflight, inviteOf, spaceOf, outageOf,
} from '../lib/core.mjs';
import { movedMessage } from '../lib/move.mjs';
import { withGroupApproval } from '../lib/states.mjs';
import { summaryFor } from '../lib/summary.mjs';
import { readGroups, writeGroupInfo, groupInfoProblem } from '../lib/groups.mjs';
import { readTagNames, writeTagName, tagNameProblem } from '../lib/tags.mjs';
import { peopleByRef, personRef } from '../lib/people.mjs';
import { pageList } from '../lib/scope.mjs';

export async function main(params) {
  if (isPreflight(params)) return reply(params, 204, '');
  if (movedMessage(params)) return fail(params, 410, 'moved', movedMessage(params));
  try {
    const stores = await open(params);
    const { invite, error } = await checkInvite(stores, inviteOf(params));
    if (error) return fail(params, 401, error, 'This review link is not valid (any more): ask for a new one.');
    const space = spaceOf(invite.scope);
    // POST { op: 'group-info', id, description } (30 Nov 2026): what a group consists of, written
    // by the AOE team or a reviewer with a page of the group (empty: removed)
    if ((params.__ow_method || 'get').toLowerCase() === 'post') {
      if (invite.viewOnly) return fail(params, 403, 'test-view', 'Testing as a reviewer on the live review: nothing is saved.');
      // (a colour's name: either side, 7 Dec 2026)
      if (params.op === 'tag-name') {
        const bad = tagNameProblem(params.colour, params.name);
        if (bad) return fail(params, 400, 'bad-tag-name', bad);
        const tag = await writeTagName(stores.files, space, params.colour, params.name, invite.name);
        return reply(params, 200, { colour: params.colour, tag });
      }
      if (params.op !== 'group-info') return fail(params, 400, 'bad-op', 'op group-info or tag-name');
      const problem = groupInfoProblem(params.id, params.description);
      if (problem) return fail(params, 400, 'bad-group-info', problem);
      if (invite.role !== 'aoe') {
        const summary = await summaryFor(stores, space);
        const mine = Object.values(summary.pages).some((p) => p.group === params.id && inScope(invite.scope, p.page));
        if (!mine) return fail(params, 403, 'not-your-group', 'This group has none of your pages.');
      }
      const entry = await writeGroupInfo(stores.files, space, params.id, params.description, invite.name);
      return reply(params, 200, { id: params.id, group: entry });
    }
    // (the review's summary: one file instead of every entry; rebuild=1 builds it again)
    const [summary, groups, tagNames, people, list] = await Promise.all([
      summaryFor(stores, space, { rebuild: params.rebuild === '1' }),
      readGroups(stores.files, space),
      readTagNames(stores.files, space),
      peopleByRef(stores.state, space).catch(() => new Map()),
      // (the published pages: a group's representative while none is chosen is its first one)
      pageList(space, { files: stores.files }).catch(() => null),
    ]);
    // (the people by code: names only; an AOE member testing as a reviewer is no reviewer's code)
    const named = Object.fromEntries([...people].map(([ref, p]) => [ref, {
      name: p.name, role: p.role, paths: p.paths?.length ? p.paths : ['/'], ...(p.removed ? { removed: true } : {}),
    }]));
    const me = invite.session && invite.email && !invite.testing ? personRef(space, invite.email) : null;
    // (3 Dec 2026: group approval from the representative only, over every page of the review,
    // then the viewer's pages: their group's representative may be outside them)
    const published = list?.pages ? new Set(list.pages.filter((p) => p.published).map((p) => p.path)) : null;
    const pages = withGroupApproval(Object.values(summary.pages).map(({ _at, ...p }) => p), { published })
      .filter((p) => inScope(invite.scope, p.page));
    return reply(params, 200, {
      at: new Date().toISOString(), built: summary.built, reviewer: invite.name, role: invite.role, scope: invite.scope, pages, groups: groups.groups, tagNames: tagNames.tags, people: named, me,
      // (every group id in use, pages outside the scope's too: a new group's number never repeats one)
      groupIds: [...new Set(Object.values(summary.pages).map((p) => p.group).filter(Boolean))],
      // (the AOE team only: Files failing and the workaround on, 3 Dec 2026; null when not)
      ...(invite.role === 'aoe' ? { outage: await outageOf(stores.client) } : {}),
    });
  } catch (e) {
    return fail(params, 500, 'server', String(e.message || e).slice(0, 200));
  }
}
