#!/usr/bin/env node
/*
 * The outage notice (3 Dec 2026), in a browser on the review's dev server (Stage only): a pretend
 * record of Files failing (admin outage simulate: recorded as a real one; admin outage test) shows the AOE team a card on the status page, the
 * review page and the start page ("is failing", the temporary key); reviewers get no card and no
 * record; Hide keeps it hidden after a reload; a record of an outage that is over says "was
 * failing"; once cleared, the card goes by itself with the next refresh. The record is removed
 * after. Test people (removed after).
 * usage: node tools/review/backend/test/outage-notice-tool.test.mjs <dev server, e.g. http://localhost:3223>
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
const WEB = `https://${TEST.ns}.adobeioruntime.net/api/v1/web/std-review`;
let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${String(detail).slice(0, 300)}`}`);
  if (!ok) failed += 1;
};

const before = await admin({ op: 'outage' });
if (before?.record && !before.record.test) {
  console.log('a real outage record is on Stage: not touched, test stopped', JSON.stringify(before.record));
  process.exit(1);
}
const aoe = await testPerson(admin, { name: 'tool test outage aoe', role: 'aoe', space: SPACE });
const rev = await testPerson(admin, { name: 'tool test outage reviewer', space: SPACE });
const browser = await chromium.launch();
const errors = [];
try {
  // the recording itself, as a real Files failure is recorded: a record, then the same one counted
  const one = await admin({ op: 'outage', simulate: true });
  const two = await admin({ op: 'outage', simulate: true });
  check('a Files failure: recorded', one?.record?.count === 1 && /BAD_CREDENTIALS/.test(one.record.error) && one.shown?.ongoing === true, JSON.stringify(one));
  check('… another one: the same record, counted', two?.record?.count === 2 && two.record.since === one.record.since, JSON.stringify(two));
  const set = await admin({ op: 'outage', test: { ongoing: true, temporaryKey: true } });
  check('admin: the pretend record is shown', set?.shown?.ongoing === true && !!set.shown.temporaryKey, JSON.stringify(set));
  const overview = async (token) => (await (await fetch(`${WEB}/overview`, { headers: { 'x-review-invite': token } })).json());
  const ov = await overview(aoe.token);
  check('overview: the AOE team gets the record', ov.outage?.ongoing === true, JSON.stringify(ov.outage));
  const ovr = await overview(rev.token);
  check('overview: reviewers don\'t', !('outage' in ovr), JSON.stringify(ovr.outage));

  const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 } });
  await ctx.route(/altcha|captcha/, (r) => r.abort());
  const p = await ctx.newPage();
  p.setDefaultTimeout(60000);
  p.on('pageerror', (e) => errors.push(String(e.stack || e).split('\n').slice(0, 2).join(' ').slice(0, 300)));
  const card = () => p.evaluate(() => {
    const c = document.querySelector('.ui-outage');
    return c && !c.hidden ? c.textContent : '';
  });
  const waitCard = (shown, ms = 30000) => p.waitForFunction((s) => {
    const c = document.querySelector('.ui-outage');
    return s ? !!c && !c.hidden : !c || c.hidden;
  }, shown, { timeout: ms }).then(() => true, () => false);
  const at = (path, token) => p.goto(`${base}/tools/review/${path}#session=${encodeURIComponent(token)}`);

  await at('status.html', aoe.token);
  check('status page: the card', await waitCard(true), await card());
  const text = await card();
  check('… it is failing, the temporary key, the App Builder team', /is failing/.test(text) && /temporary key/.test(text) && /App Builder team/.test(text), text);
  await at('index.html', aoe.token);
  check('review page: the card', await waitCard(true), await card());
  await at('launch.html', aoe.token);
  check('start page: the card', await waitCard(true), await card());

  await p.click('.ui-outage-hide');
  check('Hide: gone', await waitCard(false, 3000));
  await at('status.html', aoe.token);
  await p.waitForSelector('.ui-who:not([hidden])');
  await p.waitForTimeout(3000);
  check('… and still hidden after a reload', !(await card()), await card());

  await p.evaluate(() => Object.keys(window.localStorage).filter((k) => k.endsWith('outage-hidden')).forEach((k) => window.localStorage.removeItem(k)));
  await admin({ op: 'outage', test: { ongoing: false } });
  await at('status.html', aoe.token);
  check('an outage that is over: the card', await waitCard(true), await card());
  check('… says it was failing', /was failing/.test(await card()) && !/temporary key/.test(await card()), await card());

  await admin({ op: 'outage', clear: true });
  check('cleared: the card goes by itself (next refresh)', await waitCard(false, 40000), await card());

  const p2 = await ctx.newPage();
  await admin({ op: 'outage', test: { ongoing: true } });
  await p2.goto(`${base}/tools/review/status.html#session=${encodeURIComponent(rev.token)}`);
  await p2.waitForSelector('.ui-who:not([hidden])');
  await p2.waitForTimeout(3000);
  const revCard = await p2.evaluate(() => {
    const c = document.querySelector('.ui-outage');
    return c && !c.hidden ? c.textContent : '';
  });
  check('a reviewer: no card', !revCard, revCard);
  check('no page errors', errors.length === 0, errors.join(' | '));
  await ctx.close();
} finally {
  await admin({ op: 'outage', clear: true });
  await browser.close();
  await dropPerson(admin, aoe);
  await dropPerson(admin, rev);
  const left = await admin({ op: 'outage' });
  check('clean-up: no record left', !left?.record, JSON.stringify(left));
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
