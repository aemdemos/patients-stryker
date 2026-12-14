/*
 * Review backend (App Builder): what the actions share. Entries and invitations in App Builder
 * Database (page documents, lib/dbstate.mjs, DATABASE.md), the durable record in Files (one audit
 * file per save batch, the signing key, the daily backups), invitation tokens, CORS.
 *
 * An entry, as the backend names it: key `p.<page>.<item>.<kind>` (page `*`, a group's choice:
 * `g.<item>.<kind>`), the parts base64url-encoded, the space as prefix; value JSON
 * { v: <the tool's value, a JSON string>, by, at, rev, inv, role }. Invitations: `i.<id>`.
 * Stored: one document per page (its entries as fields), one per invitation.
 * Threads: a comment or QA note opens one; every message is its own entry, kind
 * `reply:<comment|note>:<id>`, value { text, status? }, written once; `done:<comment|note>` ticks a
 * thread done. The page status (kind `state` on item `page`) says whose turn it is. Roles:
 * `reviewer` (the customer) and `aoe` (the AOE team), from the invitation. The rules are
 * tools/review/threads.js.
 */
import crypto from 'crypto';
import {
  STATES_BY_ROLE, ANSWER_STATES, stateAllowed, TAG_KINDS, CHECK_KINDS,
} from '../../threads.js';
import filesLib from '@adobe/aio-lib-files';
import { dbClient, hasCredential } from './db.mjs';
import { noteRequest } from './log.mjs';
import {
  kv, pageRows, allRows, saveEntry, saveMany,
} from './dbstate.mjs';

export const SECRET_FILE = 'secrets/signing.json';
// what reviewers may save; `status:*` rows are the AOE team's (admin action only)
export const REVIEW_KINDS = ['variant', 'width', 'background', 'text', 'comment', 'reviewed', 'note', 'state', 'done:comment', 'done:note', 'batch', 'group', 'representative', 'owner-aoe', 'owner-reviewer', ...TAG_KINDS, ...CHECK_KINDS];
export const MAX_VALUE = 20000;
export const MAX_IMAGES = 6;
export const REPLY_KIND = /^reply:(comment|note):[A-Za-z0-9_-]{6,40}$/;
export const ROLES = ['reviewer', 'aoe'];

/** a page status (kind `state`): each side its own statuses (threads.js), or '' (cleared) */
export function stateProblem(value, role) {
  let v;
  try {
    v = JSON.parse(value);
  } catch (e) {
    return 'a page status is JSON';
  }
  return stateAllowed(v, role) ? null : `this side sets: ${(STATES_BY_ROLE[role] || []).join(', ')}`;
}

/** a Done mark (kind `done:<comment|note>`): true or false */
export function doneProblem(value) {
  return value === 'true' || value === 'false' ? null : 'a Done mark is true or false';
}

/**
 * A reply's value, checked for the writer's role: reviewers may close a thread (`resolve`), only
 * the AOE team gives a status; a reply has text, an action or a status. → error text or null
 */
