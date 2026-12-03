/**
 * Builds report.html for one keyboard run from its JSON files (run.json,
 * pages/*.json, compare/*.json). The report is a single file: inline CSS, no
 * scripts, no outside requests; expandable sections use <details>.
 *
 * Layout:
 *   header        what was tested, the result in words, totals, list of pairs
 *   common issues EDS failures across pages, each once, most widespread first
 *   overview      one row per pair, one column per viewport
 *   per pair      per viewport: summary, EDS failures (grouped by cause),
 *                 differences, then one "Details" panel with everything else
 */
import fs from 'fs';
import path from 'path';
import {
  pageVerdict, pageStats, runStats, perViewport, issuesAcrossPages, plural,
} from './compare.mjs';
import { readJson } from './run-store.mjs';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));
const link = (url) => (url ? `<a href="${esc(url)}">${esc(url)}</a>` : '—');
const anchor = (s) => `pair-${String(s).replace(/[^a-z0-9-]/gi, '-')}`;
const cap = (s) => String(s).replace(/^./, (c) => c.toUpperCase());
const fmtDuration = (ms) => {
  if (ms == null) return '—';
  const min = Math.floor(ms / 60000);
  const sec = Math.round((ms % 60000) / 1000);
  return min ? `${min} min ${sec} s` : `${sec} s`;
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2026-11-23T18:33:12+00:00" → "23 Nov 2026, 18:33 (UTC)", in the time zone of the run. */
const fmtDate = (iso) => {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2})?([+-]\d{2}:\d{2}|Z)?/);
  if (!m) return iso || '—';
  const zone = !m[6] || m[6] === 'Z' || m[6] === '+00:00' ? 'UTC' : `UTC${m[6]}`;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}, ${m[4]}:${m[5]} (${zone})`;
};

const CSS = `
:root { color-scheme: light; --ok: #0a6b2d; --bad: #b00020; --warn: #8a5a00; --muted: #555; --line: #d0d0d0; }
* { box-sizing: border-box; }
body { margin: 0; font: 16px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #1a1a1a; background: #fff; }
main { max-width: 1200px; margin: 0 auto; padding: 24px; }
h1 { font-size: 1.6rem; margin: 0 0 4px; }
h2 { font-size: 1.3rem; margin: 40px 0 8px; border-bottom: 2px solid #1a1a1a; padding-bottom: 4px; }
h3 { font-size: 1.05rem; margin: 20px 0 6px; }
h4 { font-size: 1rem; margin: 18px 0 6px; }
a { color: #0047b3; overflow-wrap: anywhere; }
a:focus-visible, summary:focus-visible { outline: 3px solid #0047b3; outline-offset: 2px; }
.muted { color: var(--muted); }
.result { font-size: 1.15rem; font-weight: 600; margin: 16px 0 4px; }
.meta { display: grid; grid-template-columns: max-content 1fr; gap: 2px 16px; margin: 12px 0 0; }
.meta dt { font-weight: 600; }
.meta dd { margin: 0; overflow-wrap: anywhere; }
.totals { display: flex; flex-wrap: wrap; gap: 12px; margin: 20px 0 8px; padding: 0; list-style: none; }
.totals li { border: 1px solid var(--line); border-radius: 6px; padding: 10px 14px; min-width: 130px; }
.totals strong { display: block; font-size: 1.5rem; }
.totals .note { display: block; font-size: 0.85rem; color: var(--muted); margin-top: 2px; }
nav.jump { margin: 16px 0 0; }
nav.jump ul { display: inline; margin: 0; padding: 0; list-style: none; }
nav.jump li { display: inline; }
nav.jump li + li::before { content: " · "; color: var(--muted); }
table { border-collapse: collapse; width: 100%; margin: 8px 0 16px; font-size: 0.95rem; }
caption { text-align: left; color: var(--muted); padding-bottom: 4px; }
th, td { border: 1px solid var(--line); padding: 6px 8px; text-align: left; vertical-align: top; }
th { background: #f2f2f2; }
td.num { text-align: right; white-space: nowrap; }
.small { display: block; font-size: 0.85rem; color: var(--muted); }
.badge { display: inline-block; padding: 1px 8px; border-radius: 10px; font-weight: 600; font-size: 0.85rem; border: 1px solid currentcolor; white-space: nowrap; }
.pass { color: var(--ok); }
.fail { color: var(--bad); }
.warn { color: var(--warn); }
.na { color: var(--muted); }
details { border: 1px solid var(--line); border-radius: 6px; margin: 10px 0; padding: 0 12px; }
details[open] { padding-bottom: 12px; }
summary { cursor: pointer; padding: 10px 0; font-weight: 600; }
ul.findings { margin: 4px 0 12px; padding-left: 20px; }
ul.findings ul { margin: 2px 0 4px; padding-left: 20px; color: #1a1a1a; }
.urls { margin: 4px 0 12px; }
.back { margin: 12px 0 0; font-size: 0.95rem; }
footer { margin-top: 48px; font-size: 0.9rem; }
@media print {
  body { font-size: 11pt; }
  main { max-width: none; padding: 0; }
  a { color: inherit; }
  details { border: 0; padding: 0; margin: 6px 0; }
  details::details-content { content-visibility: visible; display: block; }
  summary { list-style: none; cursor: auto; padding: 4px 0; }
  summary::-webkit-details-marker { display: none; }
  section.pair { break-before: page; }
  tr, li { break-inside: avoid; }
  .no-print { display: none; }
}
`;

function badge(state) {
  const map = {
    pass: ['pass', 'Pass'],
    fail: ['fail', 'Fail'],
    error: ['fail', 'Error'],
    'no stops': ['warn', 'No tab stops'],
    tested: ['na', 'Tested'],
    'not tested': ['na', 'Not tested'],
    interrupted: ['warn', 'Interrupted'],
    running: ['na', 'Running'],
  };
  const [cls, text] = map[state] || ['na', state];
  return `<span class="badge ${cls}">${esc(text)}</span>`;
}

/** pass / fail / error / no stops / not tested for one EDS page test. */
function edsState(eds, compare) {
  if (!eds) return 'not tested';
  const s = pageStats(eds);
  if (s.error) return 'error';
  if (s.stops === 0) return 'no stops';
  return s.failures || (compare && compare.escalations.length) ? 'fail' : 'pass';
}

function siteRow(label, page) {
  if (!page) return `<tr><th scope="row">${esc(label)}</th><td colspan="8" class="na">Not tested</td></tr>`;
  const s = pageStats(page);
  if (s.error) return `<tr><th scope="row">${esc(label)}</th><td colspan="8" class="fail">Could not be tested: ${esc(s.error)}</td></tr>`;
  if (s.stops === 0) return `<tr><th scope="row">${esc(label)}</th><td colspan="8" class="warn">No tab stops found (page not loaded, login needed, or nothing focusable)</td></tr>`;
  return `<tr><th scope="row">${esc(label)}</th>
    <td class="num">${s.stops}${s.complete ? '' : ' (incomplete)'}</td>
    <td class="num">${s.traps}</td>
    <td class="num">${s.noVisibleFocus} of ${s.focusChecked}</td>
    <td>${esc(s.skipLink || '—')}</td>
    <td class="num">${s.components}</td>
    <td class="num">${s.keyChecksPassed} pass / ${s.keyChecksFailed} fail</td>
    <td class="num">${s.failures}</td>
    <td class="num">${s.warnings}</td></tr>`;
}

const nameList = (list, max = 8) => esc(list.slice(0, max).join(' · ')) + (list.length > max ? ` … +${list.length - max} more` : '');

/** Findings; visible-focus failures list their cause groups underneath. */
function findingsList(items, cls) {
  if (!items.length) return '<p class="muted">None.</p>';
  return `<ul class="findings">${items.map((f) => {
    if (f.groups) {
      const total = f.items ? f.items.length : f.groups.reduce((n, g) => n + g.count, 0);
      const checked = (f.message.match(/ of (\d+) stops?/) || [])[1];
      return `<li class="${cls}"><strong>${esc(f.check)}:</strong> no visible focus on ${total}${checked ? ` of ${checked}` : ''} stops<ul>${
        f.groups.map((g) => `<li><strong>${esc(g.label)}</strong> — ${esc(g.reason)}<span class="small">${nameList(g.names)}</span></li>`).join('')
      }</ul></li>`;
    }
    return `<li class="${cls}"><strong>${esc(f.check)}:</strong> ${esc(f.message)}</li>`;
  }).join('')}</ul>`;
}

const statusCell = (x) => `<span class="${x.status === 'pass' ? 'pass' : 'fail'}">${esc(x.status)}</span>${x.detail ? ` <span class="muted">— ${esc(x.detail)}</span>` : ''}`;

const KIND = {
  menu: 'Menu',
  disclosure: 'Disclosure',
  accordion: 'Accordion',
  'hidden-submenu': 'Submenu',
  tabs: 'Tabs',
  carousel: 'Carousel',
  modal: 'Modal',
  'open-dialog': 'Dialog',
  field: 'Form field',
};

/** Every tab stop in order, with hidden/focus notes. */
function tabOrderTable(label, p) {
  const t = p.tabOrder;
  const noFocus = new Map(((p.focusVisible && p.focusVisible.missing) || []).map((m) => [m.i, m.reason]));
  const notChecked = new Map(((p.focusVisible && p.focusVisible.notChecked) || []).map((m) => [m.i, m.reason]));
  const rows = t.stops.map((s) => {
    const notes = [];
    if (noFocus.has(s.i)) notes.push(`<span class="fail">No visible focus: ${esc(noFocus.get(s.i))}</span>`);
    else if (notChecked.has(s.i)) notes.push(`<span class="muted">Focus not checked: ${esc(notChecked.get(s.i))}</span>`);
    if (s.hidden && s.hidden.length && !noFocus.has(s.i)) notes.push(`<span class="warn">Hidden: ${esc(s.hidden.join(', '))}</span>`);
    return `<tr><td class="num">${s.i + 1}</td><td>${esc(s.role)}</td><td>${esc(s.name || '(no name)')}</td><td>${esc(s.container)}</td><td>${notes.join('<br>')}</td></tr>`;
  }).join('');
  return `<h4>Tab order — ${esc(label)} <span class="muted">(${plural(t.count, 'stop')}${noFocus.size ? `, ${noFocus.size} without visible focus` : ''})</span></h4>
    <table><thead><tr><th scope="col">#</th><th scope="col">Role</th><th scope="col">Name</th><th scope="col">Where</th><th scope="col">Notes</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="5" class="muted">No tab stops.</td></tr>'}</tbody></table>`;
}

/** Every component found and the result of each key or check. */
function componentsTable(label, p) {
  const comps = Object.values(p.components || {}).flat();
  const rows = comps.flatMap((c) => Object.entries(c.keys).map(([key, k], n) => `<tr>${
    n === 0 ? `<td rowspan="${Object.keys(c.keys).length}">${esc(KIND[c.kind] || c.kind)}</td><td rowspan="${Object.keys(c.keys).length}">${esc(c.name || '(no name)')}<br><span class="muted">${esc(c.where)}</span></td>` : ''
  }<td>${esc(key)}</td><td><span class="${{ pass: 'pass', fail: k.severity === 'failure' ? 'fail' : 'warn' }[k.result] || 'na'}">${esc(k.result)}</span>${k.result === 'fail' && k.severity === 'warning' ? ' <span class="muted">(warning)</span>' : ''}</td><td>${esc(k.note || '')}</td></tr>`)).join('');
  return `<h4>Components and keys — ${esc(label)} <span class="muted">(${plural(comps.length, 'component')})</span></h4>
    ${comps.length ? `<table><thead><tr><th scope="col">Type</th><th scope="col">Component</th><th scope="col">Key or check</th><th scope="col">Result</th><th scope="col">Note</th></tr></thead><tbody>${rows}</tbody></table>` : '<p class="muted">No menus, tabs, carousels, modals or form fields found.</p>'}`;
}

function viewportSection(viewport, source, eds, compare) {
  const state = edsState(eds, compare);
  const edsStats = eds ? pageStats(eds) : null;
  const count = (label) => (compare ? compare.differences.filter((d) => d.label === label).length : null);
  const summaryText = [
    cap(viewport),
    `EDS ${badgeText(state)}`,
    edsStats && !edsStats.error ? plural(edsStats.failures + (compare ? compare.escalations.length : 0), 'failure') : null,
    compare ? `${plural(count('Regression'), 'regression')}, ${plural(count('Improvement'), 'improvement')}, ${count('Both fail')} both fail` : null,
  ].filter(Boolean).join(' · ');

  const edsVerdict = eds ? pageVerdict(eds) : { failures: [], warnings: [] };
  const sourceVerdict = source ? pageVerdict(source) : { failures: [], warnings: [] };
  const parts = [];
  // pages without any tab stop first: their other results are not meaningful
  const noStops = [['Source', source], ['EDS', eds]]
    .filter(([, p]) => p && !p.error && p.tabOrder && p.tabOrder.count === 0)
    .map(([label]) => ({ check: `${label}: no tab stops`, message: 'nothing on the page could be reached with Tab. The page may not have loaded, may need a login, or has nothing focusable. Its other results and the comparison are not meaningful.' }));
  if (noStops.length) parts.push(`<h3>Warning</h3>${findingsList(noStops, 'warn')}`);
  parts.push(`<table><caption>Summary per site</caption><thead><tr>
    <th scope="col">Site</th><th scope="col">Tab stops</th><th scope="col">Traps</th><th scope="col">No visible focus</th>
    <th scope="col">Skip link</th><th scope="col">Components</th><th scope="col">Key checks</th>
    <th scope="col">Failures</th><th scope="col">Warnings</th></tr></thead>
    <tbody>${siteRow('Source', source)}${siteRow('EDS', eds)}</tbody></table>`);
  parts.push(`<h3>EDS failures</h3>${findingsList([...edsVerdict.failures, ...(compare ? compare.escalations : [])], 'fail')}`);
  if (compare) {
    parts.push('<h3>Differences between source and EDS</h3>');
    parts.push(compare.differences.length
      ? `<table><thead><tr><th scope="col">Label</th><th scope="col">Check</th><th scope="col">Source</th><th scope="col">EDS</th></tr></thead><tbody>${
        compare.differences.map((d) => `<tr><td class="${d.label === 'Improvement' ? 'pass' : 'fail'}">${esc(d.label)}</td><td>${esc(d.check)}</td><td>${statusCell(d.source)}</td><td>${statusCell(d.eds)}</td></tr>`).join('')
      }</tbody></table>`
      : '<p class="muted">No differences in the checks found on both sites.</p>');
  }

  // everything else, in one panel
  const details = [];
  details.push(`<h4>EDS warnings <span class="muted">(${edsVerdict.warnings.length})</span></h4>${findingsList(edsVerdict.warnings, 'warn')}`);
  if (source) {
    details.push(`<h4>Source issues, for information <span class="muted">(${plural(sourceVerdict.failures.length, 'failure')}, ${plural(sourceVerdict.warnings.length, 'warning')})</span></h4>
      ${sourceVerdict.failures.length || sourceVerdict.warnings.length ? findingsList(sourceVerdict.failures, 'fail') + findingsList(sourceVerdict.warnings, 'warn') : '<p class="muted">None.</p>'}`);
  }
  if (compare) {
    const oneSite = (list) => (list.length
      ? `<ul class="findings">${list.map((x) => `<li>${esc(x.check)}: <span class="${x.status === 'pass' ? 'pass' : 'fail'}">${esc(x.status)}</span>${x.detail ? ` <span class="muted">— ${esc(x.detail)}</span>` : ''}</li>`).join('')}</ul>`
      : '<p class="muted">None.</p>');
    const stops = (list) => (list.length ? `<ul class="findings">${list.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : '<p class="muted">None.</p>');
    details.push(`<h4>Checks found on one site only <span class="muted">(source ${compare.onlySource.length}, EDS ${compare.onlyEds.length})</span></h4>
      <p><strong>Only on source</strong></p>${oneSite(compare.onlySource)}<p><strong>Only on EDS</strong></p>${oneSite(compare.onlyEds)}`);
    details.push(`<h4>Tab stops found on one site only <span class="muted">(source ${compare.tabStops.onlySource.length}, EDS ${compare.tabStops.onlyEds.length})</span></h4>
      <p><strong>Only on source</strong></p>${stops(compare.tabStops.onlySource)}<p><strong>Only on EDS</strong></p>${stops(compare.tabStops.onlyEds)}`);
  }
  [['EDS', eds], ['Source', source]].forEach(([label, p]) => {
    if (p && !p.error) details.push(tabOrderTable(label, p), componentsTable(label, p));
  });
  parts.push(`<details><summary>Details: warnings, source issues, one-site-only checks, tab order, components</summary>${details.join('\n')}</details>`);

  return `<details${state === 'fail' || state === 'error' || state === 'no stops' ? ' open' : ''}><summary>${esc(summaryText)}</summary>${parts.join('\n')}</details>`;
}

const badgeText = (state) => ({
  pass: 'pass', fail: 'fail', error: 'error', 'no stops': 'no tab stops', 'not tested': 'not tested',
}[state] || state);

/** Writes <runDir>/report.html and returns its path. */
export default function buildReport(runDir) {
  const run = readJson(path.join(runDir, 'run.json'));
  if (!run) throw new Error(`run.json not found in ${runDir}`);
  const pagesDir = path.join(runDir, 'pages');
  const pages = fs.existsSync(pagesDir)
    ? fs.readdirSync(pagesDir).filter((f) => f.endsWith('.json')).map((f) => readJson(path.join(pagesDir, f))).filter(Boolean)
    : [];
  const page = (pair, viewport, site) => pages.find((p) => p.pair === pair && p.viewport === viewport && p.site === site) || null;
  const compareOf = (pair, viewport) => readJson(path.join(runDir, 'compare', `${pair}__${viewport}.json`));
  const viewports = run.options.viewports;
  // statistics come from the result files, so rebuilding an older run's report works too
  const comparisons = run.pairs.flatMap((p) => viewports.map((vp) => compareOf(p.name, vp))).filter(Boolean);
  const s = runStats(run, pages, comparisons);
  const pv = (key) => perViewport(s, key);

  // ---- result in words ----
  let resultLine;
  if (run.status === 'interrupted') resultLine = `${badge('interrupted')} The run was stopped before the end: results may be incomplete.`;
  else if (run.status === 'running') resultLine = `${badge('running')} The run had not finished when this report was built.`;
  else if (s.edsPagesFailing) resultLine = `${badge('fail')} ${esc(s.edsPagesFailing)} of ${esc(plural(s.edsPagesTested, 'EDS page'))} failing`;
  else resultLine = `${badge('pass')} ${s.edsPagesTested === 1 ? 'The EDS page passes' : `All ${esc(s.edsPagesTested)} EDS pages pass`}`;
  if (s.notTestable.total) resultLine += ` · <span class="fail">${esc(plural(s.notTestable.total, 'page'))} could not be tested</span>`;

  // ---- totals ----
  const card = (value, label, note, cls = '') => `<li><strong class="${cls}">${esc(value)}</strong>${esc(label)}${note ? `<span class="note">${esc(note)}</span>` : ''}</li>`;
  const failingWhere = viewports.filter((vp) => s.byViewport[vp].edsFailing);
  const totalsCards = [
    card(s.pairs, s.pairs === 1 ? 'pair' : 'pairs', 'source page + EDS page'),
    card(s.pages.total, s.pages.total === 1 ? 'page' : 'pages', `${s.pages.source} source · ${s.pages.eds} EDS`),
    card(viewports.length, viewports.length === 1 ? 'viewport' : 'viewports', viewports.join(', ')),
    card(`${s.edsPagesFailing} of ${s.edsPagesTested}`, 'EDS pages failing',
      s.edsPagesFailing ? (s.pairs === 1 ? `fails at ${failingWhere.join(' and ')}` : pv('edsFailing')) : 'none failing',
      s.edsPagesFailing ? 'fail' : 'pass'),
    card(s.regressions, s.regressions === 1 ? 'regression' : 'regressions', pv('regressions'), s.regressions ? 'fail' : ''),
    card(s.improvements, s.improvements === 1 ? 'improvement' : 'improvements', pv('improvements'), s.improvements ? 'pass' : ''),
    card(s.bothFail, 'both fail', pv('bothFail')),
    card(s.notTestable.total, `${s.notTestable.total === 1 ? 'page' : 'pages'} could not be tested`,
      s.notTestable.total ? `${s.notTestable.source} source · ${s.notTestable.eds} EDS` : '', s.notTestable.total ? 'fail' : ''),
  ];
  if (s.noTabStops) {
    totalsCards.push(card(s.noTabStops, s.noTabStops === 1 ? 'page test without tab stops' : 'page tests without tab stops', 'results not meaningful, see warnings', 'warn'));
  }

  // ---- common issues (EDS failures across pages) ----
  const issues = issuesAcrossPages(pages, comparisons);
  const showCommon = s.edsPagesTested > 1;
  const pairLink = (name) => `<a href="#${anchor(name)}">${esc(name)}</a>`;
  const commonSection = !showCommon ? '' : `<h2 id="common-issues">Common issues on EDS pages</h2>
<p class="muted">Each EDS failure once, with the pages it was found on, most widespread first. Fixing one of these usually fixes it on every page listed.</p>
${issues.length ? `<table><thead><tr><th scope="col">Issue</th><th scope="col">EDS pages</th><th scope="col">Found on</th><th scope="col">Elements</th></tr></thead><tbody>${
    issues.map((i) => `<tr><td>${esc(i.title)}</td><td class="num">${esc(i.pageCount)} of ${esc(s.edsPagesTested)}</td><td>${
      i.pages.map((p) => `${pairLink(p.pair)} <span class="muted">(${esc(p.viewports.join(', '))})</span>`).join('<br>')
    }</td><td>${i.elements.length ? nameList(i.elements, 6) : '<span class="muted">—</span>'}</td></tr>`).join('')
  }</tbody></table>` : '<p class="pass">No EDS failures.</p>'}`;

  // ---- overview: one row per pair ----
  const rows = run.pairs.map((pair) => {
    const cells = viewports.map((vp) => {
      const eds = page(pair.name, vp, 'eds');
      const c = compareOf(pair.name, vp);
      const state = edsState(eds, c);
      const st = eds && !eds.error ? pageStats(eds) : null;
      const n = st ? st.failures + (c ? c.escalations.length : 0) : null;
      return `<td>${badge(state)}${n ? `<span class="small">${esc(plural(n, 'failure'))}</span>` : ''}</td>`;
    }).join('');
    const sum = (label) => {
      const perVp = viewports.map((vp) => {
        const c = compareOf(pair.name, vp);
        return c ? c.differences.filter((d) => d.label === label).length : null;
      });
      if (perVp.every((x) => x === null)) return '<td class="num">—</td>';
      const total = perVp.reduce((a, b) => a + (b || 0), 0);
      const split = viewports.length > 1 && total ? `<span class="small">${esc(viewports.map((vp, i) => `${vp} ${perVp[i] ?? '—'}`).join(' · '))}</span>` : '';
      return `<td class="num">${total}${split}</td>`;
    };
    const sourceStates = viewports.map((vp) => page(pair.name, vp, 'source')).filter(Boolean);
    let sourceCell = badge('not tested');
    if (sourceStates.some((p) => p.error)) sourceCell = badge('error');
    else if (sourceStates.some((p) => p.tabOrder && p.tabOrder.count === 0)) sourceCell = badge('no stops');
    else if (sourceStates.length) sourceCell = badge('tested');
    return `<tr><th scope="row">${pairLink(pair.name)}</th>${cells}${sum('Regression')}${sum('Improvement')}${sum('Both fail')}<td>${sourceCell}</td></tr>`;
  });

  // ---- per pair ----
  const sections = run.pairs.map((pair) => `<section class="pair" aria-labelledby="${anchor(pair.name)}">
      <h2 id="${anchor(pair.name)}">${esc(pair.name)}</h2>
      <dl class="meta urls"><dt>Source</dt><dd>${link(pair.source)}</dd><dt>EDS</dt><dd>${link(pair.eds)}</dd></dl>
      ${viewports.map((vp) => viewportSection(vp, page(pair.name, vp, 'source'), page(pair.name, vp, 'eds'), compareOf(pair.name, vp))).join('\n')}
      <p class="back no-print"><a href="#overview">Back to overview</a></p></section>`);

  const jump = [
    showCommon ? '<li><a href="#common-issues">Common issues</a></li>' : '',
    '<li><a href="#overview">Overview</a></li>',
    ...run.pairs.map((p) => `<li>${pairLink(p.name)}</li>`),
  ].filter(Boolean).join('');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Keyboard accessibility report — ${esc(run.label)} — ${esc(fmtDate(run.startedAt))}</title>
<style>${CSS}</style>
</head>
<body>
<main>
<h1>Keyboard accessibility report</h1>
<p class="muted">Source pages compared with their EDS pages, tested with the keyboard.</p>
<p class="result">${resultLine}</p>
<dl class="meta">
  <dt>Run</dt><dd>${esc(run.runId)}</dd>
  <dt>Started</dt><dd>${esc(fmtDate(run.startedAt))}</dd>
  <dt>Duration</dt><dd>${esc(fmtDuration(run.durationMs))}</dd>
  <dt>Page tests</dt><dd>${esc(s.pageTests)} (${esc(plural(s.pages.total, 'page'))} × ${esc(plural(viewports.length, 'viewport'))}: ${esc(viewports.join(', '))})</dd>
  <dt>Git</dt><dd>${esc(run.git.branch || '—')} @ ${esc(run.git.commit || '—')}</dd>
  <dt>Workers</dt><dd>${esc(run.options.workers)}</dd>
  ${run.options.csv ? `<dt>CSV</dt><dd>${esc(run.options.csv)}</dd>` : ''}
  <dt>Command</dt><dd><code>${esc(run.command)}</code></dd>
</dl>
<ul class="totals" aria-label="Totals">
  ${totalsCards.join('\n  ')}
</ul>
<p class="muted">Regressions, improvements and both fail are counted per check and viewport.</p>
<nav class="jump no-print" aria-label="Sections"><strong>Go to:</strong> <ul>${jump}</ul></nav>
${commonSection}
<h2 id="overview">Overview</h2>
<table>
<caption>One row per pair. EDS result per viewport; regressions, improvements and both fail summed over the viewports.</caption>
<thead><tr><th scope="col">Pair</th>${viewports.map((vp) => `<th scope="col">EDS · ${esc(vp)}</th>`).join('')}
<th scope="col">Regressions</th><th scope="col">Improvements</th><th scope="col">Both fail</th><th scope="col">Source</th></tr></thead>
<tbody>${rows.join('\n')}</tbody>
</table>
<p class="muted"><strong>Regression</strong>: passes on source, fails on EDS. <strong>Improvement</strong>: fails on source, passes on EDS.
<strong>Both fail</strong>: fails on both. Source results are for information only; an EDS page fails on a keyboard trap,
no visible focus, a component that does not respond to its keys, or a missing skip link when the source has one.</p>
${sections.join('\n')}
<footer class="muted">
<p>This report is a single file: everything above is included, so it can be shared on its own.
The same results as JSON (for tools) are in the run folder <code>${esc(run.runId)}</code>: run.json, pages/, compare/.
Printing it shows every section, opened.</p>
<p>Result format version ${esc(run.schemaVersion)} (tests/a11y/RESULTS.md). Checks, pass/fail rules and limits:
README.md, section "Keyboard tests (source page vs EDS page)". Automated checks do not replace a manual review
of focus contrast, tab order logic and screen reader output.</p>
</footer>
</main>
</body>
</html>
`;
  const file = path.join(runDir, 'report.html');
  fs.writeFileSync(file, html);
  return file;
}
