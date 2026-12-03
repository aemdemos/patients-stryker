import fs from 'fs';
import path from 'path';
import {
  compareResults, pageVerdict, pageStats, runStats, perViewport, issuesAcrossPages, plural,
} from './lib/compare.mjs';
import {
  readJson, writeJson, updateIndex, isoLocal,
} from './lib/run-store.mjs';
import buildReport from './lib/report.mjs';

/**
 * Keyboard test reporter. The terminal output is a short summary, written like
 * report.html; the full detail is in the report and the JSON files.
 *
 *   Keyboard tests   what is tested (pairs, pages × viewports) and where results go
 *   Testing          one line per page test as it finishes
 *   Results          per pair and viewport: EDS result, failures, regressions
 *   Common issues    EDS failures across pages (when more than one EDS page)
 *   Summary          the same totals as the report
 *   Report / Results file paths (report.html, run.json)
 *
 * --details (A11Y_KBD_DETAILS=1) also prints the per-site lines and every difference.
 *
 * With a run folder (A11Y_KBD_RUN_DIR, set by run-keyboard.js) it also writes the
 * comparison files, the totals and status in run.json, index.json / latest.json
 * and report.html. Fails the run when the comparison finds a failure that a single
 * page cannot know about (e.g. a skip link on the source page but not on EDS).
 */
const rel = (p) => path.relative(process.cwd(), p) || p;
const secs = (ms) => `${(ms / 1000).toFixed(1)}s`;
const duration = (ms) => {
  const min = Math.floor(ms / 60000);
  const sec = Math.round((ms % 60000) / 1000);
  return min ? `${min} min ${sec} s` : `${sec} s`;
};
const siteLabel = (site) => (site === 'eds' ? 'EDS' : site);
const DETAILS = process.env.A11Y_KBD_DETAILS === '1';

/** test title "keyboard: <pair> › <site> › <viewport>" → parts */
function parseTitle(title) {
  const m = title.match(/^keyboard: (.+) › (source|eds) › (.+)$/);
  return m ? { pair: m[1], site: m[2], viewport: m[3] } : null;
}

/** Full per-site line (--details). */
function pageLine(p) {
  const s = pageStats(p);
  if (s.error) return `could not be tested: ${s.error}`;
  if (s.stops === 0) return 'no tab stops found: the page may not have loaded, may need a login, or has nothing focusable';
  return [
    `${s.stops} stops${s.complete ? '' : ' (incomplete)'}`,
    `traps ${s.traps}`,
    `no visible focus ${s.noVisibleFocus}/${s.focusChecked}`,
    `skip link ${s.skipLink || '-'}`,
    `components ${s.components} (${s.keyChecksPassed} key checks pass, ${s.keyChecksFailed} fail)`,
    `${plural(s.failures, 'failure')}, ${plural(s.warnings, 'warning')}`,
  ].join(' · ');
}

/** One EDS failure line; visible focus lists its cause groups. */
function failureLine(f) {
  if (f.groups) {
    const checked = (f.message.match(/ of (\d+) stops?/) || [])[1];
    const total = f.groups.reduce((n, g) => n + g.count, 0);
    return `No visible focus on ${total}${checked ? ` of ${checked}` : ''} stops: ${f.groups.map((g) => `${g.label} — ${g.reason}`).join('; ')}`;
  }
  return `${f.check}: ${f.message}`;
}