export function replyProblem(value, role) {
  let v;
  try {
    v = JSON.parse(value);
  } catch (e) {
    return 'a reply is JSON';
  }
  if (!v || typeof v !== 'object' || Array.isArray(v)) return 'a reply is an object';
  if (v.text !== undefined && (typeof v.text !== 'string' || v.text.length > MAX_VALUE)) return 'text: a string';
  if (v.action !== undefined) return 'whose turn it is is the page status now, not a message';
  if (v.status !== undefined) {
    if (role !== 'aoe') return 'only the AOE team gives a status';
    if (!v.status || !ANSWER_STATES.includes(v.status.state)) return `status.state: ${ANSWER_STATES.join(', ')}`;
  }
  // pictures (25 Nov 2026): up to 6, each { id, w, h, t? } of a picture uploaded with the images
  // action (t: its small version for the chat, uploaded the same way)
  if (v.images !== undefined) {
    if (!Array.isArray(v.images) || !v.images.length || v.images.length > MAX_IMAGES) return `images: 1 to ${MAX_IMAGES} pictures`;
    const bad = v.images.find((i) => !i || typeof i !== 'object' || !/^img-[a-z0-9]{16}$/.test(i.id || '')
      || (i.t !== undefined && !/^img-[a-z0-9]{16}$/.test(i.t))
      || ![i.w, i.h].every((x) => x === undefined || (Number.isInteger(x) && x > 0 && x < 100000)));
    if (bad) return 'images: { id, w, h } each';
  }
  if (!v.text && !v.status && !v.images) return 'a message needs text, a status or a picture';
  return null;
}
export const MAX_CHANGES = 100;
// (organisation only, e.g. a batch for many pages: more at once)
export const MAX_ORG_CHANGES = 3000;
// entries written at the same time by a save
const SAVE_PARALLEL = 20;
export const TOOL = 'https://standardise-v3--stryker-com--strykerenterprise.aem.page/tools/review/index.html';
// the reviews kept apart in this backend: std (the standard pages, the default and the keys of
// before) and main (the client review of the migrated pages on main, at their final paths)
export const SPACES = {
  std: { tool: TOOL },
  main: {
    tool: 'https://main--stryker-com--strykerenterprise.aem.page/tools/review/index.html',
    // the migration scope table (DA sheet, previewed) and the published pages (live index)
    scope: 'https://main--stryker-com--strykerenterprise.aem.page/review/migration-scope.json',
    live: 'https://main--stryker-com--strykerenterprise.aem.live/us/en/query-index.json',
    // the pages' status in Adobe's admin service (publish and preview times, lib/published.mjs)
    status: 'https://admin.hlx.page/status/strykerenterprise/stryker-com/main',
  },
};
/** an invitation scope's space (std when it names none or an unknown one) */
export const spaceOf = (scope) => (scope && SPACES[scope.space] && scope.space) || 'std';
// the key prefix of a space: none for std, `<space>.` for the others
const prefixOf = (space) => (!space || space === 'std' ? '' : `${space}.`);
const ORIGINS = [
  /^https:\/\/[a-z0-9-]+--stryker-com--strykerenterprise\.aem\.page$/,
  // (the published site: the reviewers' host with the DA sign-in; DA's preview: its sign-in page)
  /^https:\/\/[a-z0-9-]+--stryker-com--strykerenterprise\.aem\.live$/,
  /^https:\/\/[a-z0-9-]+--stryker-com--strykerenterprise\.preview\.da\.live$/,
  /^https:\/\/preview-aemcoder\.adobe\.io$/,
  /^http:\/\/localhost(:\d+)?$/,
];

const b64 = (s) => Buffer.from(String(s)).toString('base64url');
const unb64 = (s) => Buffer.from(s, 'base64url').toString();

export function entryKey(page, item, kind, space = 'std') {
  const pre = prefixOf(space);
  return page === '*' ? `${pre}g.${b64(item)}.${b64(kind)}` : `${pre}p.${b64(page)}.${b64(item)}.${b64(kind)}`;
}
export const pagePattern = (page, space = 'std') => `${prefixOf(space)}p.${b64(page)}.*`;
export const GROUP_PATTERN = 'g.*';
export const groupPattern = (space = 'std') => `${prefixOf(space)}g.*`;

/** a key → its page, item and kind (the space prefix, if any, left out) */
export function parseKey(key) {
  let parts = key.split('.');
  if (SPACES[parts[0]] && parts[0] !== 'std') parts = parts.slice(1);
  if (parts[0] === 'g' && parts.length === 3) return { page: '*', item: unb64(parts[1]), kind: unb64(parts[2]) };
  if (parts[0] === 'p' && parts.length === 4) return { page: unb64(parts[1]), item: unb64(parts[2]), kind: unb64(parts[3]) };
  return null;
}

/* ---------- invitation tokens: <payload>.<HMAC-SHA256>, both base64url ---------- */

