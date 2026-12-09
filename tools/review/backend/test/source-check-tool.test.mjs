#!/usr/bin/env node
/*
 * The source check in the background (1 Dec 2026), in a browser on the review's dev server (Stage
 * by default): a page that stays open a few seconds, and wasn't checked in the last hour, has its
 * live source checked against its newest screenshot without a word; a note started while the
 * check runs shows the card and waits; opened again within the hour, the page isn't checked again
 * and a note shows no card at all; a page flipped past within the few seconds isn't checked. A reviewer test person on two published pages nobody used (removed after; the test
 * writes no entries).
 * usage: node tools/review/backend/test/source-check-tool.test.mjs <dev server, e.g. http://localhost:3223>
 */
import { createRequire } from 'module';
import { REVIEW } from '../../config.js';
import { TEST, actionUrl } from '../target.mjs';
import { testPerson, dropPerson } from './test-person.mjs';

const S = '/home/node/.excat-marketplaces/excat-marketplace/excat/skills/excat-content-import/scripts';
const { chromium } = createRequire(`${S}/package.json`)('playwright');
const base = process.argv[2] || 'http://localhost:3223';
const SPACE = REVIEW.space;
const admin = async (p) => (await (await fetch(actionUrl(TEST.ns), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ space: SPACE, ...p }) })).json()).body;
let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${String(detail).slice(0, 300)}`}`);
  if (!ok) failed += 1;
};