/** Totals and one result row per pair and viewport, stored in run.json. */
function summarise(run, pages, comparisons) {
  const results = [];
  run.pairs.forEach((pair) => run.options.viewports.forEach((viewport) => {
    const find = (site) => pages.find((p) => p.pair === pair.name && p.viewport === viewport && p.site === site);
    const source = find('source');
    const eds = find('eds');
    const c = comparisons.find((x) => x.pair === pair.name && x.viewport === viewport);
    const count = (label) => (c ? c.differences.filter((d) => d.label === label).length : null);
    let edsResult = 'not tested';
    if (eds) edsResult = eds.error ? 'error' : (pageVerdict(eds).failures.length || (c && c.escalations.length) ? 'fail' : 'pass');
    let sourceResult = 'not tested';
    if (source) sourceResult = source.error ? 'error' : 'tested';
    results.push({
      pair: pair.name,
      viewport,
      eds: edsResult,
      source: sourceResult,
      edsFailures: eds && !eds.error ? pageVerdict(eds).failures.length + (c ? c.escalations.length : 0) : null,
      regressions: count('Regression'),
      improvements: count('Improvement'),
      bothFail: count('Both fail'),
      files: {
        source: source ? `pages/${pair.name}__${viewport}__source.json` : null,
        eds: eds ? `pages/${pair.name}__${viewport}__eds.json` : null,
        compare: c ? `compare/${pair.name}__${viewport}.json` : null,
      },
    });
  }));
  return { results, totals: runStats(run, pages, comparisons) };
}

class KeyboardReporter {
  constructor() {
    this.passed = 0;
    this.failed = 0;
    this.runDir = process.env.A11Y_KBD_RUN_DIR || null;
    this.dir = this.runDir || path.resolve('test-results/keyboard');
    this.width = 30;
  }

  printsToStdio() {
    return true;
  }

  onBegin(config, suite) {
    this.started = Date.now();
    if (!this.runDir) {
      const project = config.projects.find((p) => p.name === 'keyboard');
      if (project) this.dir = project.outputDir;
    }
    const tests = suite.allTests();
    const parts = tests.map((t) => parseTitle(t.title)).filter(Boolean);
    this.width = Math.max(20, ...parts.map((p) => `${p.pair} · ${siteLabel(p.site)} · ${p.viewport}`.length)) + 2;
    const pairs = [...new Set(parts.map((p) => p.pair))];
    const pageKeys = [...new Set(parts.map((p) => `${p.pair}|${p.site}`))];
    const sources = pageKeys.filter((k) => k.endsWith('|source')).length;
    const viewports = [...new Set(parts.map((p) => p.viewport))];
    console.log('\nKeyboard tests');
    console.log(`  ${plural(pairs.length, 'pair')} · ${plural(pageKeys.length, 'page')} (${sources} source, ${pageKeys.length - sources} EDS)`
      + ` × ${plural(viewports.length, 'viewport')} (${viewports.join(', ')}) = ${plural(tests.length, 'page test')}`
      + ` · ${plural(config.workers, 'worker')}`);
    console.log(`  Run folder: ${rel(this.dir)}`);
    console.log('  Options and docs: npm run test:a11y:keyboard -- --help');
    console.log('\nTesting');
  }

  onTestEnd(test, result) {
    if (result.status === 'passed') this.passed += 1;
    else this.failed += 1;
    const t = parseTitle(test.title);
    const label = t ? `${t.pair} · ${siteLabel(t.site)} · ${t.viewport}` : test.title;
    const page = t ? readJson(path.join(this.dir, 'pages', `${t.pair}__${t.viewport}__${t.site}.json`)) : null;
    let mark = result.status === 'passed' ? '✓' : '✘';
    let outcome;
    if (page && page.error) {
      mark = '✘';
      outcome = `could not be tested: ${page.error}`;
    } else if (page && page.tabOrder && page.tabOrder.count === 0) {
      mark = '⚠';
      outcome = 'no tab stops found';
    } else if (page && t.site === 'source') {
      outcome = 'tested';
    } else if (page) {
      const n = pageVerdict(page).failures.length;
      outcome = n ? plural(n, 'failure') : 'pass';
    } else {
      // no result file: the test itself failed (e.g. the browser did not start)
      outcome = (result.errors[0] && (result.errors[0].message || '').split('\n')[0].trim()) || result.status;
    }
    console.log(`  ${mark} ${label.padEnd(this.width)}${outcome.padEnd(22)} ${secs(result.duration)}`);
  }