export function sign(payload, secret) {
  const body = b64(JSON.stringify(payload));
  const mac = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${mac}`;
}

/** the payload of a token with a valid signature, else null (expiry and revocation: checkInvite) */
export function verify(token, secret) {
  if (typeof token !== 'string' || token.length > 2000 || !token.includes('.')) return null;
  const [body, mac] = token.split('.');
  const want = crypto.createHmac('sha256', secret).update(body).digest();
  let got;
  try {
    got = Buffer.from(mac, 'base64url');
  } catch (e) {
    return null;
  }
  if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return null;
  try {
    return JSON.parse(unb64(body));
  } catch (e) {
    return null;
  }
}

/** may an invitation's scope touch this page (`*` = group choices) */
export function inScope(scope, page) {
  if (page === '*') return scope.groups !== false;
  return (scope.paths || []).some((p) => page === p || page.startsWith(p.endsWith('/') ? p : `${p}/`) || p === '/');
}

/* ---------- storage ---------- */

/**
 * the stores: the database (its token from the package's credential in params; the key–value
 * view `state` and the client) and Files
 */
/**
 * Files, opened (2 Dec 2026: with two more tries): its keys come from Adobe's token service
 * (TVM), which now and then refuses one call ("ERROR_BAD_CREDENTIALS … unauthorized access to the
 * TVM"); a moment later it answers again. Before, every action failed with a 500 then.
 */
async function openFiles() {
  let last = null;
  for (let i = 0; i < 3; i += 1) {
    try {
      return await filesLib.init();
    } catch (e) {
      last = e;
      if (!/BAD_CREDENTIALS|TVM|ECONNRESET|ETIMEDOUT|socket hang up|50[234]/i.test(String(e?.message || e))) throw e;
      await new Promise((ok) => { setTimeout(ok, 500 * (i + 1)); });
    }
  }
  throw last;
}

/**
 * Files that can't be opened (2 Dec 2026: Adobe's token service refused every call in one region,
 * Europe): every use throws that error, so only what really needs Files fails; the database (its
 * own credential) and the signing key's copy there keep sign-in, sessions and the overview going
 */
const unavailableFiles = (error) => new Proxy({}, {
  get: (target, name) => (name === 'then' ? undefined : async () => { throw error; }),
});

// (the database for the signing key's copy: set by open, per container)
let secretDb = null;

/*
 * The outage record (3 Dec 2026): whenever Files fails as in the outage (Adobe's token service,
 * the network) and the workaround takes over, the database keeps when it started, the last
 * failure and whether a temporary signing key was made, so the AOE team's pages can say why some
 * parts don't work (outageOf, in the overview and the People page). One document, `outages`
 * `files`; a failure more than an hour after the last one starts a new record. Written at most
 * once a minute per container.
 */
const OUTAGE_ERROR = /BAD_CREDENTIALS|TVM|ECONNRESET|ETIMEDOUT|socket hang up|50[234]/i;
const OUTAGES = 'outages';
const OUTAGE_GAP = 60 * 60 * 1000;
let outageWritten = 0;
// (force: admin outage simulate, the tests' way through this very code)
export async function noteOutage(error, extra = {}, { force = false } = {}) {
  if (!OUTAGE_ERROR.test(String(error?.message || error))) return;
  // (the request's log line says Files failed)
  noteRequest({ filesFailed: true });
  if (!secretDb) return;
  if (!force && !extra.temporaryKey && Date.now() - outageWritten < 60000) return;
  outageWritten = Date.now();
  const now = new Date().toISOString();
  const coll = secretDb.collection(OUTAGES);
  try {
    // (findOne throws when there is no such document: none then)
    const had = await coll.findOne({ _id: 'files' }, { readPreference: 'primary' }).catch(() => null);
    const fresh = !had || Date.now() - Date.parse(had.last || 0) > OUTAGE_GAP;
    const doc = fresh ? { _id: 'files', since: now, count: 0 } : had;
    await coll.replaceOne({ _id: 'files' }, {
      ...doc, last: now, count: (doc.count || 0) + 1, error: String(error?.message || error).slice(0, 200), ...extra,
    }, { upsert: true });
  } catch (e) {
    outageWritten = 0;
  }
}

/** Files as opened, its failures in the outage recorded (the error still thrown) */
const watchedFiles = (files) => new Proxy(files, {
  get: (target, name) => {
    const v = target[name];
    if (typeof v !== 'function') return v;
    return async (...args) => {
      try {
        return await v.apply(target, args);
      } catch (e) {
        await noteOutage(e);
        throw e;
      }
    };
  },
});

/**
 * the outage, for the AOE team's pages: null when Files hasn't failed in the last 30 minutes;
 * else { since, last, count, ongoing (a failure in the last 5 minutes), temporaryKey }
 */
export async function outageOf(client) {
  if (!client) return null;
  const doc = await client.collection(OUTAGES).findOne({ _id: 'files' }, { readPreference: 'primary' }).catch(() => null);
  const ago = doc ? Date.now() - Date.parse(doc.last || 0) : Infinity;
  if (!(ago < 30 * 60 * 1000)) return null;
  return {
    since: doc.since, last: doc.last, count: doc.count || 0, ongoing: ago < 5 * 60 * 1000, temporaryKey: doc.temporaryKey || '',
  };
}

/*
 * The site token (9 Dec 2026): the package parameter REVIEW_SITE_TOKEN, a site token of
 * strykerenterprise/stryker-com in the preview access, so the backend reads the previews behind
 * the site login (the scope table, lib/scope.mjs). Kept from the action's params by open; never
 * logged, never sent anywhere but the site's own addresses.
 */
let siteTokenKept = '';
export const siteToken = () => siteTokenKept;
/*
 * The Admin API key (9 Dec 2026): the package parameter REVIEW_ADMIN_KEY, an API key of
 * strykerenterprise/stryker-com with the role basic_author (reads the pages' status, can't
 * publish; expires 9 Dec 2027), so the backend reads when the pages were last published and
 * previewed itself (lib/published.mjs). Same care as the site token: only to admin.hlx.page.
 */
let adminKeyKept = '';
export const adminKey = () => adminKeyKept;

export async function open(params = null) {
  if (params?.REVIEW_SITE_TOKEN) siteTokenKept = String(params.REVIEW_SITE_TOKEN);
  if (params?.REVIEW_ADMIN_KEY) adminKeyKept = String(params.REVIEW_ADMIN_KEY);
  let files;
  let failed = null;
  try {
    files = await openFiles();
  } catch (e) {
    failed = e;
    files = unavailableFiles(e);
  }
  if (!hasCredential(params)) {
    // (Files only: an action that reads no entries, or a call without the package's parameters)
    const none = () => { throw new Error('the database needs the action\'s params (its credential)'); };
    return { state: new Proxy({}, { get: none }), files, client: null };
  }
  const client = await dbClient(params);
  const state = kv(client);
  state.client = client;
  secretDb = client;
  if (failed) await noteOutage(failed);
  else files = watchedFiles(files);
  return { state, files, client };
}

/** the signing key (created once by the admin action's `setup`, never leaves the project) */
// (the key, once read: it never changes; and whether its copy in the database is there)
let secretKept = null;
let secretCopied = false;
const SECRETS = 'secrets';
async function secretFromDb() {
  if (!secretDb) return null;
  const doc = await secretDb.collection(SECRETS).findOne({ _id: 'signing' }).catch(() => null);
  return doc?.key || null;
}
async function secretToDb(key) {
  if (!secretDb || secretCopied) return;
  secretCopied = true;
  await secretDb.collection(SECRETS).replaceOne({ _id: 'signing' }, { _id: 'signing', key, at: new Date().toISOString() }, { upsert: true }).catch(() => { secretCopied = false; });
}

/**
 * the signing key: from Files (its home), copied into the database when read (2 Dec 2026), and
 * read from there when Files can't be reached; kept in memory once read
 */
export async function secretOf(files, create = false) {
  if (secretKept) {
    await secretToDb(secretKept);
    return secretKept;
  }
  try {
    const buf = await files.read(SECRET_FILE);
    secretKept = JSON.parse(buf.toString()).key;
    await secretToDb(secretKept);
    return secretKept;
  } catch (e) {
    // (the copy is read each time, never kept: once Files answers again, every container goes
    // back to the key in Files at once)
    const copy = await secretFromDb();
    if (copy) return copy;
    // (Files unreachable and no copy yet, 2 Dec 2026: a temporary key in the database, the same
    // one for every container (the first one written wins); sessions signed before can't be
    // checked, so people sign in again; once Files answers, its key replaces this one)
    if (secretDb && /BAD_CREDENTIALS|TVM|ECONNRESET|ETIMEDOUT|socket hang up|50[234]/i.test(String(e?.message || e))) {
      const coll = secretDb.collection(SECRETS);
      await coll.updateOne({ _id: 'signing' }, { $setOnInsert: { key: crypto.randomBytes(32).toString('base64url'), temporary: true, at: new Date().toISOString() } }, { upsert: true }).catch(() => null);
      const made = await secretFromDb();
      if (made) {
        await noteOutage(e, { temporaryKey: (await secretDb.collection(SECRETS).findOne({ _id: 'signing' }).catch(() => null))?.at || new Date().toISOString() });
        return made;
      }
    }
    if (!create) throw new Error('not set up: run the admin action with op "setup"');
    // (a key that is there but could not be read: never replaced, every invitation depends on it)
    if ((await files.list(SECRET_FILE)).length) throw e;
    const key = crypto.randomBytes(32).toString('base64url');
    await files.write(SECRET_FILE, JSON.stringify({ key, created: new Date().toISOString() }));
    return key;
  }
}

/*
 * Test writes on Production (30 Nov 2026): an AOE member's reviewer test is view only there,
 * unless the developers open it for a while (admin test-writes { hours }; it closes by itself at
 * `until`, or with { off: true }). test-writes.json { until, at, by }; read at most every 30 s.
 */
const TEST_WRITES_FILE = 'test-writes.json';
let testWritesKept = { at: 0, until: '' };
export async function testWritesUntil(files) {
  if (Date.now() - testWritesKept.at < 30000) return testWritesKept.until;
  let until = '';
  try {
    until = JSON.parse((await files.read(TEST_WRITES_FILE)).toString()).until || '';
  } catch (e) {
    until = '';
  }
  testWritesKept = { at: Date.now(), until };
  return until;
}
export const testWritesOpen = async (files) => {
  const until = await testWritesUntil(files);
  return !!until && Date.parse(until) > Date.now();
};
/** opened until a time (ISO), or closed ('') → what is kept */
export async function setTestWrites(files, until) {
  const kept = { until, at: new Date().toISOString(), by: 'developers (admin)' };
  await files.write(TEST_WRITES_FILE, JSON.stringify(kept));
  testWritesKept = { at: 0, until: '' };
  return kept;
}

/** an invitation token → its reviewer, or an error code */
/** a person's key (people.mjs; dbstate.mjs: the people collection): u.<space>.<email, base64url> */
export const personKey = (space, email) => `u.${space}.${Buffer.from(String(email).toLowerCase()).toString('base64url')}`;

/**
 * a review session's person (people.mjs; branch da-app-v3, 27 Nov 2026), read on every call (a
 * removed person is refused at once), in the shape of an invitation
 */
async function sessionIdentity(state, payload, files) {
  const stored = await state.get(personKey(payload.sp, payload.e));
  const person = stored && JSON.parse(stored.value);
  if (!person || person.removed) return { error: 'removed' };
  // (an AOE member testing as a reviewer, 29 Nov 2026: a reviewer's rights, a name of its own,
  // which the summary counts as a test reviewer's; view only on Production: saves refused)
  const testing = payload.r === 'reviewer' && person.role === 'aoe';
  const role = person.role === 'aoe' && !testing ? 'aoe' : 'reviewer';
  // (on Production view only, unless test writes are open: testWritesOpen)
  const production = !/-stage$/.test(process.env.__OW_NAMESPACE || '');
  const viewOnly = testing && (!!payload.vo || (production && !(await testWritesOpen(files))));
  return {
    invite: {
      id: testing ? `p:${person.email}#reviewer` : `p:${person.email}`,
      name: testing ? `${person.name} (testing as reviewer)` : person.name,
      email: person.email,
      ...(testing ? { testing: true, viewOnly } : {}),
      // (as an invitation's scope: the results for everyone, groups shown)
      scope: {
        paths: person.paths?.length ? person.paths : ['/'],
        groups: true,
        results: true,
        role,
        ...(payload.sp === 'std' ? {} : { space: payload.sp }),
      },
      exp: payload.exp,
      role,
      session: true,
    },
  };
}

