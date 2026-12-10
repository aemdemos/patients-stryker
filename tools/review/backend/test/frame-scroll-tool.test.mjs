#!/usr/bin/env node
/*
 * The pages stay in their panes (9 Dec 2026): a page that calls scrollIntoView on something near
 * its end (it can't scroll far enough itself) used to scroll the pane around it (overflow:
 * hidden, the page held at full size before being scaled down): the page jumped up a moment
 * after loading. The panes are overflow: clip now: nothing moves. Both sides (the migrated page,
 * the compared page), at a width that scales the page down; also with the old style, to show the
 * check catches it. A test reviewer on a published page, removed after; nothing written.
 * usage: node tools/review/backend/test/frame-scroll-tool.test.mjs <dev server, e.g. http://localhost:3220>
 */
import { createRequire } from 'module';
import { REVIEW } from '../../config.js';
import { TEST, actionUrl } from '../target.mjs';
import { testPerson } from './test-person.mjs';

const S = '/home/node/.excat-marketplaces/excat-marketplace/excat/skills/excat-content-import/scripts';
const { chromium } = createRequire(`${S}/package.json`)('playwright');
const base = process.argv[2] || 'http://localhost:3220';
const SPACE = REVIEW.space;
const admin = async (p) => (await (await fetch(actionUrl(TEST.ns), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ space: SPACE, ...p }) })).json()).body;
let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${String(detail).slice(0, 300)}`}`);
  if (!ok) failed += 1;
};

const list = await (await fetch('https://main--stryker-com--strykerenterprise.aem.live/us/en/query-index.json?limit=2000')).json();
const PAGE = list.data.map((p) => p.path).find((p) => /\/news\/20/.test(p)) || list.data[0].path;
console.log(`test page: ${PAGE}`);
const rev = await testPerson(admin, { name: 'tool test frame scroll', paths: [PAGE], days: 1 });
const browser = await chromium.launch();
try {
  // (1440 wide in a 1300 px window: two panes, each page drawn at less than half its size)
  const p = await browser.newPage({ viewport: { width: 1300, height: 900 } });
  p.setDefaultTimeout(60000);
  await p.route(/altcha|captcha/, (r) => r.abort());
  await p.goto(`${base}/tools/review/index.html?page=${encodeURIComponent(PAGE)}&mode=side&vp=1440&cmp=rep#session=${encodeURIComponent(rev.token)}`);
  await p.waitForFunction(() => document.querySelector('.rv-std iframe')?.contentDocument?.querySelector('footer > *'), null, { timeout: 90000 });
  await p.waitForTimeout(2000);
  // what a page's own script may do: bring its last element to the top of its window
  const jump = () => p.evaluate(async () => {
    const pane = document.querySelector('.rv-std');
    const frame = pane.querySelector('iframe');
    const before = frame.getBoundingClientRect().top;
    const doc = frame.contentDocument;
    // (the page's last thing in its flow: its footer's, else main's last element)
    const end = doc.querySelector('footer') || doc.querySelector('main');
    const last = [...end.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().height > 0
      && !['fixed', 'sticky'].includes(getComputedStyle(e).position)).pop() || end;
    last.scrollIntoView({ block: 'start' });
    await new Promise((ok) => { setTimeout(ok, 300); });
    const after = frame.getBoundingClientRect().top;
    const out = { scale: frame.getBoundingClientRect().height / frame.offsetHeight, moved: Math.round(before - after), paneScroll: pane.scrollTop };
    pane.scrollTop = 0;
    frame.contentWindow.scrollTo(0, 0);
    return out;
  });
  await p.addStyleTag({ content: '.rv-stage .rv-frame { overflow: hidden; }' });
  const old = await jump();
  check(`the old style (overflow: hidden): the page jumps (${old.moved} px, drawn at ${old.scale.toFixed(2)})`, old.scale < 0.6 && old.moved > 50, JSON.stringify(old));
  await p.addStyleTag({ content: '.rv-stage .rv-frame { overflow: clip; }' });
  const now = await jump();
  check(`the panes now (overflow: clip): the page stays in place (moved ${now.moved} px)`, now.moved === 0 && now.paneScroll === 0, JSON.stringify(now));
  await p.reload();
  await p.waitForFunction(() => document.querySelector('.rv-std iframe')?.contentDocument?.querySelector('footer > *'), null, { timeout: 90000 });
  await p.waitForTimeout(2000);
  const served = await p.evaluate(() => ['.rv-stage', ...document.querySelectorAll('.rv-frame')].map((e) => getComputedStyle(typeof e === 'string' ? document.querySelector(e) : e).overflow));
  check('the served styles: the stage and every pane overflow: clip', served.every((o) => o === 'clip'), served.join(', '));
  const real = await jump();
  check(`… and with them, the page stays in place (moved ${real.moved} px)`, real.moved === 0 && real.paneScroll === 0, JSON.stringify(real));
} finally {
  await browser.close();
  await admin({ op: 'person-forget', email: rev.email, ...rev.where });
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