  onEnd(fullResult) {
    const { pages, comparisons } = compareResults(this.dir);
    const runFile = this.runDir ? path.join(this.runDir, 'run.json') : null;
    const run = runFile ? readJson(runFile) : null;
    // without a run folder, work out pairs and viewports from the page results
    const statsRun = run || {
      pairs: [...new Set(pages.map((p) => p.pair))].map((name) => ({
        name,
        source: (pages.find((p) => p.pair === name && p.site === 'source') || {}).url || null,
        eds: (pages.find((p) => p.pair === name && p.site === 'eds') || {}).url || null,
      })),
      options: { viewports: [...new Set(pages.map((p) => p.viewport))] },
    };
    const viewports = statsRun.options.viewports;
    const find = (pair, vp, site) => pages.find((p) => p.pair === pair && p.viewport === vp && p.site === site);
    let escalated = 0;

    // ---- Results ----
    console.log('\nResults');
    statsRun.pairs.forEach((pair) => {
      console.log(`  ${pair.name}`);
      if (pair.source) console.log(`    source  ${pair.source}`);
      if (pair.eds) console.log(`    EDS     ${pair.eds}`);
      console.log('');
      viewports.forEach((vp) => {
        const source = find(pair.name, vp, 'source');
        const eds = find(pair.name, vp, 'eds');
        const c = comparisons.find((x) => x.pair === pair.name && x.viewport === vp);
        if (!eds && !source) return;
        const head = `    ${vp.padEnd(8)} `;
        if (!eds) {
          console.log(`${head}EDS not tested`);
        } else if (eds.error) {
          console.log(`${head}EDS could not be tested: ${eds.error}`);
        } else if (eds.tabOrder && eds.tabOrder.count === 0) {
          console.log(`${head}EDS: no tab stops found (not loaded, login needed, or nothing focusable)`);
        } else {
          const failures = pageVerdict(eds).failures;
          const n = failures.length + (c ? c.escalations.length : 0);
          const diff = (label) => (c ? c.differences.filter((d) => d.label === label).length : 0);
          const parts = [`EDS ${n ? 'fail' : 'pass'}`, plural(n, 'failure')];
          if (c) parts.push(plural(diff('Regression'), 'regression'), plural(diff('Improvement'), 'improvement'), `${diff('Both fail')} both fail`);
          console.log(`${head}${parts.join(' · ')}`);
          failures.forEach((f) => console.log(`      ✘ ${failureLine(f)}`));
          if (c) {
            c.escalations.forEach((e) => {
              escalated += 1;
              console.log(`      ✘ ${e.check}: ${e.message}`);
            });
            c.differences.filter((d) => d.label === 'Regression').forEach((d) => {
              const detail = d.eds.detail || d.source.detail;
              console.log(`      Regression: ${d.check}${detail ? ` — ${detail}` : ''}`);
            });
          }
        }
        if (source && source.error) console.log(`      ⚠ source could not be tested: ${source.error}`);
        else if (source && source.tabOrder && source.tabOrder.count === 0) console.log('      ⚠ source: no tab stops found (not loaded, login needed, or nothing focusable)');
        if (c) (c.warnings || []).forEach((w) => console.log(`      ⚠ ${w.check}: ${w.message}`));

        if (DETAILS) {
          console.log('      — details —');
          [source, eds].filter(Boolean).forEach((p) => console.log(`      ${siteLabel(p.site).padEnd(6)} ${pageLine(p)}`));
          if (c) {
            console.log(`      tab stops: source ${c.tabStops.source}, EDS ${c.tabStops.eds}`
              + ` (only on source: ${c.tabStops.onlySource.length}, only on EDS: ${c.tabStops.onlyEds.length})`);
            if (!c.differences.length) console.log('      no differences in shared checks');
            c.differences.forEach((d) => {
              const detail = d.eds.detail || d.source.detail;
              console.log(`      ${d.label.padEnd(11)} ${d.check}${detail ? ` — ${detail}` : ''}`);
            });
            const failingOnly = (list) => list.filter((x) => x.status === 'fail').length;
            if (c.onlySource.length || c.onlyEds.length) {
              console.log(`      only on source: ${plural(c.onlySource.length, 'check')}, ${failingOnly(c.onlySource)} failing;`
                + ` only on EDS: ${plural(c.onlyEds.length, 'check')}, ${failingOnly(c.onlyEds)} failing`);
            }
          }
        }
      });
      console.log('');
    });

    // ---- Common issues ----
    const s = runStats(statsRun, pages, comparisons);
    if (s.edsPagesTested > 1) {
      const issues = issuesAcrossPages(pages, comparisons);
      console.log('Common issues on EDS pages');
      if (!issues.length) console.log('  none');
      issues.slice(0, 10).forEach((i) => console.log(`  ${`${i.pageCount} of ${s.edsPagesTested}`.padEnd(9)} ${i.title}`));
      if (issues.length > 10) console.log(`  … ${plural(issues.length - 10, 'more issue')} in the report`);
      console.log('');
    }

    // ---- Summary ----
    const pv = (key) => {
      const b = perViewport(s, key);
      return b ? ` (${b})` : '';
    };
    const failingWhere = viewports.filter((vp) => s.byViewport[vp].edsFailing);
    console.log('Summary');
    if (s.edsPagesFailing) {
      console.log(`  ✘ ${s.edsPagesFailing} of ${plural(s.edsPagesTested, 'EDS page')} failing`
        + `${s.pairs === 1 ? ` (${failingWhere.join(', ')})` : pv('edsFailing')}`);
    } else {
      console.log(`  ✓ ${s.edsPagesTested === 1 ? 'The EDS page passes' : `All ${s.edsPagesTested} EDS pages pass`}`);
    }
    console.log(`  ${plural(s.regressions, 'regression')}${pv('regressions')} · ${plural(s.improvements, 'improvement')}${pv('improvements')}`
      + ` · ${s.bothFail} both fail${pv('bothFail')}`);
    console.log(`  ${plural(s.notTestable.total, 'page')} could not be tested`
      + `${s.noTabStops ? ` · ${plural(s.noTabStops, 'page test')} without tab stops (see ⚠ above)` : ''}`);
    const tests = this.failed + this.passed;
    console.log(`  ${plural(tests, 'page test')}: ${this.failed} failed${escalated ? ` (+${escalated} from the comparison)` : ''},`
      + ` ${this.passed} passed in ${duration(Date.now() - this.started)}`);
    console.log('');

    // ---- run.json, report, index ----
    const failed = this.failed > 0 || escalated > 0;
    if (this.runDir && run) {
      const { results, totals } = summarise(run, pages, comparisons);
      const status = fullResult.status === 'interrupted' || fullResult.status === 'timedout'
        ? 'interrupted'
        : (failed ? 'failed' : 'passed');
      Object.assign(run, {
        status,
        finishedAt: isoLocal(),
        durationMs: Date.now() - this.started,
        totals,
        results,
        report: 'report.html',
      });
      writeJson(runFile, run);
      try {
        console.log(`Report:   ${rel(buildReport(this.runDir))}`);
      } catch (e) {
        run.report = null;
        writeJson(runFile, run);
        console.log(`Report could not be built: ${e.message}`);
      }
      updateIndex(path.dirname(this.runDir), run);
      console.log(`Results:  ${rel(runFile)}`);
      console.log('          JSON with the totals and, per pair and viewport, the result and the paths of its');
      console.log('          page files (pages/) and comparison file (compare/). Format: tests/a11y/RESULTS.md');
    } else {
      const pagesDir = path.join(this.dir, 'pages');
      console.log(`Results:  ${rel(pagesDir)}${fs.existsSync(pagesDir) ? '' : ' (none)'} (temporary: use npm run test:a11y:keyboard to keep results)`);
    }
    if (!DETAILS) console.log('Detail:   add --details for every difference and the per-site counts, or open the report');
    return escalated ? { status: 'failed' } : undefined;
  }
}

export default KeyboardReporter;