/** the sign-in of a request, its role (or why it was refused) noted for its log line (log.mjs) */
export async function checkInvite(stores, token) {
  const got = await readInvite(stores, token);
  if (got.invite) {
    noteRequest({
      role: got.invite.role, testing: !!got.invite.testing, signIn: got.invite.session ? 'session' : 'invitation',
    });
  } else noteRequest({ refused: got.error });
  return got;
}

async function readInvite({ state, files }, token) {
  if (!token) return { error: 'no-invite' };
  const payload = verify(token, await secretOf(files));
  if (!payload) return { error: 'bad-invite' };
  if (payload.exp && Date.parse(payload.exp) < Date.now()) return { error: 'expired' };
  // (a review session: the DA sign-in's, for a person of the review)
  if (payload.k === 's') return sessionIdentity(state, payload, files);
  const stored = await state.get(`i.${payload.id}`);
  const invite = stored && JSON.parse(stored.value);
  if (!invite || invite.revoked) return { error: 'revoked' };
  const role = ROLES.includes(invite.scope?.role) ? invite.scope.role : 'reviewer';
  return {
    invite: {
      id: payload.id, name: invite.name, scope: invite.scope, exp: invite.exp, role,
    },
  };
}

/**
 * a page's entries and every group choice of a space, as rows ({ page, item, kind, value,
 * reviewer, time, rev }): two documents, each read from the primary (always the newest write)
 */
