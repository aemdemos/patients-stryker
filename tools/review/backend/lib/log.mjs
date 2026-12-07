/*
 * One log line per request (4 Dec 2026): every action's main is wrapped in `logged` when it is
 * bundled (deploy.mjs), and writes one JSON line to the activation's log when it answers:
 *   { review: 1, t, action, op, method, space, page, role, testing, signIn, refused, status,
 *     error, ms, files }
 * - op / method / space / page: from the request (page only when it is a path);
 * - role / testing / signIn (session | invitation) or refused (the sign-in's error code): set by
 *   core.mjs checkInvite through `noteRequest`, so the line says who asked without saying who;
 * - status: the HTTP status (private actions: 200, or their error code); error: the error code,
 *   or the first 200 characters of a crash's message; files: 'failed' when Files failed during
 *   the request (core.mjs noteOutage).
 * Never in a line: emails, names, tokens, message texts or other content. Preflights (OPTIONS)
 * aren't logged.
 * Where the lines are kept: the review's database, collection `requests` (admin op `requests`
 * reads them; lines older than 30 days go with the daily backup). Adobe I/O Runtime keeps no
 * log of an action that answers several requests at once (ours: up to 200 per container), nor a
 * record of a successful web request, so the line printed to the log (console) only shows where
 * an action runs one request at a time. Writing the line waits at most 1.5 s and never fails a
 * request.
 */
import { AsyncLocalStorage } from 'async_hooks';
import { dbClient, hasCredential } from './db.mjs';

const store = new AsyncLocalStorage();

/** facts about the request being answered (no-op outside a logged request) */
export function noteRequest(facts) {
  const ctx = store.getStore();
  if (ctx) Object.assign(ctx, facts);
}

const short = (v, n = 120) => (typeof v === 'string' && v ? v.slice(0, n) : undefined);

// (the error code of an answer: its body's error.code, the body parsed only when it failed)
function errorOf(result) {
  const body = result?.body;
  if (body && typeof body === 'object') return body.error?.code || (typeof body.error === 'string' ? short(body.error, 200) : undefined);
  if (typeof body === 'string' && body.startsWith('{') && body.length < 4000) {
    try {
      const v = JSON.parse(body);
      return v?.error?.code || undefined;
    } catch (e) {
      return undefined;
    }
  }
  return undefined;
}

export const REQUESTS = 'requests';
export const REQUESTS_DAYS = 30;
const DB_WAIT = 1500;

async function write(params, line) {
  const clean = Object.fromEntries(Object.entries(line).filter(([, v]) => v !== undefined && v !== ''));
  console.log(JSON.stringify(clean));
  if (!hasCredential(params)) return;
  try {
    const client = await dbClient(params);
    const { review, ...kept } = clean;
    await Promise.race([
      client.collection(REQUESTS).insertOne(kept),
      new Promise((ok) => { setTimeout(ok, DB_WAIT); }),
    ]);
  } catch (e) {
    // (the request's answer matters more than its line)
  }
}

/** the lines older than REQUESTS_DAYS removed (the daily backup) → how many */
export async function pruneRequests(client, days = REQUESTS_DAYS) {
  const before = new Date(Date.now() - days * 86400000).toISOString();
  const r = await client.collection(REQUESTS).deleteMany({ t: { $lt: before } });
  return r?.deletedCount ?? 0;
}

/**
 * the lines, newest first: { since (ISO, default: the last 24 hours), until, where: { action,
 * op, page, status, role, refused } (each an exact value), errors (true: status 400 and above, a
 * crash or an error code), limit (default 100, at most 1000) }
 */
export async function readRequests(client, q = {}) {
  const filter = {};
  const since = q.since || new Date(Date.now() - 86400000).toISOString();
  filter.t = { $gte: String(since), ...(q.until ? { $lt: String(q.until) } : {}) };
  const where = q.where && typeof q.where === 'object' ? q.where : {};
  ['action', 'op', 'role', 'refused', 'page'].forEach((k) => {
    if (typeof where[k] === 'string' && where[k]) filter[k] = where[k];
  });
  if (where.status !== undefined && where.status !== '') filter.status = Number.isNaN(Number(where.status)) ? where.status : Number(where.status);
  if (q.errors === true) filter.$or = [{ status: { $gte: 400 } }, { status: 'crash' }, { error: { $exists: true } }];
  const limit = Math.min(1000, Math.max(1, Number(q.limit) || 100));
  const docs = await client.collection(REQUESTS).find(filter).sort({ t: -1 }).limit(limit).toArray();
  return docs.map(({ _id, ...line }) => line);
}

export function logged(action, inner) {
  return async function main(params = {}) {
    const method = String(params.__ow_method || '').toLowerCase() || undefined;
    if (method === 'options') return inner(params);
    const ctx = {};
    const started = Date.now();
    const base = () => ({
      review: 1,
      t: new Date(started).toISOString(),
      action,
      op: short(params.op, 40),
      method,
      space: short(params.space, 20),
      page: typeof params.page === 'string' && params.page.startsWith('/') ? params.page.slice(0, 200) : undefined,
      role: ctx.role,
      testing: ctx.testing || undefined,
      signIn: ctx.signIn,
      refused: ctx.refused,
    });
    try {
      const result = await store.run(ctx, () => inner(params));
      const error = errorOf(result);
      await write(params, {
        ...base(),
        status: result?.statusCode || (error ? error : 200),
        error: result?.statusCode && result.statusCode < 400 ? undefined : error,
        ms: Date.now() - started,
        files: ctx.filesFailed ? 'failed' : undefined,
      });
      return result;
    } catch (e) {
      await write(params, {
        ...base(), status: 'crash', error: short(String(e?.message || e), 200), ms: Date.now() - started, files: ctx.filesFailed ? 'failed' : undefined,
      });
      throw e;
    }
  };
}
