/**
 * Turns page results into a verdict (failures / warnings) and compares the
 * source and EDS results of each pair. Runs after all tests have finished
 * (from the keyboard reporter) by reading the per-page JSON files, so the
 * order in which pages ran does not matter.
 */
import fs from 'fs';
import path from 'path';

const KIND_LABEL = {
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

const KIND_PLURAL = {
  menu: 'menus',
  disclosure: 'disclosures',
  accordion: 'accordions',
  'hidden-submenu': 'submenus',
  tabs: 'tab sets',
  carousel: 'carousels',
  modal: 'modals',
  'open-dialog': 'dialogs',
  field: 'form fields',
};

const norm = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const names = (list, n = 3) => list.slice(0, n).map((s) => `"${s.name || s.tag}"`).join(', ')
  + (list.length > n ? ` +${list.length - n} more` : '');

/** "1 failure", "3 failures". */
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const cap = (s) => String(s).replace(/^./, (c) => c.toUpperCase());

// ---------- grouping findings by cause ----------

const VIDEO = /\b(play|pause|seek|mute|unmute|volume|full ?screen|captions?|subtitles?|playback)\b/i;
const FIELD_ROLES = ['textbox', 'searchbox', 'combobox', 'checkbox', 'radio', 'listbox', 'spinbutton'];
const AREA = {
  header: 'header', nav: 'navigation', footer: 'footer', main: 'page content', aside: 'sidebar', form: 'form', body: 'page',
};

/** What kind of element a tab stop is: [key, singular label, plural label]. */
function elementKind(stop) {
  if (VIDEO.test(stop.name || '')) return ['video', 'video player control', 'video player controls'];
  if (FIELD_ROLES.includes(stop.role)) return ['field', 'form field', 'form fields'];
  const area = (stop.container || 'body').split(/[.#]/)[0];
  const where = AREA[area] || area;
  if (stop.role === 'link') return [`link-${area}`, `${where} link`, `${where} links`];
  if (stop.role === 'button') return [`button-${area}`, `${where} button`, `${where} buttons`];
  return [`${stop.role}-${area}`, `${where} ${stop.role}`, `${where} ${stop.role}s`];
}

/** Why a stop has no visible focus: [key, text]. */
function focusReason(m) {
  const r = m.reason || '';
  if (r.startsWith('element hidden')) return ['hidden', 'invisible while focused'];
  if (r.startsWith('covered')) return ['covered', 'covered by another element when focused'];
  return ['nostyle', 'no focus style'];
}

/**
 * Stops without visible focus, grouped by element kind and cause, e.g.
 * "15 video player controls — invisible while focused (transparent)".
 */
export function focusGroups(missing) {
  const groups = new Map();
  (missing || []).forEach((m) => {
    const [kindKey, one, many] = elementKind(m);
    const [reasonKey, reasonText] = focusReason(m);
    const key = `focus|${kindKey}|${reasonKey}`;
    if (!groups.has(key)) {
      groups.set(key, {
        key, one, many, reasonText, details: new Set(), names: [], count: 0,
      });
    }
    const g = groups.get(key);
    g.count += 1;
    const name = m.name || m.tag;
    if (!g.names.includes(name)) g.names.push(name);
    const detail = (m.reason.match(/\(([^)]+)\)/) || [])[1];
    if (reasonKey === 'hidden' && detail) detail.split(', ').forEach((d) => g.details.add(d));
  });
  return [...groups.values()]
    .sort((a, b) => b.count - a.count)
    .map((g) => {
      const reason = g.details.size ? `${g.reasonText} (${[...g.details].join(', ')})` : g.reasonText;
      return {
        key: g.key,
        count: g.count,
        label: plural(g.count, g.one, g.many),
        reason,
        names: g.names,
        title: `No visible focus: ${g.many} — ${g.reasonText}`,
      };
    });
}

/**
 * Failing component keys grouped by component type, key and cause, e.g.
 * "2 menus (CONDITIONS, TREATMENTS) — Space: Space does not toggle it".
 */
export function componentFailureGroups(r) {
  const groups = new Map();
  Object.values(r.components || {}).flat().forEach((c) => {
    Object.entries(c.keys).forEach(([key, k]) => {
      if (k.result !== 'fail') return;
      const note = k.note || 'fails';
      const id = `comp|${c.kind}|${key}|${note}`;
      if (!groups.has(id)) {
        groups.set(id, {
          key: id, kind: c.kind, keyName: key, note, severity: k.severity, names: [],
        });
      }
      const g = groups.get(id);
      if (!g.names.includes(c.name)) g.names.push(c.name);
    });
  });
  return [...groups.values()].map((g) => ({
    ...g,
    label: g.names.length === 1
      ? `${KIND_LABEL[g.kind] || g.kind} "${g.names[0]}"`
      : `${g.names.length} ${KIND_PLURAL[g.kind] || g.kind}`,
    title: `${(KIND_PLURAL[g.kind] || g.kind).replace(/^./, (c) => c.toUpperCase())}: ${g.keyName} — ${g.note}`,
  }));
}

/** Failures and warnings for one page result. Each has a stable `key` and a `title` for grouping across pages. */
export function pageVerdict(r) {
  const failures = [];
  const warnings = [];
  const add = (severity, check, message, extra = {}) => {
    const key = extra.key || `${severity}|${check}`;
    (severity === 'failure' ? failures : warnings).push({
      check, message, key, title: extra.title || check, ...extra,
    });
  };
  if (r.error) {
    add('failure', 'Page', `could not be tested: ${r.error}`, { key: 'page|error', title: 'Page could not be tested' });
    return { failures, warnings };
  }
  if (r.cookieBanner && r.cookieBanner.present) {
    if (!r.cookieBanner.dismissedByKeyboard) add('warning', 'Cookie banner', 'cannot be dismissed with the keyboard');
    if (r.cookieBanner.reachedAfterTabs === null) add('warning', 'Cookie banner', 'not reached within 15 Tab presses');
  }
  const t = r.tabOrder || {};
  (r.traps || []).forEach((trap) => {
    if (trap.failure) {
      add('failure', 'Keyboard trap', `${trap.direction} ${trap.type} in ${trap.location}: ${names(trap.stops)}`, {
        items: trap.stops, key: `trap|${trap.location}`, title: `Keyboard trap in ${trap.location}`,
      });
    } else {
      add('warning', 'Keyboard trap', `open dialog holds focus (Escape releases it) in ${trap.location}`);
    }
  });
  if (t.count === 0) {
    add('warning', 'No tab stops', 'nothing on the page could be reached with Tab. The page may not have loaded, may need a login, or has no links or controls. Its other results are not meaningful');
  } else if (t.limitReached) {
    add('warning', 'Tab order', `walk stopped after ${t.count} stops (maxTabs limit)`);
  }
  if (r.reverse && !r.reverse.matches && !r.reverse.trap) {
    add('warning', 'Shift+Tab order', `differs from the Tab order at stop ${r.reverse.mismatch.index} (expected "${r.reverse.mismatch.expected}", got "${r.reverse.mismatch.actual}")`);
  }
  if (t.positiveTabindex && t.positiveTabindex.length) {
    add('warning', 'Positive tabindex', `${plural(t.positiveTabindex.length, 'element')}: ${names(t.positiveTabindex)}`, { items: t.positiveTabindex });
  }
  if (t.visualJumps && t.visualJumps.length) {
    add('warning', 'Visual order', `${plural(t.visualJumps.length, 'jump')} back up the page, first: "${t.visualJumps[0].from.name}" → "${t.visualJumps[0].to.name}" (${t.visualJumps[0].upPx}px)`, { items: t.visualJumps });
  }
  const fv = r.focusVisible;
  if (fv && fv.missing.length) {
    const groups = focusGroups(fv.missing);
    add('failure', 'Visible focus', `no visible focus on ${fv.missing.length} of ${plural(fv.checked, 'stop')}: ${
      groups.map((g) => `${g.label} — ${g.reason}`).join('; ')}`, { items: fv.missing, groups, key: 'focus' });
  }
  if (r.skipLink && r.skipLink.status === 'missing') add('warning', 'Skip link', 'missing');
  if (r.skipLink && r.skipLink.status === 'broken') add('warning', 'Skip link', `broken: ${r.skipLink.reason}`);
  componentFailureGroups(r).forEach((g) => {
    // '2 menus ("CONDITIONS", "TREATMENTS")' + 'Space does not toggle it'; the key is only
    // repeated when the note doesn't already name it
    const check = g.names.length > 1 ? `${g.label} (${g.names.map((n) => `"${n}"`).join(', ')})` : g.label;
    const message = g.note.toLowerCase().includes(g.keyName.toLowerCase()) ? cap(g.note) : `${g.keyName}: ${g.note}`;
    add(g.severity, check, message, { key: g.key, title: g.title, names: g.names });
  });
  if (r.guard && r.guard.navigations && r.guard.navigations.length) {
    add('warning', 'Navigation', `${plural(r.guard.navigations.length, 'key press', 'key presses')} navigated away; the page was reloaded`);
  }
  return { failures, warnings };
}

/** Flat list of comparable checks: id → { status, detail }. */
function checkMap(r) {
  const m = new Map();
  if (r.error) return m;
  const set = (id, status, detail) => m.set(id, { status, ...(detail ? { detail } : {}) });
  const t = r.tabOrder || {};
  set('Tab order completes', t.completed ? 'pass' : 'fail', `${t.count} stops`);
  const traps = (r.traps || []).filter((x) => x.failure);
  set('No keyboard traps', traps.length ? 'fail' : 'pass', traps.length ? traps.map((x) => x.location).join(', ') : undefined);
  if (r.reverse) set('Shift+Tab order matches Tab order', r.reverse.matches ? 'pass' : 'fail');
  if (r.focusVisible) {
    const fv = r.focusVisible;
    set('Visible focus', fv.missing.length ? 'fail' : 'pass', `${fv.missing.length} of ${fv.checked} stops without visible focus`);
  }
  set('No positive tabindex', t.positiveTabindex && t.positiveTabindex.length ? 'fail' : 'pass');
  set('Tab order follows the visual order', t.visualJumps && t.visualJumps.length ? 'fail' : 'pass', t.visualJumps ? plural(t.visualJumps.length, 'jump') : undefined);
  if (r.skipLink) set('Skip link', r.skipLink.status === 'works' ? 'pass' : 'fail', r.skipLink.status);
  if (r.cookieBanner && r.cookieBanner.present) set('Cookie banner dismissable by keyboard', r.cookieBanner.dismissedByKeyboard ? 'pass' : 'fail');
  Object.values(r.components || {}).flat().forEach((c) => {
    Object.entries(c.keys).forEach(([key, k]) => {
      if (k.result === 'n/a') return;
      set(`${KIND_LABEL[c.kind] || c.kind} "${norm(c.name)}" · ${key}`, k.result, k.note);
    });
  });
  return m;
}

const LABEL = {
  'pass>fail': 'Regression',
  'fail>pass': 'Improvement',
  'fail>fail': 'Both fail',
};

/** Compares the source and EDS results of one pair at one viewport. */
export function comparePair(source, eds) {
  const s = checkMap(source);
  const e = checkMap(eds);
  const differences = [];
  const onlySource = [];
  const onlyEds = [];
  new Set([...s.keys(), ...e.keys()]).forEach((id) => {
    const a = s.get(id);
    const b = e.get(id);
    if (a && b) {
      const label = LABEL[`${a.status}>${b.status}`];
      if (label) differences.push({ label, check: id, source: a, eds: b });
    } else if (a) onlySource.push({ check: id, ...a });
    else onlyEds.push({ check: id, ...b });
  });
  const order = ['Regression', 'Both fail', 'Improvement'];
  differences.sort((x, y) => order.indexOf(x.label) - order.indexOf(y.label));

  // tab stops matched by role + accessible name
  const bag = (r) => {
    const counts = new Map();
    ((r.tabOrder && r.tabOrder.stops) || []).forEach((st) => {
      const k = `${st.role}: ${norm(st.name) || st.tag}`;
      counts.set(k, (counts.get(k) || 0) + 1);
    });
    return counts;
  };
  const sb = bag(source);
  const eb = bag(eds);
  const minus = (x, y) => [...x.entries()].flatMap(([k, n]) => Array(Math.max(0, n - (y.get(k) || 0))).fill(k));

  const escalations = [];
  if (source.skipLink && eds.skipLink && source.skipLink.status !== 'missing' && eds.skipLink.status === 'missing') {
    escalations.push({ check: 'Skip link', message: 'the source page has a skip link, the EDS page does not' });
  }
  // a side without any tab stop makes the comparison meaningless
  const warnings = [['source', source], ['EDS', eds]]
    .filter(([, r]) => r.tabOrder && r.tabOrder.count === 0)
    .map(([site]) => ({
      check: 'Comparison not meaningful',
      message: `the ${site} page has no tab stops (not loaded, login needed, or nothing focusable): the differences below are not real results`,
    }));
  return {
    schemaVersion: 1,
    pair: eds.pair,
    viewport: eds.viewport,
    sourceUrl: source.url,
    edsUrl: eds.url,
    tabStops: {
      source: source.tabOrder ? source.tabOrder.count : null,
      eds: eds.tabOrder ? eds.tabOrder.count : null,
      onlySource: minus(sb, eb),
      onlyEds: minus(eb, sb),
    },
    differences,
    onlySource,
    onlyEds,
    escalations,
    warnings,
  };
}

/**
 * Run statistics, counting pages (not page × viewport) where that is what a
 * reader expects, with a per-viewport breakdown for everything per viewport.
 * Used for run.json totals, the terminal summary and the HTML report.
 */
export function runStats(run, pages, comparisons) {
  const viewports = run.options.viewports;
  const pairs = run.pairs;
  const find = (pair, vp, site) => pages.find((p) => p.pair === pair && p.viewport === vp && p.site === site);
  const compareOf = (pair, vp) => comparisons.find((c) => c.pair === pair && c.viewport === vp);
  const countLabel = (c, label) => (c ? c.differences.filter((d) => d.label === label).length : 0);

  const byViewport = {};
  viewports.forEach((vp) => {
    const s = {
      pageTests: 0, edsFailing: 0, notTestable: 0, regressions: 0, improvements: 0, bothFail: 0,
    };
    pairs.forEach((pair) => {
      ['source', 'eds'].forEach((site) => {
        const p = find(pair.name, vp, site);
        if (p) {
          s.pageTests += 1;
          if (p.error) s.notTestable += 1;
        }
      });
      const eds = find(pair.name, vp, 'eds');
      const c = compareOf(pair.name, vp);
      if (eds && !eds.error && (pageVerdict(eds).failures.length || (c && c.escalations.length))) s.edsFailing += 1;
      s.regressions += countLabel(c, 'Regression');
      s.improvements += countLabel(c, 'Improvement');
      s.bothFail += countLabel(c, 'Both fail');
    });
    byViewport[vp] = s;
  });

  // a page = one URL; it fails / cannot be tested if it does so at any viewport
  const edsPairs = pairs.filter((p) => p.eds);
  const edsFailingPages = edsPairs.filter((pair) => viewports.some((vp) => {
    const eds = find(pair.name, vp, 'eds');
    const c = compareOf(pair.name, vp);
    return eds && !eds.error && (pageVerdict(eds).failures.length || (c && c.escalations.length));
  })).length;
  const notTestable = { source: 0, eds: 0 };
  pairs.forEach((pair) => ['source', 'eds'].forEach((site) => {
    if (viewports.some((vp) => { const p = find(pair.name, vp, site); return p && p.error; })) notTestable[site] += 1;
  }));
  const noTabStops = pages.filter((p) => !p.error && p.tabOrder && p.tabOrder.count === 0).length;
  const sum = (k) => viewports.reduce((n, vp) => n + byViewport[vp][k], 0);

  return {
    pairs: pairs.length,
    pages: { total: pairs.filter((p) => p.source).length + edsPairs.length, source: pairs.filter((p) => p.source).length, eds: edsPairs.length },
    viewports,
    pageTests: pages.length,
    edsPagesFailing: edsFailingPages,
    edsPagesTested: edsPairs.length,
    notTestable: { total: notTestable.source + notTestable.eds, ...notTestable },
    noTabStops,
    regressions: sum('regressions'),
    improvements: sum('improvements'),
    bothFail: sum('bothFail'),
    byViewport,
  };
}

/** "desktop 1 · mobile 1" for a per-viewport count (empty when all zero). */
export function perViewport(stats, key) {
  const parts = stats.viewports.map((vp) => `${vp} ${stats.byViewport[vp][key]}`);
  return stats.viewports.some((vp) => stats.byViewport[vp][key]) && stats.viewports.length > 1 ? parts.join(' · ') : '';
}

/**
 * EDS failures across all pages: each issue once, with the pages and viewports
 * it was found on, most widespread first. Focus failures count per cause group
 * (e.g. "No visible focus: video player controls — invisible while focused").
 */
export function issuesAcrossPages(pages, comparisons) {
  const issues = new Map();
  const note = (key, title, pair, viewport, elements = []) => {
    if (!issues.has(key)) issues.set(key, { key, title, pages: new Map(), elements: new Set() });
    const issue = issues.get(key);
    if (!issue.pages.has(pair)) issue.pages.set(pair, new Set());
    issue.pages.get(pair).add(viewport);
    elements.forEach((e) => issue.elements.add(e));
  };
  pages.filter((p) => p.site === 'eds').forEach((p) => {
    pageVerdict(p).failures.forEach((f) => {
      if (f.groups) f.groups.forEach((g) => note(g.key, g.title, p.pair, p.viewport, g.names));
      else note(f.key, f.title, p.pair, p.viewport, f.names || []);
    });
  });
  comparisons.forEach((c) => c.escalations.forEach((e) => note(`escalation|${e.check}`, `${e.check}: ${e.message}`, c.pair, c.viewport)));
  return [...issues.values()]
    .map((i) => ({
      key: i.key,
      title: i.title,
      pageCount: i.pages.size,
      pages: [...i.pages.entries()].map(([pair, vps]) => ({ pair, viewports: [...vps] })),
      elements: [...i.elements],
    }))
    .sort((a, b) => b.pageCount - a.pageCount || a.title.localeCompare(b.title));
}

/** Counts for one page result (used by the terminal summary and the HTML report). */
export function pageStats(p) {
  const { failures, warnings } = pageVerdict(p);
  if (p.error) {
    return {
      error: p.error, failures: failures.length, warnings: warnings.length,
    };
  }
  const fv = p.focusVisible || { missing: [], checked: 0 };
  const comps = Object.values(p.components || {}).flat();
  const keys = comps.flatMap((c) => Object.values(c.keys));
  return {
    stops: p.tabOrder.count,
    complete: p.tabOrder.completed,
    traps: (p.traps || []).filter((t) => t.failure).length,
    noVisibleFocus: fv.missing.length,
    focusChecked: fv.checked,
    skipLink: p.skipLink ? p.skipLink.status : null,
    components: comps.length,
    keyChecksPassed: keys.filter((k) => k.result === 'pass').length,
    keyChecksFailed: keys.filter((k) => k.result === 'fail').length,
    failures: failures.length,
    warnings: warnings.length,
  };
}

/**
 * Reads the page results in `<runDir>/pages/` and writes one comparison per pair
 * and viewport to `<runDir>/compare/<name>__<viewport>.json`.
 */
export function compareResults(runDir) {
  const pagesDir = path.join(runDir, 'pages');
  const compareDir = path.join(runDir, 'compare');
  if (!fs.existsSync(pagesDir)) return { pages: [], comparisons: [] };
  const pages = fs.readdirSync(pagesDir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => JSON.parse(fs.readFileSync(path.join(pagesDir, f), 'utf8')));
  const groups = new Map();
  pages.forEach((p) => {
    const k = `${p.pair}__${p.viewport}`;
    if (!groups.has(k)) groups.set(k, {});
    groups.get(k)[p.site] = p;
  });
  const comparisons = [];
  fs.mkdirSync(compareDir, { recursive: true });
  groups.forEach((g, k) => {
    if (!g.source || !g.eds || g.source.error || g.eds.error) return;
    const c = comparePair(g.source, g.eds);
    fs.writeFileSync(path.join(compareDir, `${k}.json`), `${JSON.stringify(c, null, 2)}\n`);
    comparisons.push(c);
  });
  return { pages, comparisons };
}