export async function readPage(state, page, space = 'std') {
  const [own, groups] = await Promise.all([pageRows(state.client, space, page), pageRows(state.client, space, '*')]);
  return [...own, ...groups];
}

/** every entry of a space (the admin export, the summary): a list, may be a moment behind */
export async function readAll(state, space = 'std') {
  return allRows(state.client, space);
}

/**
 * Saves changes: each one only when its entry is still at the rev it started from (else a
 * conflict: someone else changed it), checked by the database inside the write; organisation
 * entries (the newest wins) many at a time. One audit file per batch (the durable record).
 */
export async function saveChanges({ state, files }, {
  page, changes, by, inv, role = 'reviewer', space = 'std', orgBefore = null,
}) {
  const { client } = state;
  const at = new Date().toISOString();
  const results = new Array(changes.length);
  const audits = new Array(changes.length);
  const entryOf = (c, rev) => ({
    v: c.value, by, at, rev, inv, role,
  });
  // organisation: one bulk write; its values before from the review's summary (for the audit)
  const org = changes.map((c, i) => [c, i]).filter(([c]) => c.org);
  if (org.length) {
    await saveMany(client, org.map(([c]) => ({
      space, page: c.page || page, item: c.item, kind: c.kind, entry: entryOf(c, 1),
    })));
    org.forEach(([c, i]) => {
      const p = c.page || page;
      const known = orgBefore ? orgBefore(p, c.kind) : undefined;
      results[i] = {
        page: p, item: c.item, kind: c.kind, ok: true, rev: 1,
      };
      audits[i] = {
        page: p, item: c.item, kind: c.kind, before: known === undefined || known === null ? null : { v: JSON.stringify(known), from: 'summary' }, after: c.value, rev: 1,
      };
    });
  }
  // the others: each with its rev check, SAVE_PARALLEL at once; the changes to one entry in order
  const one = async (c, i) => {
    const p = c.page || page;
    const started = c.rev ?? 0;
    const r = await saveEntry(client, {
      space, page: p, item: c.item, kind: c.kind, entry: entryOf(c, started + 1), rev: started,
    });
    if (!r.ok) {
      results[i] = {
        page: p, item: c.item, kind: c.kind, ok: false, conflict: true, rev: r.rev, by: r.by, at: r.at,
      };
      return;
    }
    results[i] = {
      page: p, item: c.item, kind: c.kind, ok: true, rev: r.rev,
    };
    audits[i] = {
      page: p, item: c.item, kind: c.kind, before: r.before ? { v: r.before.v, by: r.before.by, at: r.before.at } : null, after: c.value, rev: r.rev,
    };
  };
  const byKey = new Map();
  changes.forEach((c, i) => {
    if (c.org) return;
    const key = entryKey(c.page || page, c.item, c.kind, space);
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push(i);
  });
  const queues = [...byKey.values()];
  let next = 0;
  const worker = async () => {
    while (next < queues.length) {
      const q = queues[next];
      next += 1;
      for (const i of q) await one(changes[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(SAVE_PARALLEL, queues.length) }, worker));
  const audit = audits.filter(Boolean);
  if (audit.length) {
    // (a space's audit files in a folder of their own: <space>/audit/…; std's in audit/)
    const dir = space && space !== 'std' ? `${space}/audit` : 'audit';
    const name = `${dir}/${at.slice(0, 10)}/${at.replace(/[:.]/g, '-')}-${crypto.randomBytes(4).toString('hex')}.json`;
    const record = {
      at, by, inv, role, changes: audit,
    };
    try {
      await files.write(name, JSON.stringify(record));
    } catch (e) {
      // (Files unreachable, 2 Dec 2026: the audit record kept in the database instead, its
      // file name kept with it; the save itself is already done)
      await client.collection('audit-fallback').insertOne({ name, ...record }).catch(() => null);
    }
  }
  return { at, results };
}

/* ---------- web responses ---------- */

export function cors(params) {
  const origin = params.__ow_headers?.origin || '';
  if (!ORIGINS.some((re) => re.test(origin))) return {};
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type, x-review-invite, authorization',
    'access-control-max-age': '600',
    vary: 'origin',
  };
}

export const reply = (params, statusCode, body) => ({
  statusCode,
  headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...cors(params) },
  body,
});
export const fail = (params, statusCode, code, message) => reply(params, statusCode, { error: { code, message } });
export const isPreflight = (params) => (params.__ow_method || '').toLowerCase() === 'options';
export const inviteOf = (params) => params.__ow_headers?.['x-review-invite'] || '';