const ORG = ['batch', 'group', 'representative'];
// (organisation is no use: batches, groups and, since 7 Dec 2026, colour tags)
const used = new Set((await admin({ op: 'export' })).rows.filter((r) => !ORG.includes(r.kind) && !r.kind.startsWith('tag-')).map((r) => r.page));
const live = await (await fetch('https://main--stryker-com--strykerenterprise.aem.live/us/en/query-index.json?limit=2000')).json();
// (two unused published pages with a screenshot, not checked in the last hour: their last check
// read as the tool reads it, by a throwaway person on them)
const candidates = live.data.map((p) => p.path).filter((p) => !used.has(p) && /\/news\/20/.test(p)).sort().slice(0, 40);
const histories = await Promise.all(candidates.map((page) => admin({ op: 'shot-history', page }).then((h) => ({ page, ok: !!h?.versions?.length }))));
const withShots = histories.filter((h) => h.ok).map((h) => h.page);
const WEB = `https://${TEST.ns}.adobeioruntime.net/api/v1/web/std-review`;
const probe = await testPerson(admin, { name: 'tool test source check probe', paths: withShots, space: SPACE });
const lastCheck = async (page) => {
  const r = await fetch(`${WEB}/shots?page=${encodeURIComponent(page)}`, { headers: { 'x-review-invite': probe.token } });
  const c = (await r.json()).check;
  return Date.parse(c?.done || c?.at || '') || 0;
};
const fresh = [];
await Promise.all(withShots.map(async (page) => {
  if (Date.now() - (await lastCheck(page)) > 65 * 60 * 1000) fresh.push(page);
}));
await dropPerson(admin, probe);
const [PAGE, OTHER] = fresh.sort();
console.log(`test pages: ${PAGE}, ${OTHER}`);
const rev = await testPerson(admin, {
  name: 'tool test source check', paths: [PAGE, OTHER], days: 1, space: SPACE,
});
const browser = await chromium.launch();
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 } });
  await ctx.route(/altcha|captcha/, (r) => r.abort());
  const p = await ctx.newPage();
  p.setDefaultTimeout(60000);
  p.on('pageerror', (e) => errors.push(String(e.stack || e).split('\n').slice(0, 2).join(' ').slice(0, 300)));
  // (every check asked for: its page, when, the backend's answer)
  const asked = [];
  p.on('response', async (r) => {
    const req = r.request();
    if (req.method() !== 'POST' || !/\/shots(\?|$)/.test(r.url())) return;
    let body = {};
    try {
      body = JSON.parse(req.postData() || '{}');
    } catch (e) {
      body = {};
    }
    if (body.op !== 'check') return;
    asked.push({ page: body.page, t: Date.now(), answer: await r.json().catch(() => null) });
  });
  const cardShown = () => p.evaluate(() => {
    const c = document.querySelector('.rv-src-check');
    return c && !c.hidden ? c.className : '';
  });
  const open = async (page) => {
    const t = Date.now();
    await p.goto(`${base}/tools/review/index.html?page=${encodeURIComponent(page)}&mode=side#session=${encodeURIComponent(rev.token)}`);
    return t;
  };
  const waitAsked = (page, n, ms) => new Promise((done) => {
    const end = Date.now() + ms;
    const look = () => {
      const got = asked.filter((a) => a.page === page);
      if (got.length >= n || Date.now() > end) done(got[n - 1]);
      else setTimeout(look, 250);
    };
    look();
  });

  // 1. the page opens: no check at once, then one in the background, no card
  const t0 = await open(PAGE);
  await p.waitForTimeout(2500);
  check('just opened: no check yet', !asked.some((a) => a.page === PAGE), JSON.stringify(asked));
  const first = await waitAsked(PAGE, 1, 15000);
  check('after a few seconds: the check starts by itself', !!first && first.t - t0 >= 3500, JSON.stringify({ after: first && first.t - t0, answer: first?.answer }));
  check('… without a card', !(await cardShown()), await cardShown());

  // 2. a note started while it runs: the card, then its outcome
  const running = first?.answer?.check?.state === 'running' && !first.answer.again;
  if (running) {
    await p.click('[data-action="note"]');
    await p.waitForTimeout(500);
    const busy = await cardShown();
    check('a note while the check runs: the "Checking…" card', /rv-src-check-busy/.test(busy), busy);
    await p.waitForFunction(() => !document.querySelector('.rv-src-check-busy'), null, { timeout: 240000 });
    const after = await cardShown();
    check('… then its outcome (matches, a new screenshot, or not checked)', /rv-src-check-(ok|new|warn)/.test(after), after);
    await p.click('[data-action="note"]');
  } else {
    console.log('  (this page was checked in the last 10 minutes: the "while it runs" part skipped)', JSON.stringify(first?.answer?.check || first?.answer));
    // (the answer is in already: wait for the tool to take it)
    await p.waitForTimeout(1500);
  }
  const outcome = running ? null : first?.answer?.check;

  // 3. opened again within the hour: not checked again, a note shows no card
  const n = asked.filter((a) => a.page === PAGE).length;
  await open(PAGE);
  const again = await waitAsked(PAGE, n + 1, 9000);
  const known = first?.answer?.check?.state !== 'failed';
  check('opened again within the hour: no new check', !again, JSON.stringify(again?.answer));
  if (known) {
    await p.click('[data-action="note"]');
    // (watched for two seconds: a card that came and went counts too)
    const seen = await p.evaluate(() => new Promise((done) => {
      let shown = '';
      const look = () => {
        const c = document.querySelector('.rv-src-check');
        if (c && !c.hidden) shown = shown || c.className;
      };
      const timer = setInterval(look, 50);
      setTimeout(() => { clearInterval(timer); done(shown); }, 2000);
    }));
    check('… a note then: no card at all (nothing to wait for)', !seen, seen || JSON.stringify(outcome));
    await p.click('[data-action="note"]');
  }

  // 4. a page flipped past within the few seconds: not checked
  const before = asked.length;
  // (the other page is the next or the previous one in the tool's order: there and straight back)
  const shownPage = () => p.evaluate(() => new URLSearchParams(window.location.search).get('page'));
  await p.click('[data-action="next"]');
  await p.waitForTimeout(300);
  const forward = (await shownPage()) === OTHER;
  if (!forward) await p.click('[data-action="prev"]');
  await p.waitForTimeout(1500);
  const visited = await shownPage();
  await p.click(`[data-action="${forward ? 'prev' : 'next'}"]`);
  await p.waitForTimeout(300);
  check('flipped to the other page and back', visited === OTHER && (await shownPage()) === PAGE, JSON.stringify({ visited, now: await shownPage() }));
  await p.waitForTimeout(6000);
  const later = asked.slice(before);
  check('a page flipped past: not checked', !later.some((a) => a.page === OTHER), JSON.stringify(later.map((a) => a.page)));
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await browser.close();
  await admin({ op: 'purge-invite', id: rev.id, ...rev.where });
  await admin({ op: 'person-forget', email: rev.email, ...rev.where });
  const left = (await admin({ op: 'export' })).rows.filter((r) => [PAGE, OTHER].includes(r.page) && !ORG.includes(r.kind) && !r.kind.startsWith('tag-')).length;
  check('clean-up: nothing left on the test pages', left === 0, left);
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
