/*
 * Review tool shell: the page under review as the base (config.js: the migrated page at its final
 * path, or the standard page under /std), compared with a snapshot of the source page
 * (www.stryker.com, taken by the backend) or its as-is version (/rs, standard pages only); the
 * widths of config.js, flip / overlay / side by side, text-matched scroll sync, the page status,
 * comments, QA notes, saving; the design panel (the page's blocks with their variants) when
 * config.js has design on. Runs on preview hosts only (the branch preview, the workspace
 * preview); the frames are on the same host, so the shell reads and scrolls them directly.
 */
import { leaves, buildAnchors, mapY } from './sync.js';
import { createStore, call } from './store.js';
import { keysOfHtml, toPosition, toKey } from './blockkeys.js';
import {
  threadState, roleOf, pageState, STATES_BY_ROLE, isWithdrawn, withdrawnOf, firstText,
  approvedWithGroup, compareGroups, STATE_LABELS, isApprovedState,
} from './threads.js';
import { createNotes, CATEGORIES } from './notes.js';
import { keepFresh } from './live.js';
import { mountBar } from './bar.js';
import ask, { askMessage } from './ask.js';
import { adminTimes, handOverTimes } from './published.js';
import {
  picturesOf, picturesIn, prepare, upload, keepPicture, MAX_PICTURES, TYPES as PICTURE_TYPES,
} from './pictures.js';
import notePicture from './note-picture.js';
import { REVIEW, storageKey } from './config.js';
import loadPages, { editUrl, unpublishedPages } from './pages.js';
import {
  loadShots, loadVersion, requestShot, shotTag, changesText, checkSource,
} from './shots.js';
import {
  loadOrganisation, getFilters, setFilters, areaOf, areaLabel, ORDERS, STATE_ORDER,
  groupName, clearFilters, filtersSet, onFiltersChange, matches, sortPages,
} from './batches.js';
import { mountPicker } from './picker.js';
import {
  TAG_COLOURS, TAG_HEX, tagDots, tagLabel, openTagMenu,
} from './tags.js';
import {
  CHECK_CATEGORIES, checkCount, checklistItems, checkFilter, checkFilterWords,
} from './checklist.js';
import {
  ownerPicker, nameOf, myRef, candidates, ownerChoices, SIDES, OWNER_KINDS,
} from './owners.js';
import multiSelect from './multiselect.js';
import {
  ABOUT, NOTE, installed, latest, stateText, steps, downloadButton,
} from './pilot.js';

// the design panel (variants, widths, backgrounds, text sets, groups) and the switcher it needs:
// REVIEW.designPanel, else REVIEW.design (the standard review keeps design: true for the summary
// and the results, its pages' designs, with the panel off since 25 Nov 2026: nothing to save there)
const PANEL = REVIEW.designPanel ?? REVIEW.design;
const { hostname } = window.location;
// the workspace preview: the local dev server, also seen through the coder preview's address
const LOCAL = ['localhost', '127.0.0.1'].includes(hostname) || /^preview-aemcoder\.adobe\.io$/.test(hostname);
// (the published site too since the DA sign-in, 27 Nov 2026: the reviewers' host)
const PREVIEW = LOCAL || /\.aem\.(page|live)$/.test(hostname);
// the workspace preview serves the imported documents under /content
const CONTENT = LOCAL ? '/content' : '';
// the page under review (config.js): its path prefix here (the migrated pages at their final
// paths; the standard pages under /std)
const BASE = LOCAL ? REVIEW.base.localPrefix : REVIEW.base.prefix;
const BASE_LABEL = REVIEW.base.label;
const BASE_WORD = BASE_LABEL.toLowerCase();
// the snapshot tiles kept in Document Authoring (versions not in the backend's storage): on the
// workspace preview the local copy, else through the branch preview
const READY_TIMEOUT = 8000;
const NAME_KEY = storageKey('reviewer');
const MODES = ['flip', 'opacity', 'side'];
const WIDTHS = REVIEW.widths.map((w) => w.vp);

const params = new URLSearchParams(window.location.search);
const state = {
  page: params.get('page') || '',
  vp: WIDTHS.includes(Number(params.get('vp'))) ? Number(params.get('vp')) : WIDTHS[0],
  mode: MODES.includes(params.get('mode')) ? params.get('mode') : REVIEW.mode,
  cmp: REVIEW.compare.includes(params.get('cmp')) || params.get('cmp') === 'rep' || (params.get('cmp') === 'real' && document.documentElement.dataset.reviewLive) ? params.get('cmp') : REVIEW.compare[0],
  show: ['rs', 'cmp'].includes(params.get('show')) ? 'cmp' : 'std',
  opacity: Number.isFinite(Number(params.get('op'))) && params.get('op') !== null ? Number(params.get('op')) : 50,
  sync: true,
};

const $ = (sel) => document.querySelector(sel);
const stage = $('.rv-stage');
const panes = {
  std: $('.rv-std'), rs: $('.rv-rs'), src: $('.rv-src'), live: $('.rv-live'), real: $('.rv-real'), rep: $('.rv-rep'),
};
const frames = {
  std: panes.std.querySelector('iframe'),
  rs: panes.rs.querySelector('iframe'),
  live: panes.live.querySelector('iframe'),
  real: panes.real.querySelector('iframe'),
  rep: panes.rep.querySelector('iframe'),
};
const scroller = panes.src.querySelector('.rv-src-scroller');
const ready = {
  std: false, rs: false, src: false, live: false, real: false, rep: false,
};
const quietUntil = {
  std: 0, rs: 0, src: 0, live: 0, real: 0, rep: 0,
};
// the real stryker.com page (Compare with: Live), with the review extension (pilot, 25 Nov
// 2026: extension/): the extension lets stryker.com be framed here and tells, from inside it,
// where its texts and images are and where it is scrolled to (it can't be read from here)
const REAL_ORIGIN = 'https://www.stryker.com';
const HAS_REAL = !!document.documentElement.dataset.reviewLive && REVIEW.compare.includes('src');
// (16 Dec 2026: notes on Live and Render. The extension 0.5+ captures the window for a note's
// picture of Live, another site; Render, a copy in this origin, is drawn from its document)
const HAS_CAPTURE = HAS_REAL && document.documentElement.dataset.reviewCapture === '1';
const LIVE_VIEWS = ['live', 'real'];
// (the notes' layer over Live / Render put where its frame is: set once it is there)
const sourceOverlayHooks = { place: () => {} };
/** can a note be drawn on this source view (and its picture made) */
const notable = (view) => view === 'src' || view === 'live' || (view === 'real' && HAS_CAPTURE);
// (with the extension there is no Render: an address asking for it shows Live)
if (HAS_REAL && state.cmp === 'live') state.cmp = 'real';
const real = {
  url: '', leaves: [], y: 0, h: 0, at: '',
};
// the live copy of the source page (backend action live): what it was rendered for, its blob URL
const live = { key: '', url: '', prefetched: new Set() };
let anchors = [];
// the source snapshot of the page at the current width (its version's facts at that width)
let snapshot = null;
// the page's source shots (shots.js): its history, the full versions read so far, the one shown
// (null: the newest)
const shots = {
  page: null, data: null, full: new Map(), chosen: null,
};
// (the shot box reloads the snapshot, defined after it)
const shotHooks = {
  reload: () => {}, wait: () => {}, box: () => {}, history: async () => null,
};
// (the check before a note on the screenshot, defined after the notes: whether it runs now, the
// card's flash when the screenshot is clicked meanwhile)
const checkHooks = { busy: () => false, flash: () => {} };
// the picture made for a QA note's area while it is placed: { created (the draft's), promise }
let notePic = null;
// the source site's name in texts
const SOURCE_NAME = 'stryker.com';
// live source URLs of the pages with a snapshot (the meta's url)
const SOURCE = {};
// every page of the review, and the ones the batch / area filters let through (picker, stepping)
let allPages = [];
/**
 * a page's stryker.com address: from its shot, else its row of the scope among the published
 * pages, else among the scope's pages not published yet (9 Dec 2026: a page added to the scope
 * and opened before it is published has no shot and no published row: Source pointed at the
 * home page and Live loaded nothing)
 */
const sourceOf = (path) => SOURCE[path]
  || allPages.find((p) => p.path === path)?.source
  || unpublishedPages().find((p) => p.path === path)?.source
  || '';
let pages = [];
// every page's organisation: path → { batch, group, representative } (batches.js)
let orgOf = new Map();
// what each group consists of (its description, the overview's groups: { <id>: { description } })
let groupInfo = {};

/** a page's batch and its group (★ chosen representative, ☆ the first page), each on its line */
const orgLines = (o) => [
  o?.batch ? `Batch ${o.batch}` : '',
  o?.group ? `${o.group}${(o.representative && ' ★') || (o.representativeAuto && ' ☆') || ''}` : '',
];
// every page's status and latest activity (the overview): for the filters and the order
let infoOf = new Map();
let picker = null;
let rebuildTimer;
let noteShown = false;
let targetShown = false;

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  });
  children.flat().filter((c) => c !== null && c !== undefined).forEach((c) => e.append(c));
  return e;
}

function writeUrl() {
  const p = new URLSearchParams();
  if (state.page) p.set('page', state.page);
  p.set('vp', state.vp);
  p.set('mode', state.mode);
  if (state.cmp !== REVIEW.compare[0]) p.set('cmp', state.cmp);
  if (state.mode === 'flip' && state.show === 'cmp') p.set('show', 'cmp');
  if (state.mode === 'opacity') p.set('op', state.opacity);
  window.history.replaceState(null, '', `${window.location.pathname}?${p}`);
}

/* ---------- layout: each frame at the viewport width, scaled to fit its pane ---------- */

// (the pages sit on a dark backdrop with this margin: where a page starts is never in doubt)
const STAGE_PAD = 10;
// (the space above and below the strip of buttons over the pages)
const SB_PAD = 9;
// (the strip's layout last drawn: side by side or one pane; null before the first)
let sbSide = null;

/**
 * the strip's buttons and the pages moving to their places (3 Dec 2026): between Side by side
 * and Flip or Overlay, each group of buttons glides from where it was to where it goes, and each
 * page from its pane to its new one, growing or shrinking with it (one scale, so it isn't
 * stretched); a page that Flip hides fades out on the way, one that comes back fades in. So the
 * change of places can be followed (none with reduced motion, or on the first layout). The page
 * that stays in view is drawn above the one fading, whichever of them Flip shows (the source
 * pane is above the migrated one otherwise).
 */
const GLIDE = { duration: 300, easing: 'cubic-bezier(0.45, 0, 0.25, 1)' };
const isHidden = (e) => getComputedStyle(e).visibility === 'hidden';
function glideParts() {
  const shown = (e) => e.offsetParent || getComputedStyle(e).display !== 'none';
  return [
    ...document.querySelectorAll('.rv-sb > *'),
    ...Object.values(panes).filter((e) => !e.classList.contains('rv-off')),
  ].filter(shown);
}
function glide(before) {
  if (!before || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const parts = glideParts();
  const fading = Object.values(panes).some((e) => before.has(e) && parts.includes(e)
    && before.get(e).hidden !== isHidden(e));
  parts.forEach((e) => {
    const was = before.get(e);
    if (!was) return;
    const now = e.getBoundingClientRect();
    const dx = was.rect.left - now.left;
    const dy = was.rect.top - now.top;
    const pane = Object.values(panes).includes(e);
    const k = pane && now.width ? was.rect.width / now.width : 1;
    const hiddenNow = pane && isHidden(e);
    const still = Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(k - 1) < 0.01;
    if (still && hiddenNow === was.hidden) return;
    const from = { transform: `translate(${dx}px, ${dy}px) scale(${k})`, transformOrigin: '0 0' };
    const to = { transform: 'none', transformOrigin: '0 0' };
    // (hidden by Flip now: kept visible while it fades out; back from hidden: fades in)
    if (hiddenNow && !was.hidden) {
      Object.assign(from, { visibility: 'visible', opacity: 1 });
      Object.assign(to, { visibility: 'visible', opacity: 0 });
    }
    if (!hiddenNow && was.hidden) Object.assign(from, { opacity: 0 });
    if (pane && fading && !hiddenNow && !was.hidden) {
      Object.assign(from, { zIndex: 3 });
      Object.assign(to, { zIndex: 3 });
    }
    e.animate([from, to], GLIDE);
  });
}

function layout() {
  const box = stage.getBoundingClientRect();
  const W = box.width - 2 * STAGE_PAD;
  const side = state.mode === 'side';
  const gap = side ? 12 : 0;
  const paneW = side ? (W - gap) / 2 : W;
  // the strip above the pages (3 Dec 2026): the widths and the migrated page's links over its
  // pane, the comparisons and the source's link over the other one; one pane: half each
  const sbStd = $('.rv-sb-std');
  const sbCmp = $('.rv-sb-cmp');
  const before = sbSide !== null && sbSide !== side
    ? new Map(glideParts().map((e) => [e, {
      rect: e.getBoundingClientRect(), hidden: isHidden(e),
    }]))
    : null;
  sbSide = side;
  const half = side ? paneW : W / 2;
  Object.assign(sbStd.style, { left: `${STAGE_PAD}px`, width: `${half}px` });
  Object.assign(sbCmp.style, { left: `${STAGE_PAD + (side ? paneW + gap : W / 2)}px`, width: `${half}px` });
  // (one pane, Flip or Overlay: the migrated page's buttons at its left, the source's at its right)
  $('.rv-stagebar').classList.toggle('rv-sb-one', !side);
  // (the pages start below it, as much space under it as above it; on a narrow pane its buttons
  // wrap, and the pages start lower)
  const top = Math.max(sbStd.offsetHeight, sbCmp.offsetHeight) + 2 * SB_PAD;
  const H = box.height - top - STAGE_PAD;
  const scale = Math.min(1, paneW / state.vp);
  // (the pins keep their size however small the page is drawn: the pages are scaled down)
  const unscale = String(1 / scale);
  scroller.style.setProperty('--rv-unscale', unscale);
  const stdDoc = ready.std ? frames.std?.contentDocument : null;
  stdDoc?.documentElement?.style.setProperty('--rv-unscale', unscale);
  const cmp = panes[state.cmp];
  Object.entries(panes).forEach(([key, pane]) => {
    const w = state.vp * scale;
    let left = STAGE_PAD + (paneW - w) / 2;
    if (side && key !== 'std') left += paneW + gap;
    Object.assign(pane.style, {
      left: `${left}px`, top: `${top}px`, width: `${w}px`, height: `${H}px`,
    });
    Object.assign((frames[key] || scroller).style, {
      width: `${state.vp}px`, height: `${H / scale}px`, transform: `scale(${scale})`,
    });
    pane.classList.toggle('rv-off', key !== 'std' && key !== state.cmp);
  });
  document.body.classList.remove(...MODES.map((m) => `mode-${m}`));
  document.body.classList.add(`mode-${state.mode}`);
  panes.std.classList.toggle('rv-hidden', state.mode === 'flip' && state.show === 'cmp');
  cmp.classList.toggle('rv-hidden', state.mode === 'flip' && state.show === 'std');
  cmp.style.opacity = state.mode === 'opacity' ? state.opacity / 100 : '';
  cmp.style.zIndex = state.mode === 'flip' ? '' : '1';
  document.querySelectorAll('[data-vp]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.vp) === state.vp)));
  document.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode)));
  document.querySelectorAll('[data-cmp]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cmp === state.cmp)));
  $('.rv-opacity input').value = state.opacity;
  LIVE_VIEWS.forEach((v) => sourceOverlayHooks.place(v));
  glide(before);
  writeUrl();
}

/* ---------- sync ---------- */

// the snapshot pane behaves like a window for the sync: its scroller scrolls the picture
const snapshotWindow = {
  get scrollY() { return scroller.scrollTop; },
  get innerHeight() { return scroller.clientHeight; },
  scrollTo(x, y) { scroller.scrollTop = typeof x === 'object' ? x.top : y; },
};
// the real page: what its bridge last said, and scrolling it through the bridge
const realWindow = {
  get scrollY() { return real.y; },
  get innerHeight() { return real.h || frames.real.clientHeight; },
  scrollTo(x, y) {
    const top = typeof x === 'object' ? x.top : y;
    frames.real.contentWindow?.postMessage({ reviewLive: true, type: 'scrollTo', y: top }, REAL_ORIGIN);
    // (the bridge doesn't say back where a scroll the tool asked for took it: kept here, for the
    // notes' outlines and areas on Live)
    real.y = Math.max(0, Math.min(top, (real.height || Infinity) - (real.h || 0)));
    sourceOverlayHooks.place('real');
  },
};
const win = (side) => {
  if (side === 'src') return snapshotWindow;
  if (side === 'real') return realWindow;
  return frames[side].contentWindow;
};
const doc = (side) => frames[side].contentDocument;

/*
 * QA notes over Live and Render (16 Dec 2026): a layer shaped like the page over the frame (its
 * width, scaled like it, moved with its scroll), the notes' outlines drawn into it as on the
 * screenshot (notes.js: its src.page). The notes made there are the screenshot's: the same page,
 * at the same width, at the same place; the page may have moved since (the risk accepted).
 */
const overlays = {};
function overlayOf(view) {
  if (!LIVE_VIEWS.includes(view) || !panes[view]) return null;
  if (!overlays[view]) {
    const page = el('div', { class: 'rv-src-page rv-src-page-over' });
    const box = el('div', { class: 'rv-src-over', 'aria-hidden': 'true' }, page);
    panes[view].append(box);
    overlays[view] = { box, page };
  }
  return overlays[view];
}
/** the layer where the frame is, scrolled as the frame */
function placeOverlay(view = state.cmp) {
  const o = overlays[view];
  const f = frames[view];
  if (!o || !f) return;
  o.box.style.cssText = f.style.cssText;
  o.box.style.setProperty('--rv-unscale', scroller.style.getPropertyValue('--rv-unscale') || '1');
  o.page.style.width = `${f.offsetWidth}px`;
  o.page.style.transform = `translateY(${-(win(view)?.scrollY || 0)}px)`;
}
sourceOverlayHooks.place = (view) => placeOverlay(view);

// pinned QA notes on the standard page (notes.js); the editor and the list are set up below
const noteHooks = {
  place: () => {},
  select: () => {},
  render: () => {},
  showSource: async () => {},
  modeOff: () => {},
};
/**
 * the screenshot the source's notes go with: the one shown, else the newest ('first': the first
 * shots)
 */
function currentShot() {
  if (snapshot) return snapshot.id || 'first';
  const versions = shots?.data?.versions || [];
  if (!versions.length) return null;
  return (versions.find((v) => v.id === shots.chosen) || versions[versions.length - 1]).id || 'first';
}

const notes = createNotes({
  doc: () => (ready.std ? doc('std') : null),
  vp: () => state.vp,
  onPlace: (draft) => noteHooks.place(draft),
  onSelect: (id) => noteHooks.select(id),
  // notes on the source screenshot (25 Nov 2026)
  src: {
    // (the screenshot; on Live and Render the layer over them, 16 Dec 2026)
    page: () => {
      if (LIVE_VIEWS.includes(state.cmp) && ready[state.cmp]) {
        const o = overlayOf(state.cmp);
        placeOverlay();
        return o?.page || null;
      }
      return state.cmp === 'src' && ready.src && snapshot ? panes.src.querySelector('.rv-src-page') : null;
    },
    shot: () => currentShot(),
    scrollTo: (y) => {
      if (LIVE_VIEWS.includes(state.cmp)) {
        const w = win(state.cmp);
        w?.scrollTo({ top: Math.max(0, y - (w.innerHeight || 0) / 3), behavior: 'smooth' });
        return;
      }
      scroller.scrollTo({ top: Math.max(0, y - scroller.clientHeight / 3), behavior: 'smooth' });
    },
    show: (note) => noteHooks.showSource(note),
    // (30 Nov 2026: no note on the screenshot until it is known to be the live page's)
    blocked: () => checkHooks.busy(),
    onBlocked: () => checkHooks.flash(),
  },
});

function rebuildAnchors() {
  if (!ready.std || !ready[state.cmp]) return;
  try {
    let other;
    if (state.cmp === 'src') other = snapshot.leaves;
    else if (state.cmp === 'real') other = real.leaves;
    else other = leaves(doc(state.cmp));
    anchors = buildAnchors(leaves(doc('std')), other);
  } catch (e) {
    anchors = [];
  }
}

function scheduleRebuild() {
  window.clearTimeout(rebuildTimer);
  rebuildTimer = window.setTimeout(() => {
    rebuildAnchors();
    notes.render();
  }, 400);
}

/** how tall a side's page is (its whole height, in its px), or 0 when not known */
function pageHeight(side) {
  if (side === 'src') return scroller.scrollHeight;
  if (side === 'real') return real.height || 0;
  const d = doc(side);
  return d?.scrollingElement?.scrollHeight || d?.documentElement?.scrollHeight || 0;
}

/**
 * the anchors with the two pages' ends (1 Dec 2026): top with top, end with end, so both sides
 * reach their top and their end together, however different their layouts are (before, the part
 * below the last shared text moved one to one, and one side stopped short of its end); the pairs
 * no view's middle can reach on either side are left out
 */
function withEnds(list, other) {
  const a = win('std');
  const b = win(other);
  const top = [a.innerHeight / 2, b.innerHeight / 2];
  const ha = pageHeight('std');
  const hb = pageHeight(other);
  const bottom = ha && hb ? [ha - a.innerHeight / 2, hb - b.innerHeight / 2] : null;
  const end = bottom && bottom[0] > top[0] && bottom[1] > top[1] ? bottom : null;
  const inside = list.filter((p) => p[0] > top[0] && p[1] > top[1]
    && (!end || (p[0] < end[0] && p[1] < end[1])));
  return [top, ...inside, ...(end ? [end] : [])];
}

function syncFrom(from) {
  if (!state.sync || !ready.std || !ready[state.cmp]) return;
  if (from !== 'std' && from !== state.cmp) return;
  const to = from === 'std' ? state.cmp : 'std';
  const src = win(from);
  const dst = win(to);
  const mid = src.scrollY + src.innerHeight / 2;
  const mapped = mapY(withEnds(anchors, state.cmp), mid, from === 'std' ? 0 : 1);
  quietUntil[to] = Date.now() + 200;
  dst.scrollTo(0, Math.max(0, mapped - dst.innerHeight / 2));
}

/* ---------- the blocks of the standard page, and their variants ---------- */

// classes the page code adds while decorating (not authored variants)
const NOT_VARIANT = [/^block$/, /^sticky-nav/, /^columns-\d+-cols$/, /^columns-text$/, /^with-nested-blocks$/];
const NAMES = {
  columns: 'Columns',
  'cards-corp': 'Cards',
  'hero-corp': 'Hero',
  video: 'Video',
  'page-nav': 'Page Nav',
  statistics: 'Statistics',
  accordion: 'Accordion',
  tabs: 'Tabs',
  table: 'Table',
  'marketo-form': 'Form',
  'related-categories': 'Related Categories',
  'chart-corp': 'Chart',
  'gallery-corp': 'Gallery',
  fragment: 'Fragment',
};
const TEXT_LABELS = {
  '': 'default (Humanist 14)',
  'text-large': 'large (Humanist 17.5)',
  'text-x-large': 'extra large (Humanist 21)',
  'text-serif': 'serif (Egyptienne 21)',
  'text-serif-subtitle': 'serif subtitle (Egyptienne 24.5)',
  'text-serif-title': 'serif title (Egyptienne 28)',
};
const VARIANT_LABELS = { '': 'default', autoplay: 'autoplay', sticky: 'sticky' };
const WIDTH_LABELS = { '': 'equal widths', 'wide-first': 'wide first', 'wide-last': 'wide last' };
const BG_LABELS = {
  '': 'no background', 'grey-band': 'grey band', 'gold-box': 'gold box', 'purple-band': 'purple band', 'blue-band': 'blue band',
};
const label = (v, labels = VARIANT_LABELS) => (v in labels ? labels[v] : v.replace(/-/g, ' '));
const api = () => (ready.std ? win('std')?.stdReview : null);

/* ---------- saving (store.js: the review backend) ---------- */

// the page's saved state: `item|kind` → { value, reviewer, time } (items as positions, `s14b0`)
let saved = new Map();
// who is reviewing: from the invitation (name, role reviewer or aoe)
const me = { name: '', role: 'reviewer' };
// the page's block keys (blockkeys.js): saved entries are stored under them, shown by position
let pageKeys = { byId: {}, byKey: {} };
let savedLoad = Promise.resolve();
// this reviewer's changes not sent yet: `item|kind` → value; kept in the browser for the moment
// before they are sent (saveRow), or until there is a name to send them with
let drafts = new Map();
const DRAFTS_KEY = storageKey('drafts');
const reviewer = () => $('.rv-reviewer').value.trim();
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
// `item|kind`: the item may hold `|` itself (a group key), the kind never does
const splitKey = (key) => [key.slice(0, key.lastIndexOf('|')), key.slice(key.lastIndexOf('|') + 1)];
const when = (t) => (t ? new Date(t).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');
let storeStatus = { kind: 'saved', text: 'All changes saved' };

/** the current state of an item: this reviewer's unsaved change, else the saved one */
function savedOf(item, kind) {
  const key = `${item}|${kind}`;
  if (drafts.has(key)) {
    return {
      item, kind, value: drafts.get(key), reviewer: reviewer() || 'you', time: null, unsaved: true,
    };
  }
  return saved.get(key);
}

/** a group's chosen value for a kind (variant, width), undefined when it has none */
function groupValue(group, kind) {
  const g = savedOf(`group:${group}`, kind);
  return g && g.value !== null && g.value !== undefined ? g.value : undefined;
}

/** what a value was before this reviewer's unsaved changes: the saved one, else the page's own */
function baseOf(item, kind) {
  const s = saved.get(`${item}|${kind}`);
  if (kind === 'note' || item.startsWith('group:')) return s ? s.value : undefined;
  if (s && s.value !== null) return s.value;
  if (kind === 'comment') return '';
  if (kind === 'reviewed') return false;
  if (/^s\d+$/.test(item)) {
    const sec = api()?.sections().find((x) => x.id === item);
    if (!sec) return undefined;
    const fromGroup = kind === 'text' ? groupValue(sec.group, 'text') : undefined;
    if (fromGroup !== undefined) return fromGroup;
    return kind === 'text' ? sec.standard : sec.standardBackground;
  }
  const block = api()?.list().find((i) => i.id === item);
  if (!block) return undefined;
  // a block without its own choice follows its group's choice, else its own design
  const group = kind !== 'background' && block.group ? groupValue(block.group, kind) : undefined;
  if (group !== undefined) return group;
  const own = {
    variant: block.standard, width: block.standardWidth, background: block.standardBackground,
  };
  return own[kind];
}

// the page status follows every change (drawn further down)
const statusHooks = { render: () => {} };
// (the page list through the filters again: set once the filters are there)
const filterHooks = { apply: () => {} };
// each message shows its sending state (sending…, not sent): updated in place, the chats are
// not drawn again (someone may be typing in them)
const sendingHooks = { update: () => {} };
// the panels a new message redraws (drawn further down)
const threadHooks = { redraw: () => {} };
// the page's help (help.js), told the viewer's side once the link is read
const helpHooks = { setRole: () => {} };

function renderStatus() {
  const box = $('.rv-status');
  const { kind, text } = storeStatus;
  box.className = `rv-status rv-${kind}`;
  box.querySelector('.rv-status-text').textContent = text;
  box.querySelector('.rv-retry').hidden = kind !== 'failed';
  statusHooks.render();
  sendingHooks.update();
}

const store = createStore((kind, text) => {
  storeStatus = { kind, text };
  renderStatus();
});

function keepDrafts() {
  let all = {};
  try {
    all = JSON.parse(window.localStorage.getItem(DRAFTS_KEY)) || {};
  } catch (e) {
    all = {};
  }
  if (drafts.size) all[state.page] = Object.fromEntries(drafts);
  else delete all[state.page];
  window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(all));
  renderStatus();
}

function draftsOf(page) {
  try {
    const all = JSON.parse(window.localStorage.getItem(DRAFTS_KEY)) || {};
    return new Map(Object.entries(all[page] || {}));
  } catch (e) {
    return new Map();
  }
}

/** sending: one row per change kept (its final value) */
function saveAll() {
  if (!drafts.size) return true;
  if (!reviewer()) {
    // (no name yet: without a review link; kept in this browser, sent once a name is there)
    $('.rv-name').classList.add('rv-need');
    storeStatus = { kind: 'failed', text: 'Open the tool with your review link to save (kept in this browser until then)' };
    renderStatus();
    $('.rv-retry').hidden = true;
    return false;
  }
  $('.rv-name').classList.remove('rv-need');
  drafts.forEach((value, key) => {
    const [item, kind] = splitKey(key);
    // (a group's choice is for every page)
    saved.set(key, {
      ...store.save({
        page: item.startsWith('group:') ? '*' : state.page, item: toKey(item, pageKeys), kind, value, reviewer: reviewer(),
      }),
      item,
      reviewer: me.name || reviewer(),
      role: me.role,
    });
  });
  drafts = new Map();
  keepDrafts();
  return true;
}

/**
 * a change, saved at once (since 25 Nov 2026: no Save button): kept in the browser for a moment
 * (several changes of one action go together, e.g. a QA note and its first message), then sent;
 * back at the value it had before, it is no change at all
 */
let flushing = 0;
function saveRow(item, kind, value) {
  const key = `${item}|${kind}`;
  const neverSavedNote = kind === 'note' && value?.deleted && !saved.has(key);
  if (neverSavedNote || same(value, baseOf(item, kind))) drafts.delete(key);
  else drafts.set(key, value);
  keepDrafts();
  window.clearTimeout(flushing);
  flushing = window.setTimeout(() => {
    if (saveAll()) threadHooks.redraw();
  }, 0);
}

/** a block choice: one change per property */
function keepChoice(id, patch) {
  Object.entries(patch).forEach(([kind, value]) => saveRow(id, kind, value));
}

/** before leaving a page: anything still kept is sent now */
async function leavePage() {
  window.clearTimeout(flushing);
  if (drafts.size) saveAll();
}

function blockLabel(block) {
  const name = block.dataset.blockName || block.classList[0];
  const variant = [...block.classList]
    .filter((c) => c !== name && !NOT_VARIANT.some((re) => re.test(c))).join(' ');
  return { name, variant };
}

/** without the switcher (it failed to load): the rendered blocks, read only */
function listRendered(list) {
  const blocks = [...doc('std').querySelectorAll('main .block')].filter((b) => !b.closest('header, footer'));
  blocks.forEach((block) => {
    const { name, variant } = blockLabel(block);
    list.append(el('li', {
      onmouseenter: () => block.classList.add('rv-hl'),
      onmouseleave: () => block.classList.remove('rv-hl'),
    }, el('span', {}, name), el('span', { class: 'rv-variant' }, variant || 'default')));
  });
}

/* ---------- threads: the back and forth on a comment or QA note ---------- */

// the rules (thread states, handovers, page states) are shared: threads.js
const AOE_STATES = {
  progress: 'in progress', done: 'done', wontdo: "won't do", open: 'open again',
};
const replyId = () => {
  const bytes = window.crypto.getRandomValues(new Uint8Array(9));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/**
 * A thread's entries: the opener (comment / note) and its messages, saved ones and this
 * reviewer's unsaved ones (drafts), in time order (unsaved last); an older AOE status row too
 */
function threadEntries(item, kind) {
  const prefix = `${item}|reply:${kind}:`;
  const out = [];
  const opener = savedOf(item, kind);
  if (opener) out.push({ ...opener, item, kind });
  saved.forEach((e, k) => {
    if ((k.startsWith(prefix) || k === `${item}|status:${kind}`) && !drafts.has(k)) out.push(e);
  });
  drafts.forEach((value, k) => {
    if (k.startsWith(prefix)) {
      out.push({
        item, kind: k.slice(item.length + 1), value, reviewer: me.name || 'you', role: me.role, time: null, unsaved: true,
      });
    }
  });
  return out.sort((a, b) => ((a.time || '9') < (b.time || '9') ? -1 : 1));
}

/** a message for the thread: sent at once (its author may withdraw it later) */
function addMessage(item, kind, value) {
  saveRow(item, `reply:${kind}:${replyId()}`, value);
}

// what is typed in a chat's box and not sent yet: kept in this browser (a reload or another page
// keeps it), `<page>|<item>|<kind>` → text
const TYPING_KEY = storageKey('typing');
const typing = {
  all() {
    try {
      return JSON.parse(window.localStorage.getItem(TYPING_KEY)) || {};
    } catch (e) {
      return {};
    }
  },
  get(key) {
    return this.all()[`${state.page}|${key}`] || '';
  },
  set(key, text) {
    const all = this.all();
    if (text) all[`${state.page}|${key}`] = text;
    else delete all[`${state.page}|${key}`];
    window.localStorage.setItem(TYPING_KEY, JSON.stringify(all));
  },
};

/** a message's sending state, from the store: 'sending', 'failed' or null (saved) */
const sendingOf = (item, kind) => store.pendingOf(item.startsWith('group:') ? '*' : state.page, toKey(item, pageKeys), kind);

// the chats shown open (kept across redraws; the page's own chat is always open)
const openChats = new Set();
// withdrawn messages and deleted QA notes opened on this side (30 Nov 2026: folded away for
// everyone, anyone may open them; item|kind)
const unfolded = new Set();
/** the attachment icon (a paper clip) of the message box's picture button */
function clipIcon() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'pv-clip');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', 'M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l9.2-9.2a3.7 3.7 0 0 1 5.2 5.2l-9.2 9.2a1.8 1.8 0 0 1-2.6-2.6l8.5-8.5');
  svg.append(path);
  const words = document.createElement('span');
  words.className = 'pv-sr';
  words.textContent = 'Attach a picture';
  return [svg, words];
}

// pictures in a chat's box, not sent yet (kept across redraws, not across reloads): key → [picture]
const attached = new Map();
// a chat whose pictures are on their way: key → what to show ('Sending picture 1 of 2…', an error)
const picturesSending = new Map();

/** the message box of a chat, once its panel is drawn again (the block list redraws late) */
function focusChat(key, tries = 20) {
  const area = document.querySelector(`[data-chat="${CSS.escape(key)}"] textarea`);
  if (area) area.focus();
  else if (tries > 0) window.setTimeout(() => focusChat(key, tries - 1), 50);
}

/** is this entry mine (the viewer's) */
const isMine = (e) => e.unsaved || ((e.reviewer || '') === me.name && roleOf(e) === me.role) || e.reviewer === 'you';

/**
 * A chat under a block, text section, the page or a QA note: its messages (newest at the bottom,
 * mine on the right), the message box, a Done tick. For comments the first message is the comment
 * itself; for QA notes the note is shown above, the chat holds the messages about it.
 */
function chatParts(item, kind) {
  const key = `${item}|${kind}`;
  const always = item === 'page';
  const entries = threadEntries(item, kind);
  const messages = entries.filter((e) => e.kind !== kind || (kind === 'comment' && e.value));
  const standing = messages.filter((e) => !isWithdrawn(e.value));
  const doneMark = savedOf(item, `done:${kind}`);
  // (a deleted QA note is done, whatever its tick said)
  const deletedNote = kind === 'note' && !!savedOf(item, 'note')?.value?.deleted;
  const done = deletedNote || (doneMark ? doneMark.value === true : threadState(entries.map((e, i) => ({ ...e, time: e.time || `9${i}` }))).done);
  const count = standing.length;
  const open = always || openChats.has(key);
  // (every chat's tick says Resolved: 2 Dec 2026)
  const doneWord = 'Resolved';
  const tick = el('input', { type: 'checkbox', class: 'rv-done', 'aria-label': doneWord });
  tick.checked = done;
  tick.disabled = deletedNote;
  tick.addEventListener('change', () => {
    saveRow(item, `done:${kind}`, tick.checked);
    threadHooks.redraw();
  });
  let toggleLabel = open ? 'Hide comment box' : 'Comment';
  if (count) toggleLabel = `${open ? 'Hide' : 'Show'} comments (${count})`;
  const head = el(
    'div',
    { class: 'rv-chat-head' },
    always ? el('span', { class: 'rv-meta' }, count ? `${count} message${count > 1 ? 's' : ''}` : '') : el('button', {
      type: 'button',
      class: 'rv-comment-toggle',
      'aria-expanded': String(open),
      onclick: () => {
        if (open) openChats.delete(key);
        else openChats.add(key);
        threadHooks.redraw();
        if (!open) focusChat(key);
      },
    }, toggleLabel),
    count ? el('label', { class: 'rv-done-label', title: 'This is dealt with (either side can tick it)' }, tick, ` ${doneWord}`) : null,
  );
  if (!open) return [head];
  const list = el('div', { class: 'rv-chat' });
  messages.forEach((r) => {
    const gone = isWithdrawn(r.value);
    const v = (typeof r.value === 'object' && r.value) || {};
    const isStatusRow = r.kind.startsWith('status:');
    // (a withdrawn message: folded away, kept whole since 30 Nov 2026; opened on this side only)
    const foldKey = `${item}|${r.kind}`;
    const shown = gone && unfolded.has(foldKey);
    const pics = Array.isArray(v.images) && v.images.length;
    const keptWords = gone && (v.text || v.reason || v.status || pics);
    let text = '';
    if (!gone) text = r.kind === kind ? r.value : (v.text || (isStatusRow && v.reason) || '');
    else if (shown) text = v.text || (isStatusRow && v.reason) || '';
    let statusOf = null;
    if (!gone || shown) statusOf = isStatusRow ? v : v.status;
    const status = statusOf && AOE_STATES[statusOf.state];
    const mine = isMine(r);
    // (its author may withdraw a message once it is saved: folded away for everyone, kept)
    const withdraw = mine && !gone && !r.kind.startsWith('status:') ? el('button', {
      type: 'button',
      class: 'rv-msg-withdraw',
      title: 'Withdraw this message: it is folded away for everyone (anyone can still open it)',
      onclick: async () => {
        const sure = await ask('Withdraw this message? It is folded away for everyone as "Message withdrawn", and no longer counts. Anyone can still open it to read it.', [['Withdraw', true, 'danger'], ['Keep it', false]]);
        // (the same value, withdrawn: compared as saved, so it goes as JSON first)
        if (sure) saveRow(item, r.kind, withdrawnOf(JSON.stringify(r.value)));
      },
    }, 'Withdraw') : null;
    const fold = gone ? el(
      'p',
      { class: 'rv-msg-text rv-msg-gone' },
      'Message withdrawn',
      keptWords ? el('button', {
        type: 'button',
        class: 'rv-fold',
        'aria-expanded': String(shown),
        title: shown ? 'Fold it away again (on your side only)' : 'Read it (on your side only: it stays withdrawn)',
        onclick: () => {
          if (shown) unfolded.delete(foldKey);
          else unfolded.add(foldKey);
          threadHooks.redraw();
        },
      }, shown ? 'Hide' : 'Show') : el('span', { class: 'rv-meta' }, ' (before 30 Nov: its text wasn\'t kept)'),
    ) : null;
    list.append(el(
      'div',
      { class: `rv-bubble${mine ? ' rv-mine' : ''}${roleOf(r) === 'aoe' ? ' rv-msg-aoe' : ''}${gone ? ' rv-msg-withdrawn' : ''}${shown ? ' rv-unfolded' : ''}` },
      el(
        'div',
        { class: 'rv-bubble-head' },
        el('span', { class: 'rv-msg-who' }, r.reviewer === 'you' ? (me.name || 'you') : (r.reviewer || 'someone'), roleOf(r) === 'aoe' ? el('span', { class: 'rv-badge' }, 'AOE') : null),
        el('span', { class: 'rv-meta' }, when(r.time), ' ', el('span', { class: 'rv-msg-state', 'data-sending': `${item}|${r.kind}` }), withdraw),
      ),
      status ? el('p', { class: `rv-aoe rv-aoe-${statusOf.state}` }, el('b', {}, `AOE: ${status}`), statusOf.release ? ` in ${statusOf.release}` : '') : null,
      fold,
      text ? el('p', { class: 'rv-msg-text' }, text) : null,
      (!gone || shown) && Array.isArray(v.images) && v.images.length ? picturesOf(v.images) : null,
    ));
  });
  if (!messages.length) list.append(el('p', { class: 'rv-chat-empty' }, kind === 'note' ? 'No messages about this note yet.' : 'No comments yet: write the first one below.'));
  // the message box: Send (Ctrl+Enter) saves it at once; the AOE team may add a status; what is
  // typed and not sent stays in this browser
  const area = el('textarea', { class: 'rv-reply', rows: '2', placeholder: 'Write a message… (Ctrl+Enter sends)' });
  area.value = typing.get(key);
  area.addEventListener('input', () => typing.set(key, area.value));
  const pick = me.role === 'aoe' ? el('select', { class: 'rv-reply-status', 'aria-label': 'Status' }, el('option', { value: '' }, 'no status'), ...Object.entries(AOE_STATES).map(([k, v]) => el('option', { value: k }, v))) : null;
  // pictures (a screenshot of what a page shows after a click): the Picture button, pasting into
  // the box, dropping onto it; they go with the next message
  const strip = el('div', { class: 'pv-attach', 'aria-label': 'Pictures to send' });
  const progress = el('span', { class: `pv-progress${/^(Sending|Making)/.test(picturesSending.get(key) || '') ? '' : ' pv-error'}`, 'aria-live': 'polite' }, picturesSending.get(key) || '');
  const drawStrip = () => strip.replaceChildren(...(attached.get(key) || []).map((pic, i) => el(
    'div',
    { class: 'pv-attach-item' },
    el('img', { src: pic.url, alt: `Picture ${i + 1} to send` }),
    el('button', {
      type: 'button',
      class: 'pv-attach-remove',
      title: 'Remove this picture',
      'aria-label': 'Remove this picture',
      onclick: () => {
        attached.set(key, (attached.get(key) || []).filter((x) => x !== pic));
        URL.revokeObjectURL(pic.url);
        drawStrip();
      },
    }, '×'),
  )));
  drawStrip();
  const addPictures = async (files) => {
    const room = MAX_PICTURES - (attached.get(key) || []).length;
    if (!files.length) return;
    if (room <= 0) {
      progress.textContent = `Up to ${MAX_PICTURES} pictures in one message.`;
      progress.className = 'pv-progress pv-error';
      return;
    }
    progress.textContent = 'Making the picture ready…';
    progress.className = 'pv-progress';
    try {
      const prepared = await Promise.all(files.slice(0, room).map(prepare));
      attached.set(key, [...(attached.get(key) || []), ...prepared]);
      progress.textContent = files.length > room ? `Up to ${MAX_PICTURES} pictures in one message: the others were left out.` : '';
    } catch (e) {
      progress.textContent = 'This picture could not be read.';
      progress.className = 'pv-progress pv-error';
    }
    drawStrip();
    area.focus();
  };
  area.addEventListener('paste', (e) => {
    const files = picturesIn(e.clipboardData?.files);
    if (!files.length) return;
    e.preventDefault();
    addPictures(files);
  });
  const file = el('input', {
    type: 'file', accept: PICTURE_TYPES.join(','), multiple: true, 'aria-label': 'Add a picture',
  });
  file.addEventListener('change', () => {
    addPictures(picturesIn(file.files));
    file.value = '';
  });
  const pickPicture = el('label', { class: 'rv-btn-light pv-pick', title: 'Attach a picture (or paste one into the message box, or drop it here)' }, file, clipIcon());
  const sendNow = (words, images, status) => {
    // (the first message on a block, section or the page is the comment itself: its pictures
    // follow it as the chat's next message)
    if (kind === 'comment' && !savedOf(item, 'comment')?.value) {
      saveRow(item, 'comment', words || 'Picture');
      if (images) addMessage(item, kind, { images });
    } else {
      const value = { text: words || undefined };
      if (images) value.images = images;
      if (status) value.status = status;
      addMessage(item, kind, value);
    }
    typing.set(key, '');
    openChats.add(key);
  };
  const send = async () => {
    const words = area.value.trim();
    const pics = attached.get(key) || [];
    if (picturesSending.has(key) && /^Sending/.test(picturesSending.get(key))) return;
    if (!words && !pick?.value && !pics.length) return;
    const status = pick?.value ? { state: pick.value } : undefined;
    if (!pics.length) {
      sendNow(words, null, status);
      area.value = '';
      focusChat(key);
      return;
    }
    // the pictures first (in parts), then the message that shows them
    const show = (text) => {
      picturesSending.set(key, text);
      document.querySelectorAll(`[data-chat="${CSS.escape(key)}"] .pv-progress`).forEach((x) => {
        x.textContent = text;
        x.className = `pv-progress${/^Sending/.test(text) ? '' : ' pv-error'}`;
      });
    };
    try {
      const images = [];
      await pics.reduce(async (before, pic, i) => {
        await before;
        show(`Sending picture ${i + 1} of ${pics.length}…`);
        // (with its small version for the chat; both kept in this browser: never downloaded here)
        const id = await upload(state.page, pic);
        const t = pic.thumb ? await upload(state.page, pic.thumb) : undefined;
        keepPicture(id, pic.blob);
        if (t) keepPicture(t, pic.thumb.blob);
        images.push({
          id, t, w: pic.w, h: pic.h,
        });
      }, Promise.resolve());
      picturesSending.delete(key);
      attached.delete(key);
      pics.forEach((pic) => URL.revokeObjectURL(pic.url));
      sendNow(words, images, status);
      document.querySelectorAll(`[data-chat="${CSS.escape(key)}"] textarea`).forEach((x) => { x.value = ''; });
      threadHooks.redraw();
      focusChat(key);
    } catch (e) {
      show(`${e.message} Nothing was sent: try Send again.`);
    }
  };
  area.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      send();
    }
  });
  const composer = el(
    'div',
    { class: 'rv-composer' },
    area,
    strip,
    el('div', { class: 'rv-reply-actions' }, pickPicture, pick, el('button', { type: 'button', class: 'rv-btn-light rv-primary', onclick: send }, 'Send'), progress),
  );
  composer.addEventListener('dragover', (e) => {
    if (![...(e.dataTransfer?.types || [])].includes('Files')) return;
    e.preventDefault();
    composer.classList.add('pv-drop');
  });
  composer.addEventListener('dragleave', (e) => {
    if (!composer.contains(e.relatedTarget)) composer.classList.remove('pv-drop');
  });
  composer.addEventListener('drop', (e) => {
    composer.classList.remove('pv-drop');
    const files = picturesIn(e.dataTransfer?.files);
    if (!files.length) return;
    e.preventDefault();
    addPictures(files);
  });
  return [head, el('div', { class: 'rv-chat-box', 'data-chat': key }, list, composer)];
}

/** the chat of a block, text section or the page (comments) */
function commentParts(item) {
  return chatParts(item, 'comment');
}

/** every chat shows its newest message (they scroll to the bottom) */
function settleChats() {
  window.requestAnimationFrame(() => document.querySelectorAll('.rv-chat').forEach((c) => {
    c.scrollTop = c.scrollHeight;
  }));
}

/* ---------- groups: "blocks like this" (groups.js, counts in groups.json) ---------- */

let GROUPS = {};
// the block list is drawn further down; the group buttons redraw it through this
const panelHooks = { list: () => {} };
const ownValue = (id, kind) => {
  const own = savedOf(id, kind);
  return own && own.value !== null && own.value !== undefined ? own.value : undefined;
};

/** a block follows its group again: its saved own choice is cleared, its draft dropped */
function clearOwn(id, kind) {
  const key = `${id}|${kind}`;
  if (saved.has(key) && saved.get(key).value !== null) saveRow(id, kind, null);
  else {
    drafts.delete(key);
    keepDrafts();
  }
}

/** the group line of a block: how many are like it, its group's choice, use / stop for all */
function groupParts(item, review, busy, li) {
  const info = item.group && GROUPS[item.group];
  if (!info || info.blocks < 2) return null;
  const chosen = savedOf(`group:${item.group}`, 'variant');
  const value = groupValue(item.group, 'variant');
  const mine = ownValue(item.id, 'variant');
  const others = () => review.list().filter((o) => o.group === item.group && o.id !== item.id);
  const setOthers = async (variant, width) => {
    await others().filter((o) => ownValue(o.id, 'variant') === undefined)
      .reduce((chain, o) => chain.then(() => review.set(o.id, {
        variant, width: o.widths.length ? width : undefined,
      })), Promise.resolve());
  };
  let text = `${info.blocks} blocks like this on ${info.pages} pages`;
  if (value !== undefined) {
    const by = chosen.unsaved ? 'unsaved' : `${chosen.reviewer || 'someone'} · ${when(chosen.time)}`;
    text = `All ${info.blocks} like this: ${label(value)} (${by})`;
    if (mine !== undefined && mine !== value) text += ' · this block is an exception';
  }
  const useAll = el('button', {
    type: 'button',
    class: 'rv-comment-toggle rv-group-btn',
    title: `${info.label}: every block like this on every page gets this design, unless it has its own choice`,
    onclick: async () => {
      busy(li, true);
      saveRow(`group:${item.group}`, 'variant', item.variant);
      if (item.widths.length) saveRow(`group:${item.group}`, 'width', item.width);
      clearOwn(item.id, 'variant');
      clearOwn(item.id, 'width');
      await setOthers(item.variant, item.width);
      busy(li, false);
      panelHooks.list();
    },
  }, 'Use this design for all');
  const stop = el('button', {
    type: 'button',
    class: 'rv-comment-toggle rv-group-btn',
    title: 'Blocks like this go back to their own design (blocks with their own choice keep it)',
    onclick: async () => {
      busy(li, true);
      saveRow(`group:${item.group}`, 'variant', null);
      saveRow(`group:${item.group}`, 'width', null);
      const back = [item, ...others()].filter((o) => ownValue(o.id, 'variant') === undefined);
      await back.reduce((chain, o) => chain.then(() => review.set(o.id, {
        variant: o.standard, width: o.widths.length ? o.standardWidth : undefined,
      })), Promise.resolve());
      busy(li, false);
      panelHooks.list();
    },
  }, 'Stop');
  const allSame = value !== undefined && value === item.variant && mine === undefined;
  return el(
    'div',
    { class: 'rv-group-row', title: info.label },
    el('span', { class: 'rv-meta' }, text),
    el('span', {}, allSame ? null : useAll, value !== undefined ? ' ' : null, value !== undefined ? stop : null),
  );
}

/** the group line of a text section: sections with the same standard text set */
function sectionGroupParts(sec, review, busy, li) {
  const info = GROUPS[sec.group];
  if (!info || info.blocks < 2) return null;
  const chosen = savedOf(`group:${sec.group}`, 'text');
  const value = groupValue(sec.group, 'text');
  const mine = ownValue(sec.id, 'text');
  const others = () => review.sections().filter((o) => o.group === sec.group && o.id !== sec.id);
  let text = `${info.blocks} sections like this on ${info.pages} pages`;
  if (value !== undefined) {
    const by = chosen.unsaved ? 'unsaved' : `${chosen.reviewer || 'someone'} · ${when(chosen.time)}`;
    text = `All ${info.blocks} like this: ${label(value, TEXT_LABELS)} (${by})`;
    if (mine !== undefined && mine !== value) text += ' · this section is an exception';
  }
  const useAll = el('button', {
    type: 'button',
    class: 'rv-comment-toggle rv-group-btn',
    title: `${info.label}: every section like this on every page gets this text style, unless it has its own choice`,
    onclick: () => {
      busy(li, true);
      saveRow(`group:${sec.group}`, 'text', sec.set);
      clearOwn(sec.id, 'text');
      others().filter((o) => ownValue(o.id, 'text') === undefined).forEach((o) => review.setTextSet(o.id, sec.set));
      busy(li, false);
      panelHooks.list();
    },
  }, 'Use this text style for all');
  const stop = el('button', {
    type: 'button',
    class: 'rv-comment-toggle rv-group-btn',
    title: 'Sections like this go back to their own text style (sections with their own choice keep it)',
    onclick: () => {
      saveRow(`group:${sec.group}`, 'text', null);
      [sec, ...others()].filter((o) => ownValue(o.id, 'text') === undefined)
        .forEach((o) => review.setTextSet(o.id, o.standard));
      panelHooks.list();
    },
  }, 'Stop');
  const allSame = value !== undefined && value === sec.set && mine === undefined;
  return el(
    'div',
    { class: 'rv-group-row', title: info.label },
    el('span', { class: 'rv-meta' }, text),
    el('span', {}, allSame ? null : useAll, value !== undefined ? ' ' : null, value !== undefined ? stop : null),
  );
}

/** a section with text of its own: its text style (instant), background, group, comment */
function textRow(sec, review) {
  const changed = sec.set !== sec.standard || sec.background !== sec.standardBackground;
  const busy = (row, on) => row.classList.toggle('rv-busy', on);
  const li = el('li', {
    class: `rv-item rv-text-item${changed ? ' rv-changed' : ''}`,
    onmouseenter: () => review.highlightSection(sec.id, true),
    onmouseleave: () => review.highlightSection(sec.id, false),
  });
  li.append(el(
    'div',
    { class: 'rv-item-head' },
    el('button', {
      type: 'button', class: 'rv-name', title: sec.snippet, onclick: () => review.revealSection(sec.id),
    }, 'Text'),
    el('span', { class: 'rv-flags' }, changed ? 'changed' : '', sec.hidden ? ' hidden' : ''),
  ));
  li.append(el('div', { class: 'rv-snippet' }, `“${sec.snippet}…”`));
  const sets = review.textSets;
  const cycle = (dir) => {
    const i = sets.indexOf(sec.set);
    const next = sets[(i + dir + sets.length) % sets.length];
    if (review.setTextSet(sec.id, next)) {
      keepChoice(sec.id, { text: next });
      panelHooks.list();
    }
  };
  const controls = el('div', { class: 'rv-controls' }, el(
    'div',
    { class: 'rv-cycle' },
    el('button', {
      type: 'button', class: 'rv-step', 'aria-label': 'Previous text style', onclick: () => cycle(-1),
    }, '‹'),
    el('span', { class: 'rv-current' }, label(sec.set, TEXT_LABELS), el('small', {}, ` ${sets.indexOf(sec.set) + 1}/${sets.length}`)),
    el('button', {
      type: 'button', class: 'rv-step', 'aria-label': 'Next text style', onclick: () => cycle(1),
    }, '›'),
  ));
  if (!sec.hasBlocks) {
    const bg = el('select', {
      onchange: (e) => {
        if (review.setSectionBackground(sec.id, e.target.value)) {
          keepChoice(sec.id, { background: e.target.value });
          panelHooks.list();
        }
      },
    }, ...review.backgrounds.map((v) => el('option', { value: v }, label(v, BG_LABELS))));
    bg.value = sec.background;
    controls.append(bg);
  }
  li.append(controls);
  const group = sectionGroupParts(sec, review, busy, li);
  if (group) li.append(group);
  li.append(...commentParts(sec.id, 'Comment on this text (e.g. none of the text styles fit, because …)'));
  return li;
}

function blockRow(item, review) {
  const changed = item.variant !== item.standard || item.width !== item.standardWidth
    || item.background !== item.standardBackground;
  const busy = (li, on) => li.classList.toggle('rv-busy', on);
  const li = el('li', {
    class: `rv-item${changed ? ' rv-changed' : ''}`,
    onmouseenter: () => review.highlight(item.id, true),
    onmouseleave: () => review.highlight(item.id, false),
  });
  const head = el(
    'div',
    { class: 'rv-item-head' },
    el('button', {
      type: 'button', class: 'rv-name', title: 'Scroll to this block', onclick: () => review.reveal(item.id),
    }, NAMES[item.name] || item.name),
    el('span', { class: 'rv-flags' }, changed ? 'changed' : '', item.hidden ? ' hidden' : ''),
  );
  li.append(head);
  const controls = el('div', { class: 'rv-controls' });
  if (item.list.length > 1) {
    const cycle = async (dir) => {
      const i = item.list.indexOf(item.variant);
      const next = item.list[(i + dir + item.list.length) % item.list.length];
      busy(li, true);
      if (await review.set(item.id, { variant: next })) {
        keepChoice(item.id, { variant: next });
        panelHooks.list();
      }
      busy(li, false);
    };
    controls.append(el(
      'div',
      { class: 'rv-cycle' },
      el('button', {
        type: 'button', class: 'rv-step', 'aria-label': 'Previous variant', onclick: () => cycle(-1),
      }, '‹'),
      el('span', { class: 'rv-current' }, label(item.variant), el('small', {}, ` ${item.list.indexOf(item.variant) + 1}/${item.list.length}`)),
      el('button', {
        type: 'button', class: 'rv-step', 'aria-label': 'Next variant', onclick: () => cycle(1),
      }, '›'),
    ));
  } else {
    controls.append(el('span', { class: 'rv-current rv-only' }, item.list.length ? label(item.variant) : 'one design'));
  }
  const select = (values, current, labels, onchange) => {
    const s = el('select', { onchange: (e) => onchange(e.target.value) }, ...values.map((v) => el('option', { value: v }, label(v, labels))));
    s.value = current;
    return s;
  };
  if (item.widths.length) {
    controls.append(select(item.widths, item.width, WIDTH_LABELS, async (width) => {
      busy(li, true);
      if (await review.set(item.id, { width })) {
        keepChoice(item.id, { width });
        panelHooks.list();
      }
      busy(li, false);
    }));
  }
  controls.append(select(review.backgrounds, item.background, BG_LABELS, (background) => {
    if (review.setBackground(item.id, background)) {
      keepChoice(item.id, { background });
      panelHooks.list();
    }
  }));
  li.append(controls);
  const group = groupParts(item, review, busy, li);
  if (group) li.append(group);
  li.append(...commentParts(item.id, 'Comment on this block (e.g. none of these fit, because …)'));
  return li;
}

/* ---------- QA notes: the list and the editor ---------- */

const WIDTH_NAMES = Object.fromEntries(REVIEW.widths.map((w) => [w.vp, w.label.toLowerCase()]));
const noteId = () => (window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`);

/**
 * the page's notes from its saved state (the latest row of each note), deleted ones too (marked:
 * they keep their number, notes.js); a note's words: its chat's first message (older notes: their
 * own text)
 */
function savedNotes() {
  const keys = new Set([...saved.keys(), ...drafts.keys()].filter((k) => k.endsWith('|note')));
  return [...keys].map((k) => savedOf(...splitKey(k)))
    .filter((e) => e && e.value)
    .map((e) => {
      // (a note is resolved when its thread is ticked Done; before Done marks: its own status)
      const mark = savedOf(`note:${e.value.id}`, 'done:note');
      const words = firstText(threadEntries(`note:${e.value.id}`, 'note').map((x, i) => ({ ...x, time: x.time || `9${i}` })));
      // (a deleted note: done; folded away unless opened on this side)
      let status = mark ? (mark.value === true && 'resolved') || 'open' : e.value.status;
      if (e.value.deleted) status = 'resolved';
      return {
        ...e.value, words, status, reviewer: e.reviewer, time: e.time, unsaved: !!e.unsaved, shown: !!e.value.deleted && unfolded.has(`note:${e.value.id}|note`),
      };
    });
}

function saveNote(note) {
  saveRow(`note:${note.id}`, 'note', {
    id: note.id,
    created: note.created,
    vp: note.vp,
    cat: note.cat,
    // (older notes keep their own text; new ones have none: the chat's first message)
    ...(note.text ? { text: note.text } : {}),
    status: note.status,
    anchor: note.anchor,
    at: note.at,
    // (on the source: its screenshot)
    ...(note.side === 'src' ? { side: 'src', shot: note.shot } : {}),
    // (made on Live or Render, 16 Dec 2026: still the screenshot's note, at its place)
    ...(note.side === 'src' && LIVE_VIEWS.includes(note.view) ? { view: note.view } : {}),
    // (an area, 30 Nov 2026: its box, and whether it spanned both sides)
    ...(note.box ? { box: note.box } : {}),
    ...(note.span ? { span: true } : {}),
    // (and the other side's part, 1 Dec 2026: drawn there too)
    ...(note.part ? { part: note.part } : {}),
    deleted: !!note.deleted,
  });
  notes.setNotes(savedNotes());
  noteHooks.render();
}

function closeEditor() {
  const box = $('.rv-note-editor');
  box.hidden = true;
  box.replaceChildren();
  notes.clearDraft();
}

function openEditor(note) {
  const box = $('.rv-note-editor');
  const cat = el('select', { 'aria-label': 'Category' }, ...Object.entries(CATEGORIES).map(([k, v]) => el('option', { value: k }, v)));
  cat.value = note.cat || 'text';
  const isNew = !note.id;
  // a new note: what it is about is the first message of its chat (no subject of its own); an
  // existing note: its category, or delete it (folded away for everyone, its chat kept: anyone
  // can open it; it counts as done)
  const text = isNew ? el('textarea', { rows: '4', placeholder: 'What is wrong or should change here? (the first message of this note\'s subject)' }) : null;
  // (a new area's picture: shown while it is made, sent with the first message)
  const pic = isNew && note.box && notePic?.created === note.created ? notePic : null;
  const picBox = pic ? el('div', { class: 'rv-note-pic' }, el('span', { class: 'rv-meta' }, 'Making the picture of the area…')) : null;
  let picUrl = '';
  if (pic) {
    pic.promise.then((got) => {
      if (!picBox.isConnected) return;
      if (!got) {
        picBox.replaceChildren(el('span', { class: 'rv-meta' }, 'The picture of the area couldn\'t be made: the note is saved without it (paste a screenshot into its chat if it helps).'));
        return;
      }
      picUrl = URL.createObjectURL(got.blob);
      picBox.replaceChildren(
        el('img', { src: picUrl, alt: 'The area, as it looks now' }),
        el('span', { class: 'rv-meta' }, `The area as it looks now${note.span ? ' (both sides)' : ''}: it goes with the first message${got.failed.length ? `; not drawn: ${got.failed.join('; ')}` : ''}.`),
      );
    });
  }
  const send = async (button, id) => {
    let images;
    const got = pic ? await pic.promise : null;
    if (got) {
      button.textContent = 'Sending the picture…';
      try {
        const ready2 = await prepare(got.blob);
        const pid = await upload(state.page, ready2);
        const t = ready2.thumb ? await upload(state.page, ready2.thumb) : undefined;
        keepPicture(pid, ready2.blob);
        if (t) keepPicture(t, ready2.thumb.blob);
        images = [{
          id: pid, t, w: ready2.w, h: ready2.h,
        }];
      } catch (e) {
        ask(`The note is saved, its picture could not be sent (${e.message}). Paste a screenshot into its chat if it helps.`, [['OK', false, 'primary']]);
      }
    }
    addMessage(`note:${id}`, 'note', { text: text.value.trim(), ...(images ? { images } : {}) });
  };
  box.replaceChildren(
    el('div', { class: 'rv-note-editor-head' }, isNew ? 'New QA note' : `QA note ${notes.list().find((n) => n.id === note.id)?.n || ''}`, el('span', { class: 'rv-meta' }, ` ${WIDTH_NAMES[note.vp] || note.vp}${note.side === 'src' ? `, on the source ${{ real: '(made on Live)', live: '(made on Render)' }[note.view] || 'screenshot'}` : ''}`)),
    cat,
    picBox,
    text,
    el(
      'div',
      { class: 'rv-note-actions' },
      el('button', {
        type: 'button',
        class: 'rv-btn-light rv-primary',
        onclick: async (e) => {
          if (isNew && !text.value.trim()) {
            text.focus();
            return;
          }
          const button = e.currentTarget;
          if (button.disabled) return;
          button.disabled = true;
          const id = note.id || noteId();
          // (the note's chat starts with its first message, with the area's picture)
          if (isNew) {
            if (pic) button.textContent = 'Waiting for the picture…';
            await send(button, id);
            saveNote({ ...note, id, cat: cat.value });
            openChats.add(`note:${id}|note`);
          } else saveNote({ ...note, id, cat: cat.value });
          if (picUrl) URL.revokeObjectURL(picUrl);
          notePic = null;
          closeEditor();
          // (a new note saved: note mode ends, + Add QA note again for the next one; 1 Dec 2026)
          if (isNew) noteHooks.modeOff();
        },
      }, isNew ? 'Add note' : 'Save'),
      el('button', {
        type: 'button',
        class: 'rv-btn-light',
        onclick: () => {
          if (picUrl) URL.revokeObjectURL(picUrl);
          notePic = null;
          closeEditor();
          // (note mode ends here too: + Add QA note again for a note)
          noteHooks.modeOff();
        },
      }, 'Cancel'),
      isNew ? null : el('button', {
        type: 'button',
        class: 'rv-btn-light rv-danger',
        onclick: async () => {
          const sure = await ask('Withdraw this QA note? It is folded away for everyone and counts as done; its chat is kept, and anyone can still open it.', [['Withdraw', true, 'danger'], ['Keep it', false]]);
          if (!sure) return;
          saveNote({ ...note, deleted: true });
          closeEditor();
        },
      }, 'Withdraw QA note'),
    ),
  );
  box.hidden = false;
  (text || cat).focus();
}

function renderNotes() {
  const list = $('.rv-notes');
  const all = notes.list();
  $('.rv-notes-count').textContent = all.length ? `(${all.filter((n) => n.status !== 'resolved').length} open)` : '';
  // (a deleted note: one folded line, opened on this side only)
  const folded = (n) => {
    const key = `note:${n.id}|note`;
    const open = unfolded.has(key);
    return el(
      'div',
      { class: 'rv-note-fold' },
      el('span', { class: 'rv-note-n' }, n.n),
      el('span', { class: 'rv-meta' }, `QA note withdrawn by ${n.reviewer === 'you' ? (me.name || 'you') : (n.reviewer || 'someone')} · ${when(n.time)}`),
      el('button', {
        type: 'button',
        class: 'rv-fold',
        'aria-expanded': String(open),
        title: open ? 'Fold it away again (on your side only)' : 'Show the note, its pin and its chat (on your side only: it stays withdrawn)',
        onclick: () => {
          if (open) unfolded.delete(key);
          else unfolded.add(key);
          notes.setNotes(savedNotes());
          noteHooks.render();
        },
      }, open ? 'Hide' : 'Show'),
    );
  };
  // (newest first, 1 Dec 2026: each note keeps its number, so the highest is on top)
  list.replaceChildren(...[...all].reverse().map((n) => (n.deleted && !n.shown ? el('li', { class: 'rv-note rv-note-deleted', 'data-note': n.id }, folded(n)) : el(
    'li',
    { class: `rv-note${n.status === 'resolved' ? ' rv-note-resolved' : ''}${n.deleted ? ' rv-note-deleted' : ''}`, 'data-note': n.id },
    n.deleted ? folded(n) : null,
    el('button', {
      type: 'button',
      class: 'rv-note-main',
      title: (n.side === 'src' && 'On the source screenshot: shows it, at its width, and the pin')
        || (n.vp === state.vp ? 'Show on the page' : `Found at ${WIDTH_NAMES[n.vp]} width: switches to it and shows the pin`),
      onclick: () => {
        // (a second click on the selected note takes the selection off)
        if (n.vp === state.vp || n.side === 'src' || notes.selected === n.id) {
          noteHooks.select(n.id);
          return;
        }
        // a note from the other width: switch to it, then show the pin once the page reflowed
        document.querySelector(`[data-vp="${n.vp}"]`)?.click();
        window.setTimeout(() => noteHooks.select(n.id), 900);
      },
    }, el('span', { class: 'rv-note-n' }, n.n), el('span', { class: 'rv-note-text' }, `${CATEGORIES[n.cat] || ''}${n.words ? ` · ${n.words}` : ''}`)),
    el(
      'div',
      { class: 'rv-item-foot' },
      el('span', { class: 'rv-meta' }, n.side === 'src' ? el('b', { class: 'rv-note-side' }, 'On the source · ') : '', `${WIDTH_NAMES[n.vp] || n.vp} · ${n.reviewer === 'you' ? (me.name || 'you') : (n.reviewer || 'someone')} · ${when(n.time)}`),
      n.deleted ? null : el('button', { type: 'button', class: 'rv-comment-toggle', onclick: () => openEditor(n) }, 'Edit'),
    ),
    ...chatParts(`note:${n.id}`, 'note'),
  ))));
  settleChats();
  if (!all.length) list.append(el('li', { class: 'rv-none' }, 'No QA notes yet. "Add QA note" (or N), then click the spot on the page.'));
}

/**
 * before a QA note on the source screenshot (30 Nov 2026): a new note goes on the newest screenshot
 * (an older one shown is replaced by it), once it is known to show the live page: the backend
 * checks (the daily check's steps for this page) and takes a new screenshot for a confirmed
 * change. Since 1 Dec 2026 the check starts in the background a few seconds after a page opens,
 * unless the page was checked in the last hour (its history says when, for anyone's check), without
 * a word (a new screenshot is shown at once, and said when the screenshot is in view); a
 * card over the screenshot only when a note is started while it still runs. Until it is done no
 * note goes on the screenshot (notes on the migrated page can be placed). The backend checks a
 * page at most once every 10 minutes (else it answers with the last outcome).
 */
// (the check of the page open: running, or its outcome and when it came)
const srcCheck = {
  page: '', running: false, result: null, at: 0, fresh: false,
};
// (an outcome good for the notes of this long, from when the page was checked: no new check
// before; then a note's start checks again)
const CHECK_VALID_MS = 60 * 60 * 1000;
// (when a check was done: its end, else its start)
const checkedAt = (c) => Date.parse(c?.done || c?.at || '') || 0;
// (the page open this long before its background check starts: not for pages flipped past)
const CHECK_AFTER_MS = 4000;
const checkDay = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
function sourceCheckSay(text, kind, more = '') {
  let card = panes.src.querySelector('.rv-src-check');
  if (!card) {
    card = el('div', { class: 'rv-src-check', role: 'status', title: 'Click to close' });
    card.addEventListener('click', () => {
      if (!card.classList.contains('rv-src-check-busy')) card.hidden = true;
    });
    panes.src.append(card);
  }
  window.clearTimeout(card.hideTimer);
  card.className = `rv-src-check rv-src-check-${kind}`;
  card.replaceChildren(...[
    kind === 'busy' ? el('span', { class: 'rv-src-check-spin', 'aria-hidden': 'true' }) : null,
    el('span', { class: 'rv-src-check-text' }, el('b', {}, text), more ? el('small', {}, more) : null),
  ].filter(Boolean));
  card.hidden = !text;
  card.title = kind === 'busy' ? '' : 'Click to close';
  panes.src.classList.toggle('rv-src-checking', kind === 'busy');
  if (kind === 'ok') card.hideTimer = window.setTimeout(() => { card.hidden = true; }, 8000);
}
/** a click on the screenshot while it is checked: the card says why nothing happened */
function sourceCheckFlash() {
  const card = panes.src.querySelector('.rv-src-check');
  if (!card) return;
  card.classList.remove('rv-src-check-flash');
  // (restarted: the animation runs again on every click)
  window.requestAnimationFrame(() => card.classList.add('rv-src-check-flash'));
}
checkHooks.busy = () => srcCheck.page === state.page && srcCheck.running;
checkHooks.flash = sourceCheckFlash;
const adding = () => $('[data-action="note"]')?.getAttribute('aria-pressed') === 'true';
const newestShot = () => shots.data.versions[shots.data.versions.length - 1];

/** the card for a check that ended while a note was being started (the note waited for it) */
function sayCheckOutcome() {
  const { result, fresh, earlier } = srcCheck;
  const newest = newestShot();
  if (!result || result.state === 'failed') {
    sourceCheckSay(`The live page couldn't be checked just now: this screenshot is from ${checkDay(newest.captured)}.`, 'warn', 'You can place the note; if the live page shows something this screenshot doesn\'t, say so in the note.');
  } else if (fresh) {
    sourceCheckSay(`The live ${SOURCE_NAME} page has changed since the last screenshot: this is a new one, taken now.`, 'new', 'Place the note on it.');
  } else {
    sourceCheckSay(`${earlier ? `Checked at ${checkDay(result.done || result.at)}` : 'Checked now'}: this screenshot matches the live ${SOURCE_NAME} page.`, 'ok', 'Place the note.');
  }
}

/** the backend's check of the page's source: started, followed to its end; → the outcome or null */
async function runSourceCheck(page) {
  Object.assign(srcCheck, {
    page, running: true, result: null, at: 0, fresh: false, earlier: false,
  });
  const { data } = shots;
  const finish = async (result, { earlier = false, now = null } = {}) => {
    if (srcCheck.page !== page) return;
    // (a new screenshot: into the history; shown at once unless an older one was chosen)
    const fresh = !!(now && result?.result === 'changed' && result.shot && now.versions.length > data.versions.length);
    if (now && state.page === page) {
      shots.data = now;
      shotHooks.box();
      if (fresh && !shots.chosen) await shotHooks.reload();
    }
    Object.assign(srcCheck, {
      running: false, result, at: earlier ? checkedAt(result) : Date.now(), fresh, earlier,
    });
    if (state.page !== page) return;
    // (a note waited for it: the outcome; else only a new screenshot in view is said)
    if (adding()) sayCheckOutcome();
    else if (fresh && state.cmp === 'src' && !shots.chosen) {
      sourceCheckSay(`The live ${SOURCE_NAME} page has changed since the last screenshot: this is a new one, taken now.`, 'new');
    }
  };
  const r = await checkSource(page);
  if (r.error || !r.check) {
    await finish(null);
    return;
  }
  if (r.check.state !== 'running') {
    // (checked a few minutes ago: that outcome, the screenshot shown already the newest)
    await finish(r.check, { earlier: true });
    return;
  }
  // (a check takes ~40 seconds, two or three minutes when a new screenshot is taken)
  const since = r.check.at;
  const look = async (tries) => {
    if (state.page !== page) {
      // (another page: left to the backend; this page is checked again when it opens)
      if (srcCheck.page === page) Object.assign(srcCheck, { page: '', running: false });
      return;
    }
    const now = await loadShots(page);
    const c = now?.check;
    if (c && c.at >= since && c.state !== 'running') {
      await finish(c, { now });
      return;
    }
    if (tries <= 0) {
      await finish(null);
      return;
    }
    window.setTimeout(() => look(tries - 1), 5000);
  };
  window.setTimeout(() => look(48), 5000);
}

/** a page just opened: its check in the background, once it has stayed open a few seconds */
function backgroundCheck(page) {
  if (!REVIEW.compare.includes('src')) return;
  window.setTimeout(async () => {
    if (state.page !== page || document.hidden) return;
    const recent = Date.now() - srcCheck.at < CHECK_VALID_MS;
    if (srcCheck.page === page && (srcCheck.running || recent)) return;
    const data = await shotHooks.history();
    if (state.page !== page || !data?.versions.length) return;
    // (checked in the last hour, by anyone: that outcome, no new check)
    const last = data.check;
    if (last?.state === 'done' && Date.now() - checkedAt(last) < CHECK_VALID_MS) {
      Object.assign(srcCheck, {
        page, running: false, result: last, at: checkedAt(last), fresh: false, earlier: true,
      });
      return;
    }
    runSourceCheck(page);
  }, CHECK_AFTER_MS);
}

/** a note is started: on the newest screenshot, the card only while the check still runs */
async function checkSourceNow() {
  const { page } = state;
  if (!REVIEW.compare.includes('src') || state.cmp !== 'src' || !shots.data?.versions.length) return;
  // (a new note goes on the newest screenshot, not on an older one chosen in the screenshot list)
  if (shots.chosen && shots.chosen !== newestShot().id) {
    shots.chosen = null;
    shotHooks.box();
    await shotHooks.reload();
  }
  const say = () => sourceCheckSay(`Checking the live ${SOURCE_NAME} page against this screenshot (${checkDay(newestShot().captured)})…`, 'busy', 'Notes go on the screenshot once this is done (usually under a minute); a note on the migrated page can be placed now.');
  if (srcCheck.page === page && srcCheck.running) {
    say();
    return;
  }
  // (checked since the page opened, and not too long ago: nothing to wait for, nothing to say)
  const known = srcCheck.page === page && srcCheck.result && srcCheck.result.state !== 'failed';
  if (known && Date.now() - srcCheck.at < CHECK_VALID_MS) return;
  say();
  runSourceCheck(page);
}

/* ---------- QA notes as areas (30 Nov 2026) ---------- */
// In note mode a layer over the pages takes the drag: the area to note (a click: a small one
// around the spot). Where the drag starts gives the note's side and its anchor; the picture of the
// whole area (both sides when it spans them: note-picture.js) goes with the note's first message,
// so the note keeps how the area looked, whatever the pages do later.
const areaLayer = el('div', { class: 'rv-area-layer', hidden: '' });
const areaDraw = el('div', { class: 'rv-area-draw', hidden: '' });
areaLayer.append(areaDraw);
// (a click without a drag: an area this size around the spot, in the page's px)
const SMALL_AREA = { w: 240, h: 140 };
let dragFrom = null;

const paneShown = (pane) => !pane.classList.contains('rv-hidden') && !pane.classList.contains('rv-off');
const overlap = (a, b) => {
  const left = Math.max(a.left, b.left);
  const top = Math.max(a.top, b.top);
  const right = Math.min(a.right, b.right);
  const bottom = Math.min(a.bottom, b.bottom);
  return right > left && bottom > top ? {
    left, top, right, bottom, width: right - left, height: bottom - top,
  } : null;
};
const within = (r, x, y) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;

/** the sides a note can go on now (the migrated page, the screenshot), with what shows of each */
function noteSides() {
  const out = [];
  if (ready.std && frames.std && paneShown(panes.std)) {
    const origin = frames.std.getBoundingClientRect();
    out.push({
      key: 'std',
      origin,
      rect: overlap(origin, panes.std.getBoundingClientRect()),
      scale: origin.width / (frames.std.offsetWidth || 1),
    });
  }
  // (16 Dec 2026: on Live and Render too, in their page's px: the screenshot's notes)
  const view = state.cmp;
  // (a page without a screenshot yet too: its notes there are Live's / Render's only)
  if (LIVE_VIEWS.includes(view) && notable(view) && ready[view] && paneShown(panes[view])) {
    const f = frames[view];
    const origin = f.getBoundingClientRect();
    out.push({
      key: 'src',
      view,
      origin,
      page: overlayOf(view).page,
      rect: overlap(origin, panes[view].getBoundingClientRect()),
      scale: origin.width / (f.offsetWidth || 1),
    });
  }
  const page = panes.src.querySelector('.rv-src-page');
  if (state.cmp === 'src' && ready.src && snapshot && page && paneShown(panes.src)) {
    const origin = page.getBoundingClientRect();
    out.push({
      key: 'src',
      origin,
      page,
      rect: overlap(origin, panes.src.getBoundingClientRect()),
      scale: origin.width / (page.offsetWidth || 1),
    });
  }
  return out.filter((s) => s.rect);
}

/** the side under a point (Overlay mode: the one drawn the more visibly) */
function sideAt(sides, x, y) {
  const hit = sides.filter((s) => within(s.rect, x, y));
  if (hit.length < 2) return hit[0] || null;
  return hit.find((s) => s.key === (state.opacity >= 50 ? 'src' : 'std')) || hit[0];
}

/** a point on screen → the side's px (the page's, with its scroll; the screenshot's) */
function sidePoint(side, x, y) {
  const cx = (x - side.origin.left) / side.scale;
  const cy = (y - side.origin.top) / side.scale;
  if (side.key === 'std') {
    const fw = frames.std.contentWindow;
    const at = { x: Math.round(cx + fw.scrollX), y: Math.round(cy + fw.scrollY) };
    return { client: { x: cx, y: cy }, at };
  }
  // (Live and Render: their page's px, with its scroll)
  if (side.view) {
    const w = win(side.view);
    return { at: { x: Math.round(cx + (w?.scrollX || 0)), y: Math.round(cy + (w?.scrollY || 0)) } };
  }
  return { at: { x: Math.round(cx), y: Math.round(cy) } };
}

// (a tile asked for again for its pixels: not the copy the screenshot shows, kept without leave)
const forPicture = (url) => `${url}${url.includes('?') ? '&' : '?'}for=picture`;

/** what the picture of an area is made of: each side's part, where it goes */
function pictureParts(sel, sides, first, capture = null) {
  const k = first.scale;
  const parts = sides.map((s) => {
    const i = overlap(sel, s.rect);
    if (!i) return null;
    const tl = sidePoint(s, i.left, i.top).at;
    const part = {
      x: tl.x,
      y: tl.y,
      w: Math.round(i.width / s.scale),
      h: Math.round(i.height / s.scale),
      dx: Math.round((i.left - sel.left) / k),
      dy: Math.round((i.top - sel.top) / k),
    };
    if (s.key === 'std') return { ...part, kind: 'doc', doc: frames.std.contentDocument };
    // (Render: its copy's document; Live: the window's capture, cut where it is on screen)
    if (s.view === 'live') return { ...part, kind: 'doc', doc: frames.live.contentDocument };
    if (s.view === 'real') {
      return {
        ...part, kind: 'screen', capture, rect: i, viewport: window.innerWidth,
      };
    }
    const tiles = [...s.page.querySelectorAll(':scope > img')].map((img) => ({
      url: forPicture(img.getAttribute('src')),
      y: parseFloat(img.style.top) || 0,
      h: Number(img.getAttribute('height')) || img.naturalHeight,
    }));
    return {
      ...part, kind: 'tiles', tiles, width: s.page.offsetWidth,
    };
  }).filter(Boolean);
  return { size: { w: sel.width / k, h: sel.height / k }, parts };
}

function drawArea(x, y) {
  const l = areaLayer.getBoundingClientRect();
  const left = Math.min(x, dragFrom.x);
  const top = Math.min(y, dragFrom.y);
  Object.assign(areaDraw.style, {
    left: `${left - l.left}px`,
    top: `${top - l.top}px`,
    width: `${Math.abs(x - dragFrom.x)}px`,
    height: `${Math.abs(y - dragFrom.y)}px`,
  });
  areaDraw.hidden = false;
}

/**
 * the window as it is on screen now (Live notes' pictures, 16 Dec 2026): asked of the review
 * extension (0.5+, tool.js), with the tool's own outlines, labels and the area's frame out of the
 * way for that moment → a promise of the picture (a data URL)
 */
let captureCount = 0;
function captureWindow() {
  return new Promise((resolve, reject) => {
    captureCount += 1;
    const id = `capture-${Date.now()}-${captureCount}`;
    stage.classList.add('rv-capturing');
    let timer = 0;
    let heard = null;
    const done = (fn, v) => {
      window.removeEventListener('message', heard);
      window.clearTimeout(timer);
      stage.classList.remove('rv-capturing');
      fn(v);
    };
    heard = (e) => {
      if (e.source !== window || e.data?.reviewCapture !== 'result' || e.data.id !== id) return;
      if (e.data.url) done(resolve, e.data.url);
      else done(reject, new Error(e.data.error || 'the window could not be captured'));
    };
    window.addEventListener('message', heard);
    const silent = () => done(reject, new Error('the review extension did not answer'));
    timer = window.setTimeout(silent, 8000);
    // (two frames: what was hidden is gone from the screen first)
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
      window.postMessage({ reviewCapture: 'request', id }, window.location.origin);
    }));
  });
}

/** the area marked: the note placed (side and anchor: where the drag began), its picture made */
function placeArea(x, y) {
  const { side, sides } = dragFrom;
  areaDraw.hidden = true;
  const st = stage.getBoundingClientRect();
  const moved = Math.abs(x - dragFrom.x) > 6 || Math.abs(y - dragFrom.y) > 6;
  // (a click: a small area around the spot; the spot is its anchor)
  const half = { w: (SMALL_AREA.w * side.scale) / 2, h: (SMALL_AREA.h * side.scale) / 2 };
  const raw = moved ? {
    left: Math.min(x, dragFrom.x),
    top: Math.min(y, dragFrom.y),
    right: Math.max(x, dragFrom.x),
    bottom: Math.max(y, dragFrom.y),
  } : {
    left: dragFrom.x - half.w,
    top: dragFrom.y - half.h,
    right: dragFrom.x + half.w,
    bottom: dragFrom.y + half.h,
  };
  const sel = overlap(raw, st);
  if (!sel) return;
  const touched = sides.filter((s) => overlap(sel, s.rect));
  // (not on the screenshot while it is checked against the live page)
  if (touched.some((s) => s.key === 'src') && checkHooks.busy()) {
    checkHooks.flash();
    return;
  }
  const p = sidePoint(side, dragFrom.x, dragFrom.y);
  const tl = sidePoint(side, sel.left, sel.top).at;
  const box = {
    x: tl.x, y: tl.y, w: Math.round(sel.width / side.scale), h: Math.round(sel.height / side.scale),
  };
  // (the picture first: the note's editor opens as the note is placed, and shows it; on Live the
  // window is captured at once, before anything else is drawn over it)
  const created = new Date().toISOString();
  const capture = touched.some((s) => s.view === 'real') ? captureWindow() : null;
  capture?.catch(() => null);
  const picture = notePicture(pictureParts(sel, sides, side, capture)).catch(() => null);
  notePic = { created, promise: picture };
  // (across both sides: the other side's part, in its own px, so it is outlined there too)
  const other = touched.find((s) => s.key !== side.key);
  let part = null;
  if (other) {
    const i = overlap(sel, other.rect);
    const corner = sidePoint(other, i.left, i.top);
    part = {
      side: other.key,
      at: corner.at,
      // (on the migrated page: a point just inside the corner, for the text it is tied to)
      client: other.key === 'std' ? sidePoint(other, i.left + 4, i.top + 4).client : null,
      box: {
        x: corner.at.x,
        y: corner.at.y,
        w: Math.round(i.width / other.scale),
        h: Math.round(i.height / other.scale),
      },
    };
  }
  const draft = notes.placeArea({
    side: side.key, client: p.client, at: p.at, box, span: touched.length > 1, part, created,
  });
  if (!draft) notePic = null;
  // (where it was made: Live or Render, for the list and the editor)
  else if (side.view) draft.view = side.view;
}

areaLayer.addEventListener('pointerdown', (e) => {
  if (!notes.adding || e.button !== 0) return;
  const sides = noteSides();
  const side = sideAt(sides, e.clientX, e.clientY);
  if (!side) return;
  if (side.key === 'src' && checkHooks.busy()) {
    checkHooks.flash();
    return;
  }
  e.preventDefault();
  areaLayer.setPointerCapture(e.pointerId);
  dragFrom = {
    x: e.clientX, y: e.clientY, side, sides,
  };
});
areaLayer.addEventListener('pointermove', (e) => {
  if (dragFrom) drawArea(e.clientX, e.clientY);
});
areaLayer.addEventListener('pointerup', (e) => {
  if (!dragFrom) return;
  placeArea(e.clientX, e.clientY);
  dragFrom = null;
});
areaLayer.addEventListener('pointercancel', () => {
  dragFrom = null;
  areaDraw.hidden = true;
});
// (the wheel still scrolls the page under the pointer)
areaLayer.addEventListener('wheel', (e) => {
  const side = sideAt(noteSides(), e.clientX, e.clientY);
  if (!side) return;
  e.preventDefault();
  if (side.key === 'std') frames.std.contentWindow.scrollBy(0, e.deltaY / side.scale);
  else if (side.view) {
    const w = win(side.view);
    w.scrollTo(0, Math.max(0, w.scrollY + e.deltaY / side.scale));
  } else scroller.scrollBy(0, e.deltaY / side.scale);
}, { passive: false });

/*
 * The notes' outlines on the pages, shown or not (16 Dec 2026): hidden while a note is being
 * added, so they don't stand over what the new one is about (the pictures leave them out anyway);
 * the toggle next to + Add QA note shows or hides them any time. Leaving note mode puts back what
 * was chosen.
 */
const outlines = { shown: true, chosen: true };
function showOutlines(shown) {
  outlines.shown = shown;
  notes.setHidden(!shown);
  const b = $('.rv-notes-toggle');
  if (!b) return;
  b.setAttribute('aria-pressed', String(!shown));
  b.textContent = shown ? 'Hide outlines' : 'Show outlines';
  b.title = shown ? 'Hide the QA notes\' outlines on the pages' : 'Show the QA notes\' outlines on the pages again';
}

function setNoteMode(on) {
  // (a note goes on the migrated page, the source screenshot, and since 16 Dec 2026 on Live and
  // Render too: they stay, so a state behind a click can be noted; the representative's page
  // (another page) and Live without a capturing extension become Screenshot)
  if (on && ['live', 'real', 'rep'].includes(state.cmp) && !notable(state.cmp) && REVIEW.compare.includes('src')) $('[data-cmp="src"]')?.click();
  if (on) checkSourceNow();
  notes.setAdding(on);
  // (the other notes' outlines out of the way while adding; afterwards as chosen)
  showOutlines(on ? false : outlines.chosen);
  // (the area layer over the pages: the drag makes the note's area)
  if (!areaLayer.isConnected) stage.append(areaLayer);
  areaLayer.hidden = !on;
  if (!on) {
    dragFrom = null;
    areaDraw.hidden = true;
  }
  $('[data-action="note"]').setAttribute('aria-pressed', String(on));
  $('.rv-stage').classList.toggle('rv-adding', on);
}

/** to a note on the source: Screenshot, its width, its screenshot (resolves once it is shown) */
noteHooks.showSource = async (note) => {
  // (on Live or Render at the note's width: shown there, its outline over the page)
  if (LIVE_VIEWS.includes(state.cmp) && notable(state.cmp) && state.vp === note.vp) return;
  if (state.cmp !== 'src') $('[data-cmp="src"]')?.click();
  if (state.mode === 'flip' && state.show !== 'cmp') {
    state.show = 'cmp';
    layout();
  }
  const shot = () => (snapshot ? snapshot.id || 'first' : null);
  if (state.vp !== note.vp) $(`[data-vp="${note.vp}"]`)?.click();
  else if (shot() !== note.shot) {
    shots.chosen = note.shot === 'first' ? null : note.shot;
    const pick = $('.rv-shot-pick');
    if (pick && note.shot !== 'first') pick.value = note.shot;
    shotHooks.reload();
  }
  // (the screenshot loads in the background: up to 6 s)
  await new Promise((done) => {
    const check = (n) => {
      if (n <= 0 || (ready.src && shot() === note.shot && state.vp === note.vp)) done();
      else window.setTimeout(() => check(n - 1), 100);
    };
    check(60);
  });
};

noteHooks.place = (draft) => openEditor(draft);
noteHooks.render = renderNotes;
noteHooks.modeOff = () => setNoteMode(false);
noteHooks.select = (id) => {
  // (a second click on the selected note takes the selection off)
  const result = notes.select(id);
  const now = notes.selected;
  document.querySelectorAll('.rv-note').forEach((li) => li.classList.toggle('rv-on', !!now && li.dataset.note === now));
  return result;
};

/** this page: reviewed mark and page comment */
// (the statuses' names: threads.js, the same on every page)
const STATUS_LABELS = STATE_LABELS;
const stateName = (st) => STATUS_LABELS[st] || st;
const STATUS_BUTTONS = {
  'in-review': 'In review',
  'waiting-aoe': 'Send to the AOE team',
  'waiting-customer': 'Send back to the reviewer',
  approved: 'Approve',
  // (18 Dec 2026: approved without a review; counts as approved, can be changed later)
  provisional: 'Provisionally approve',
  skip: "Skip: don't migrate",
};
const STATUS_BUTTON_TIPS = {
  provisional: 'Approve this page without reviewing it (e.g. a less important page). It counts as approved, and can be reviewed and changed later.',
};

/** the page's entries as rows, this reviewer's unsaved changes included (threads.js reads them) */
function currentRows() {
  const rows = new Map(saved);
  drafts.forEach((value, k) => {
    const [item, kind] = splitKey(k);
    rows.set(k, {
      item, kind, value, reviewer: me.name || 'you', role: me.role, time: '9999', unsaved: true,
    });
  });
  return [...rows.values()].filter((e) => e && e.kind);
}

/**
 * Approving a group's representative approves the group (threads.js withGroupApproval; since 3
 * Dec 2026 only the representative's approval: any other page of the group is approved alone):
 * before it does, the reviewer is told what happens to the group's other pages, by status, and
 * confirms (26 Nov 2026). Not asked for a page that isn't its group's representative, one in no
 * group or alone in it, or a group approved already. → true to go on
 */
/**
 * Reviewers see only what is live (the DA sign-in, 27 Nov 2026): a page goes back to the reviewer
 * only once its newest preview is published (the user's rule: blocked until then). Adobe's admin
 * service says, asked from this browser: Sidekick adds the AOE member's login to its requests.
 * true: published (or no scope to check, locally); false: told why, in the shared dialog.
 */
async function publishedForReviewer() {
  const page = state.page || '';
  let info = null;
  try {
    const resp = await fetch(`https://admin.hlx.page/status/strykerenterprise/stryker-com/main${page}`);
    info = resp.ok ? await resp.json() : { refused: resp.status };
  } catch (e) {
    info = { refused: 0 };
  }
  // (the exact times, handed to the backend on the way: the reviewer's label shows them)
  if (info.refused === undefined) {
    const at = (x) => (x?.status === 200 && x.lastModified
      ? new Date(x.lastModified).toISOString() : null);
    handOverTimes({ [page]: { live: at(info.live), preview: at(info.preview) } }).catch(() => null);
  }
  const t = (x) => (x ? new Date(x).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');
  let why = '';
  if (info.refused !== undefined) {
    why = `Adobe's admin service couldn't be asked whether this page is published (${info.refused || 'no answer'}): sign in to Sidekick for the site, then try again.`;
  } else if (info.live?.status !== 200) {
    why = 'This page isn\'t published: the reviewer sees only published pages. Publish it, then send it back.';
  } else if (Date.parse(info.preview?.lastModified || 0)
    > Date.parse(info.live?.lastModified || 0)) {
    why = `Its preview (${t(info.preview.lastModified)}) is newer than what is live (${t(info.live.lastModified)}): the reviewer would still see the old page. Publish it, then send it back.`;
  }
  if (!why) return true;
  await ask(askMessage({ head: 'Publish this page first', foot: why }), [['OK', false, 'primary']]);
  return false;
}

async function confirmGroupApproval(provisional = false) {
  const own = orgOf.get(state.page);
  if (!own?.group || own.groupApproved) return true;
  // (only the representative, chosen ★ or the first page ☆, approves its group)
  if (!own.representative && !own.representativeAuto) return true;
  const others = [...orgOf.values()].filter((m) => m.group === own.group && m.path !== state.page);
  if (!others.length) return true;
  const stateOf = (p) => infoOf.get(p)?.state || 'unreviewed';
  const name = (p) => {
    const page = allPages.find((x) => x.path === p);
    return page ? page.title : `${p} (not published yet)`;
  };
  const counted = others.filter((m) => ['unreviewed', 'in-review'].includes(stateOf(m.path)));
  const approved = others.filter((m) => isApprovedState(stateOf(m.path)));
  const kept = others.filter((m) => !counted.includes(m) && !approved.includes(m));
  const items = (list) => list.map((m) => `${name(m.path)} — ${stateName(stateOf(m.path))}`);
  const message = askMessage({
    head: `This page is the representative of group ${groupName(own.group, groupInfo)}, with ${others.length} other page${others.length > 1 ? 's' : ''}. ${provisional ? 'Provisionally approving it provisionally approves' : 'Approving it approves'} the whole group:`,
    parts: [
      counted.length && { title: `${counted.length} will count as ${provisional ? 'provisionally ' : ''}approved (their status now: not reviewed or in review)`, items: items(counted) },
      kept.length && { title: `${kept.length} keep${kept.length > 1 ? '' : 's'} its status, shown with the group's approval`, items: items(kept) },
      approved.length && { title: `${approved.length} already approved`, items: items(approved) },
    ],
    foot: `Nothing is written on the other pages: taking this approval back (press ${provisional ? 'Provisionally approve' : 'Approve'} again), or moving a page out of the group, undoes it for them.`,
  });
  return ask(message, [[provisional ? 'Provisionally approve the group' : 'Approve the group', true, 'primary'], ['Cancel', false]]);
}

/**
 * the page's owners: the overview's (the organisation, like the status page), a change made here
 * since on top (it is in the page's own entries once saved)
 */
function pageOwners() {
  const owners = { aoe: null, reviewer: null, ...(orgOf.get(state.page)?.owners || {}) };
  ['aoe', 'reviewer'].forEach((side) => {
    const own = savedOf('page', OWNER_KINDS[side]);
    if (own) owners[side] = own.value || null;
  });
  return owners;
}

/**
 * the page's owners under its status (2 Dec 2026): each side's owner by name; my side's (both for
 * the AOE team) to change, with "Assign to me" when I may own it and don't yet
 */
function ownersLine(owners) {
  const mine = me.role === 'aoe' ? ['aoe', 'reviewer'] : ['reviewer'];
  const set = (side, ref) => {
    saveRow('page', OWNER_KINDS[side], ref || null);
    statusHooks.render();
  };
  const parts = ['aoe', 'reviewer'].map((side) => {
    const current = owners[side] || '';
    if (!mine.includes(side)) {
      return el('span', { class: 'rv-owner' }, `${SIDES[side]}: `, el('b', {}, nameOf(current) || 'nobody'));
    }
    const pick = ownerPicker(side, [state.page], current);
    pick.addEventListener('change', () => set(side, pick.value));
    const may = myRef() && side === me.role
      && candidates(side, [state.page]).some((c) => c.ref === myRef());
    return el(
      'span',
      { class: 'rv-owner' },
      el('label', {}, `${SIDES[side]}: `, pick),
      may && current !== myRef() ? el('button', { type: 'button', class: 'rv-owner-me', onclick: () => set(side, myRef()) }, 'Assign to me') : null,
    );
  });
  return el('span', { class: 'rv-status-owners' }, el('span', { class: 'rv-status-kicker' }, 'Owners'), ...parts);
}

/** the page's colour tags (7 Dec 2026): as saved here or in the overview, unsent ones too */
function pageTags() {
  const known = orgOf.get(state.page)?.tags || [];
  return TAG_COLOURS.filter((c) => {
    const s = savedOf('page', `tag-${c}`);
    return s ? s.value === true : known.includes(c);
  });
}

/** the page's tags under its status: its dots, a click opens the 8 colours to tick (both sides) */
function tagsLine() {
  const tags = pageTags();
  const btn = el('button', {
    type: 'button', class: 'ui-tags-btn rv-tags-btn', 'aria-haspopup': 'menu', 'aria-expanded': 'false', title: 'Tags: click to tick colours on or off',
  }, tagDots(tags));
  btn.addEventListener('click', () => openTagMenu(btn, tags, (c, on) => {
    saveRow('page', `tag-${c}`, on);
    // (the filters see it at once)
    const o = orgOf.get(state.page);
    if (o) o.tags = pageTags();
    else orgOf.set(state.page, { path: state.page, tags: pageTags() });
    const keep = document.activeElement;
    statusHooks.render();
    keep?.focus?.();
  }));
  return el(
    'span',
    { class: 'rv-status-tags' },
    el('span', { class: 'rv-status-kicker' }, 'Tags'),
    btn,
    el('span', { class: 'rv-tags-names' }, tags.length ? tags.map(tagLabel).join(', ') : 'none'),
  );
}

/**
 * the page's QA checklist (14 Dec 2026): as saved here or in the overview, unsent ticks too;
 * { <category>: { by, at, saving } }
 */
function pageChecks() {
  const known = orgOf.get(state.page)?.checks || {};
  return Object.fromEntries(CHECK_CATEGORIES.map((c) => {
    const s = savedOf('page', `check-${c}`);
    if (!s) return [c, known[c] || null];
    if (s.value !== true) return [c, null];
    return [c, { by: s.reviewer, at: s.time, saving: s.unsaved || !!sendingOf('page', `check-${c}`) }];
  }).filter(([, v]) => v));
}

// (the Checklist box starts closed; opened, it stays open from page to page in this tab)
const CHECKLIST_OPEN = storageKey('checklist-open');
/** the QA checklist box, under the status: a tick per category, who ticked it when (both sides) */
function renderChecklist() {
  const box = $('.rv-checklist');
  if (!box) return;
  if (!box.dataset.wired) {
    box.dataset.wired = '1';
    box.open = window.sessionStorage.getItem(CHECKLIST_OPEN) === '1';
    box.addEventListener('toggle', () => window.sessionStorage.setItem(CHECKLIST_OPEN, box.open ? '1' : '0'));
  }
  const checks = pageChecks();
  box.querySelector('.rv-checklist-count').textContent = checkCount(checks);
  // (a tick in use keeps its focus through the redraw)
  const list = box.querySelector('.rv-checklist-list');
  const focused = [...list.querySelectorAll('input')].indexOf(document.activeElement);
  list.replaceChildren(...checklistItems(checks, (c, on) => {
    saveRow('page', `check-${c}`, on);
    // (the filters see it at once)
    const o = orgOf.get(state.page) || { path: state.page };
    o.checks = pageChecks();
    orgOf.set(state.page, o);
    renderChecklist();
    filterHooks.apply();
  }, when));
  if (focused >= 0) list.querySelectorAll('input')[focused]?.focus();
}

/** the status banner (Feedback panel) and the toolbar badge: whose turn it is, prominently */
function renderPageStatus() {
  const own = pageState(currentRows());
  // approving the group's representative approves the group (threads.js withGroupApproval)
  const g = !own.approved ? orgOf.get(state.page)?.groupApproved : null;
  // (not a page set to In review by hand since the group's approval: that choice stands)
  const st = approvedWithGroup(own, g) ? { ...own, state: g.provisional ? 'provisional' : 'approved' } : own;
  const pending = drafts.has('page|state') || !!sendingOf('page', 'state');
  const by = st.set && !pending ? `set by ${st.set.by}${st.set.role === 'aoe' ? ' (AOE)' : ''} · ${when(st.set.at)}` : '';
  $('.rv-status-banner').className = `rv-status-banner st-${st.state}`;
  $('.rv-status-banner').replaceChildren(...[
    el('span', { class: 'rv-status-kicker' }, 'Status of this page'),
    el('strong', {}, STATUS_LABELS[st.state]),
    el('span', { class: 'rv-status-by' }, pending ? 'saving…' : by),
    g ? el('span', { class: 'rv-status-group' }, g.provisional
      ? `Provisionally approved with its group: ${g.page} provisionally approved by ${g.by}, ${when(g.at)}`
      : `Approved with its group: ${g.page} approved by ${g.by}, ${when(g.at)}`) : null,
    ownersLine(pageOwners()),
    tagsLine(),
  ].filter(Boolean));
  // (the page box: the status as a dot before the title, 3 Dec 2026)
  picker?.setStatus(st.state, `${STATUS_LABELS[st.state]}${by ? `, ${by}` : ''}`);
  // the buttons: each side its own statuses (threads.js); pressing the current one clears it
  renderChecklist();
  // (each button in its status's colour, 14 Dec 2026: the one chosen with a ring and a tick)
  $('.rv-status-actions').replaceChildren(...STATES_BY_ROLE[me.role === 'aoe' ? 'aoe' : 'reviewer'].map((value) => el('button', {
    type: 'button',
    class: `rv-page-state rv-page-state-${value} st-${value === 'skip' ? 'skipped' : value}`,
    'aria-pressed': String(st.pageState === value),
    ...(STATUS_BUTTON_TIPS[value] ? { title: STATUS_BUTTON_TIPS[value] } : {}),
    onclick: async () => {
      const clearing = st.pageState === value;
      // (approving a page of a group: what happens to the others, OK or Cancel)
      if (['approved', 'provisional'].includes(value) && !clearing
        && !(await confirmGroupApproval(value === 'provisional'))) return;
      // (back to the reviewer: only once what they will see, the live page, is the newest)
      if (value === 'waiting-customer' && !clearing && !(await publishedForReviewer())) return;
      saveRow('page', 'state', clearing ? '' : value);
      renderPageStatus();
    },
  }, STATUS_BUTTONS[value])));
}

function renderPageBox() {
  $('.rv-pagebox-body').replaceChildren(...commentParts('page'));
  renderPageStatus();
  settleChats();
}

function listBlocks() {
  if (!PANEL) return;
  // (a redraw keeps the panel where it was: emptying the list would scroll it to the top)
  const panel = $('.rv-panel');
  const panelTop = panel.scrollTop;
  const list = $('.rv-blocks');
  list.style.minHeight = `${list.offsetHeight}px`;
  list.replaceChildren();
  window.requestAnimationFrame(() => {
    list.style.minHeight = '';
    panel.scrollTop = panelTop;
  });
  if (!ready.std) return;
  const review = api();
  if (!review) {
    listRendered(list);
    return;
  }
  const items = review.list();
  const texts = review.sections ? review.sections() : [];
  if (!items.length && !texts.length) list.append(el('li', { class: 'rv-none' }, 'No blocks on this page itself'));
  [...texts.map((t) => ({ si: t.si, at: 0, row: () => textRow(t, review) })),
    ...items.map((i) => ({ si: i.si, at: 1, row: () => blockRow(i, review) }))]
    .sort((a, b) => a.si - b.si || a.at - b.at)
    .forEach((x) => list.append(x.row()));
  // blocks from fragments or built by the page (tabs, accordions): shown, not switchable here
  const why = {
    fragment: 'From a shared fragment: not switchable on this page yet',
    built: 'Built by the page from its sections',
  };
  (review.others ? review.others() : []).forEach((o) => list.append(el(
    'li',
    { class: 'rv-other', title: why[o.where] },
    el('span', {}, NAMES[o.name] || o.name),
    el('span', { class: 'rv-variant rv-none' }, o.where === 'fragment' ? 'in a fragment' : 'built by the page'),
  )));
}

panelHooks.list = listBlocks;

/** the page's saved choices (everyone's, latest per block), once its switcher is ready */
async function applySaved(review) {
  await savedLoad;
  // a block's own choice, else its group's (variant, width); backgrounds are the block's own
  const pick = (item, kind) => {
    const own = savedOf(item.id, kind);
    if (own && own.value !== null && own.value !== undefined) return own.value;
    return kind !== 'background' && item.group ? groupValue(item.group, kind) : undefined;
  };
  const todo = review.list().map((item) => ({
    id: item.id,
    variant: pick(item, 'variant'),
    width: pick(item, 'width'),
    background: pick(item, 'background'),
  })).filter((c) => c.variant !== undefined || c.width !== undefined || c.background !== undefined);
  await todo.reduce((chain, c) => chain.then(async () => {
    if (c.variant !== undefined || c.width !== undefined) {
      await review.set(c.id, { variant: c.variant, width: c.width });
    }
    if (c.background !== undefined) review.setBackground(c.id, c.background);
  }), Promise.resolve());
  // the text sections: their own text style, else their group's; their own background
  (review.sections ? review.sections() : []).forEach((sec) => {
    const own = ownValue(sec.id, 'text');
    const set = own !== undefined ? own : groupValue(sec.group, 'text');
    if (set !== undefined) review.setTextSet(sec.id, set);
    const bg = ownValue(sec.id, 'background');
    if (bg !== undefined) review.setSectionBackground(sec.id, bg);
  });
}

/** the switcher in the standard frame: wait for it (it loads after the page) */
function whenSwitcher() {
  const started = Date.now();
  return new Promise((resolve) => {
    const check = () => {
      const review = win('std')?.stdReview;
      if (review || Date.now() - started > READY_TIMEOUT + 6000) resolve(review || null);
      else window.setTimeout(check, 250);
    };
    check();
  });
}

/* ---------- frames ---------- */

/** the Source shot box (the dropdown of ▾ after Screenshot): the history, Refresh (AOE team) */
function renderShotBox() {
  const box = $('.rv-shotbox-body');
  if (!box) return;
  const { data } = shots;
  if (!data) {
    box.replaceChildren(el('p', { class: 'rv-none' }, 'The history of source shots shows with your review link.'));
    return;
  }
  const n = data.versions.length;
  const newestFirst = [...data.versions].map((v, i) => ({ v, i })).reverse();
  const shown = data.versions.find((x) => x.id === shots.chosen) || data.versions[n - 1];
  const pick = n ? el('select', {
    class: 'rv-shot-pick',
    'aria-label': 'Source shot',
    onchange: (e) => {
      shots.chosen = e.target.value;
      shotHooks.reload();
      renderShotBox();
    },
  }, ...newestFirst.map(({ v, i }) => el('option', { value: v.id }, `${when(v.captured)}${shotTag(i, n, v) ? ` (${shotTag(i, n, v)})` : ''}`))) : null;
  if (pick) pick.value = shown.id;
  const req = data.request;
  let reqText = '';
  if (req?.status === 'pending') reqText = `New shot asked for by ${req.by}, ${when(req.at)}: the backend is taking it, it shows here within a few minutes.`;
  if (req?.status === 'failed') reqText = `The new shot asked for by ${req.by} could not be taken: ${req.reason}`;
  const refresh = el('button', {
    type: 'button',
    class: 'rv-btn rv-shot-refresh rv-aoe-only',
    ...(req?.status === 'pending' ? { disabled: '' } : {}),
    title: 'Take a new shot of the source page at every width; every earlier shot is kept',
    onclick: async (e) => {
      e.target.disabled = true;
      const { page } = state;
      const r = await requestShot(page);
      if (state.page !== page) return;
      if (r.error) {
        e.target.disabled = false;
        $('.rv-shot-msg').textContent = r.error;
        return;
      }
      shots.data = { ...shots.data, request: r.request };
      renderShotBox();
      shotHooks.wait(page, shots.data.versions.length);
    },
  }, req?.status === 'failed' ? 'Ask again' : 'Refresh source shot');
  box.replaceChildren(...[
    n ? pick : el('p', { class: 'rv-none' }, REVIEW.pages.scope
      ? 'No source shot of this page yet: the backend takes the first one within 15 minutes of the page being published (with its source in the migration scope table).'
      : 'No shot history for this page yet: the source shown is the first shot kept with the tool (no Refresh until the first shots are in the history).'),
    n ? el('p', { class: 'rv-shot-info' }, `Taken ${when(shown.captured)} of `, el('a', { href: shown.url, target: '_blank', rel: 'noopener' }, shown.url.replace(/^https:\/\//, '')), `. ${n > 1 ? `${n} shots` : 'One shot'} so far, all kept with the date taken and a fingerprint (SHA-256) of every image.`) : null,
    reqText ? el('p', { class: `rv-shot-req rv-shot-${req.status}` }, reqText) : null,
    changesText(data.changes) ? el('p', { class: 'rv-shot-changes' }, changesText(data.changes)) : null,
    n ? refresh : null,
    el('p', { class: 'rv-shot-msg', 'aria-live': 'polite' }),
  ].filter(Boolean));
}

/** the page's shot history (read once per page) */
async function shotHistory() {
  const { page } = state;
  if (shots.page !== page) {
    shots.page = page;
    shots.data = null;
    shots.full = new Map();
    shots.chosen = null;
    const data = await loadShots(page);
    if (state.page !== page) return null;
    shots.data = data;
    renderShotBox();
  }
  return shots.data;
}

/** the version shown (the chosen one, else the newest) with its anchors, or null */
async function shownVersion() {
  const { page } = state;
  const data = await shotHistory();
  if (!data || !data.versions.length || state.page !== page) return null;
  const newest = data.versions[data.versions.length - 1];
  const v = data.versions.find((x) => x.id === shots.chosen) || newest;
  if (!Object.values(v.widths).some((s) => typeof s.leaves === 'number')) return v;
  if (!shots.full.has(v.id)) {
    const full = await loadVersion(page, v.id);
    if (!full) return v;
    shots.full.set(v.id, full);
  }
  return shots.full.get(v.id);
}

/** the source snapshot of the page at the current width: its tiles and its anchors */
async function loadSnapshot() {
  ready.src = false;
  snapshot = null;
  const pageEl = panes.src.querySelector('.rv-src-page');
  const none = panes.src.querySelector('.rv-src-none');
  pageEl.replaceChildren();
  pageEl.style.height = '0';
  const want = `${state.page}|${state.vp}`;
  let meta = null;
  const version = await shownVersion();
  if (version) {
    // a shot of the page's history (the backend): its folder, the first shots at the old place
    const s = version.widths[state.vp];
    meta = s ? {
      ...s,
      url: version.url,
      dir: version.dir,
      captured: s.captured,
      store: version.store,
      id: version.id,
    } : null;
  }
  if (`${state.page}|${state.vp}` !== want) return;
  none.hidden = !!meta;
  if (!meta) {
    panes.src.querySelector('.rv-tag').textContent = 'Screenshot: none yet';
    return;
  }
  snapshot = meta;
  SOURCE[state.page] = meta.url;
  $('.rv-open-link[data-open="src"]').href = meta.url;
  // (every shot in the backend's own storage, through its tile action: 8 Dec 2026, the older
  // copies in Document Authoring are gone; a version still marked otherwise can't be shown)
  if (meta.store !== 'files') {
    none.hidden = false;
    panes.src.querySelector('.rv-tag').textContent = 'Screenshot: not in the review\'s storage';
    snapshot = null;
    return;
  }
  pageEl.style.height = `${meta.height}px`;
  const tileSrc = (file) => `${REVIEW.backend}/tile?${new URLSearchParams({
    space: REVIEW.space, page: state.page, version: meta.id, vp: String(state.vp), file,
  })}`;
  meta.tiles.forEach((t) => pageEl.append(el('img', {
    src: tileSrc(t.file),
    alt: '',
    loading: 'lazy',
    width: String(meta.width),
    height: String(t.h),
    style: `top: ${t.y}px`,
  })));
  const day = new Date(meta.captured).toLocaleDateString([], { dateStyle: 'medium' });
  const older = version && shots.data.versions[shots.data.versions.length - 1].id !== version.id;
  panes.src.querySelector('.rv-tag').textContent = `Screenshot (stryker.com, ${day})${older ? ', an earlier one' : ''}`;
  scroller.scrollTop = 0;
  ready.src = true;
  rebuildAnchors();
  syncFrom('std');
  // (its notes' pins)
  notes.render();
}

shotHooks.reload = loadSnapshot;
shotHooks.history = shotHistory;
shotHooks.box = renderShotBox;

/**
 * the group representative of a page (its migrated page): the chosen one (★), else the group's
 * first page (☆) → { path, chosen, published, self } or null (the page is in no group)
 */
function repOf(page) {
  const group = orgOf.get(page)?.group;
  if (!group) return null;
  const members = [...orgOf.values()].filter((o) => o.group === group);
  const rep = members.find((o) => o.representative) || members.find((o) => o.representativeAuto);
  if (!rep) return null;
  return {
    path: rep.path,
    group,
    chosen: !!rep.representative,
    published: allPages.some((p) => p.path === rep.path),
    self: rep.path === page,
  };
}

/**
 * Compare with: Representative, always there; disabled while the page has no migrated
 * representative (in no group, the representative itself, or it isn't published yet). Chosen
 * already and stepping to such a page: the message shows in its place (loadRep)
 */
const NO_REP = 'No representative has been established or migrated for this page yet';
function showRepChoice() {
  const r = repOf(state.page);
  const button = $('[data-cmp="rep"]');
  if (!button) return;
  button.hidden = false;
  const usable = !!r && !r.self && r.published;
  button.disabled = !usable;
  if (r?.self) button.title = 'This page is its group\'s representative: the page reviewed for the whole group';
  else if (!usable) button.title = NO_REP;
  else button.title = `The migrated page of this page's group representative (group ${r.group}${r.chosen ? ', chosen' : ', its first page: none chosen yet'}), the page reviewed for the whole group`;
}

/** the representative's migrated page, when Representative is shown; a message when it has none */
function loadRep() {
  if (state.cmp !== 'rep' || !state.page) return;
  const r = repOf(state.page);
  const msg = panes.rep.querySelector('.rv-rep-msg');
  const tag = panes.rep.querySelector('.rv-tag');
  tag.textContent = 'Migrated representative';
  const say = (title, text) => {
    ready.rep = false;
    frames.rep.removeAttribute('src');
    msg.replaceChildren(el('strong', {}, title), el('span', {}, text));
    msg.hidden = false;
  };
  if (!r) {
    say('No representative', `${NO_REP}: this page is in no group.`);
    return;
  }
  if (r.self) {
    say('This page is the representative', `It is the page reviewed for group ${r.group}: there is no other representative to compare with.`);
    return;
  }
  if (!r.published) {
    say('Not migrated yet', `The group's representative, ${r.path}, has no live page yet: there is nothing to compare with until it is migrated and published.`);
    return;
  }
  msg.hidden = true;
  tag.title = `Group ${r.group}${r.chosen ? ', chosen representative' : ', its first page (none chosen yet)'}`;
  const url = `${BASE}${r.path}`;
  if (frames.rep.getAttribute('src') !== url) {
    ready.rep = false;
    frames.rep.src = url;
  }
}

/**
 * the real stryker.com page (Compare with: Live, the review extension): the page's source, loaded
 * when Live is shown; its bridge then says where its texts and images are (message listener)
 */
function loadReal() {
  if (!HAS_REAL || state.cmp !== 'real' || !state.page) return;
  const url = sourceOf(state.page);
  if (!url || url === real.url) return;
  real.url = url;
  real.leaves = [];
  real.synced = false;
  ready.real = false;
  panes.real.querySelector('.rv-tag').textContent = 'Live stryker.com: loading…';
  frames.real.src = url;
}

/**
 * the live copy of the source page, when Live is the comparison: rendered by the backend at the
 * current width (stryker.com builds some parts with its scripts per width), kept there 10
 * minutes; fresh: render again now
 */
async function loadLive(fresh = false) {
  if (!REVIEW.compare.includes('live') || state.cmp !== 'live' || !state.page) return;
  const key = `${state.page}|${state.vp}`;
  if (!fresh && live.key === key) return;
  live.key = key;
  ready.live = false;
  const msg = panes.live.querySelector('.rv-live-msg');
  const tag = panes.live.querySelector('.rv-tag');
  const again = panes.live.querySelector('.rv-live-again');
  // the backdrop: over the page shown before, until the new copy is there
  const width = REVIEW.widths.find((w) => w.vp === state.vp)?.label || `${state.vp} px`;
  msg.classList.remove('rv-live-error');
  msg.replaceChildren(
    el('span', { class: 'rv-live-spinner', 'aria-hidden': 'true' }),
    el('strong', {}, 'Rendering the live stryker.com page'),
    el('span', {}, `${width} width · a few seconds`),
  );
  msg.hidden = false;
  again.hidden = true;
  tag.textContent = 'Render of stryker.com: rendering…';
  const q = new URLSearchParams({
    page: state.page, vp: String(state.vp), ...(SOURCE[state.page] ? { source: SOURCE[state.page] } : {}), ...(fresh ? { fresh: '1' } : {}),
  });
  const { status, body } = await call(`live?${q}`).catch(() => ({ status: 0, body: null }));
  if (live.key !== key) return;
  again.hidden = false;
  if (status !== 200 || !body?.html) {
    msg.classList.add('rv-live-error');
    msg.replaceChildren(
      el('strong', {}, 'No live copy'),
      el('span', {}, body?.error?.message || 'The review backend did not answer.'),
    );
    tag.textContent = 'Render of stryker.com';
    return;
  }
  if (live.url) URL.revokeObjectURL(live.url);
  live.url = URL.createObjectURL(new Blob([body.html], { type: 'text/html' }));
  // (the backdrop goes once the new copy has loaded in the frame)
  frames.live.addEventListener('load', () => {
    if (live.key === key) msg.hidden = true;
    // (the notes' layer over it moves with its scroll)
    frames.live.contentWindow?.addEventListener('scroll', () => placeOverlay('live'), { passive: true });
    if (state.cmp === 'live') window.requestAnimationFrame(() => notes.render());
  }, { once: true });
  frames.live.src = live.url;
  // the other widths, made in the background now: switching widths is then instant
  if (!live.prefetched.has(state.page)) {
    live.prefetched.add(state.page);
    const { page } = state;
    REVIEW.widths.map((w) => w.vp).filter((vp) => vp !== state.vp)
      .reduce((chain, vp) => chain.then(() => call(`live?${new URLSearchParams({
        page, vp: String(vp), ...(SOURCE[page] ? { source: SOURCE[page] } : {}),
      })}`).catch(() => null)), Promise.resolve());
  }
  const at = new Date(body.at).toLocaleTimeString([], { timeStyle: 'short' });
  tag.textContent = `Render of stryker.com, ${at}${body.cached ? '' : ' (now)'}`;
}
// after a Refresh: the backend takes the shot within minutes; look every 20 s for 8 minutes
shotHooks.wait = (page, had) => {
  let tries = 0;
  const look = async () => {
    tries += 1;
    if (state.page !== page || tries > 24) return;
    const data = await loadShots(page);
    if (state.page !== page) return;
    if (data && (data.versions.length > had || data.request?.status === 'failed')) {
      shots.data = data;
      shots.chosen = null;
      renderShotBox();
      loadSnapshot();
      return;
    }
    window.setTimeout(look, 20000);
  };
  window.setTimeout(look, 20000);
};

/**
 * entries saved under a block key → the block's position now (a key not on the page any more:
 * its content changed; left out here, the summary lists it for a re-check)
 */
function positioned(m, keys) {
  return new Map([...m].map(([k, e]) => {
    const at = k.lastIndexOf('|');
    const pos = toPosition(k.slice(0, at), keys);
    return pos ? [`${pos}|${k.slice(at + 1)}`, { ...e, item: pos }] : null;
  }).filter(Boolean));
}

/** the block keys of a page's document */
const keysOf = (page) => fetch(`${BASE}${page}.plain.html`)
  .then((r) => (r.ok ? r.text() : ''))
  .then((html) => keysOfHtml(html))
  .catch(() => ({ byId: {}, byKey: {} }));
// the page of the address: its saved reviews and its document, asked for at once (25 Nov 2026)
let early = null;

/**
 * the migrated side's label: when the page was last published, like the source side's
 * screenshot date (29 Nov 2026); on the branch preview (the AOE team) also its preview when it is
 * newer than what is live (the pane shows the preview)
 */
function showPublished(page, fresh = null) {
  const tag = panes.std.querySelector('.rv-tag');
  const p = fresh || store.publishedOf(page);
  const t = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  if (!p) {
    tag.textContent = BASE_LABEL;
    return;
  }
  const preview = /\.aem\.page$/.test(window.location.hostname) && p.preview
    && (!p.live || Date.parse(p.preview) > Date.parse(p.live)) ? `; preview of ${t(p.preview)}` : '';
  tag.textContent = `${BASE_LABEL} (${p.live ? `published ${t(p.live)}` : 'not published yet'}${preview})`;
}

function loadPage() {
  if (!state.page) return;
  ready.std = false;
  ready.rs = false;
  anchors = [];
  // (?review loads the design switcher in the standard page)
  frames.std.src = `${BASE}${state.page}${PANEL ? '?review=1' : ''}`;
  if (REVIEW.compare.includes('rs')) frames.rs.src = `${CONTENT}/rs${state.page}`;
  const i = pages.findIndex((p) => p.path === state.page);
  const page = pages[i];
  picker?.update();
  $('.rv-count').textContent = i >= 0 ? `${i + 1} / ${pages.length}` : `– / ${pages.length}`;
  picker?.setOrg(orgLines(orgOf.get(state.page)));
  document.title = `Review: ${page ? page.title : state.page}`;
  $('.rv-open-link[data-open="eds"]').href = `${BASE}${state.page}`;
  // (the source: from the shot, else the scope's row, published or not)
  if (!SOURCE[state.page] && sourceOf(state.page)) SOURCE[state.page] = sourceOf(state.page);
  $('.rv-open-link[data-open="src"]').href = SOURCE[state.page] || 'https://www.stryker.com/';
  const asIs = $('.rv-open-link[data-open="rs"]');
  if (asIs) asIs.href = `${CONTENT}/rs${state.page}`;
  // (the AOE team's: editing needs Document Authoring rights anyway)
  const da = $('.rv-open-link[data-open="da"]');
  da.hidden = !editUrl(state.page);
  if (editUrl(state.page)) da.href = editUrl(state.page);
  if (PANEL) $('.rv-blocks').replaceChildren(el('li', { class: 'rv-none' }, 'Loading…'));
  $('.rv-pagebox-body').replaceChildren(el('p', { class: 'rv-none' }, 'Loading the saved reviews…'));
  const loading = state.page;
  saved = new Map();
  drafts = draftsOf(loading);
  renderStatus();
  closeEditor();
  notes.setNotes([]);
  loadSnapshot();
  // (whether the live source changed since its newest screenshot: checked before any note)
  backgroundCheck(loading);
  // (a new page: its live copy when Live is the comparison)
  live.key = '';
  loadLive();
  real.url = '';
  loadReal();
  showRepChoice();
  loadRep();
  pageKeys = { byId: {}, byKey: {} };
  // (the page of the address was asked for at the start, with the page list)
  const pre = early && early.page === loading ? early : null;
  early = null;
  const keysLoad = pre ? pre.keys : keysOf(loading);
  savedLoad = Promise.all([pre ? pre.saved : store.load(loading), keysLoad]).then(([m, keys]) => {
    if (state.page !== loading) return;
    showPublished(loading);
    // (the AOE team: the exact times from Adobe through Sidekick, handed to the backend when they
    // differ from what it has: so reviewers see them too)
    if (me.role === 'aoe') {
      adminTimes(loading).then((times) => {
        if (!times || state.page !== loading) return;
        showPublished(loading, times);
        const kept = store.publishedOf(loading);
        const known = kept?.live === times.live && kept?.preview === times.preview;
        if (!known) handOverTimes({ [loading]: times });
      });
    }
    pageKeys = keys;
    saved = positioned(m, keys);
    renderPageBox();
    notes.setNotes(savedNotes());
    renderNotes();
    // changes of this page kept in the browser and not sent (the tab closed at once): sent now,
    // with the name from the link
    if (drafts.size) {
      store.identity.then(() => {
        if (state.page === loading && saveAll()) threadHooks.redraw();
      });
    }
  });
  writeUrl();
}

/** what the page's entries say, to tell whether a refresh brought anything new */
const stampOf = (m) => [...m].map(([k, e]) => `${k}=${e.time}=${JSON.stringify(e.value)}`).sort().join('|');

/**
 * the open page's entries read again (live.js, every 15 s while the tab is visible): drawn again
 * only when something changed; not while changes of this viewer are on their way, a dialog is
 * open or a chat's status field is in use
 */
async function refreshSaved() {
  const { page } = state;
  const active = document.activeElement;
  if (!page || drafts.size || store.busy() || document.querySelector('dialog[open]')) return;
  if (active?.closest?.('.rv-composer') && !active.classList.contains('rv-reply')) return;
  await savedLoad;
  const next = positioned(await store.load(page), pageKeys);
  if (state.page !== page || stampOf(next) === stampOf(saved)) return;
  saved = next;
  threadHooks.redraw();
}

async function step(delta) {
  const i = pages.findIndex((p) => p.path === state.page);
  const next = pages[Math.min(pages.length - 1, Math.max(0, i + delta))];
  if (next && next.path !== state.page) {
    await leavePage();
    state.page = next.path;
    loadPage();
  }
}

function frameKeys(e) {
  const t = e.target;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  if (e.code === 'Space' && state.mode === 'flip') {
    e.preventDefault();
    state.show = state.show === 'std' ? 'cmp' : 'std';
    layout();
  } else if ((e.key === 'n' || e.key === 'N') && !e.altKey && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    setNoteMode(!notes.adding);
  } else if (e.key === 'Escape' && notes.adding) {
    setNoteMode(false);
  } else if (e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    e.preventDefault();
    step(e.key === 'ArrowLeft' ? -1 : 1);
  }
}

function whenReady(side) {
  // (the live copy is a finished page: nothing loads in it)
  if (side === 'live') return Promise.resolve();
  const d = doc(side);
  const started = Date.now();
  return new Promise((resolve) => {
    const check = () => {
      const sections = [...d.querySelectorAll('main .section')];
      const loaded = sections.length && sections.every((s) => s.dataset.sectionStatus === 'loaded');
      if (loaded || Date.now() - started > READY_TIMEOUT) resolve();
      else window.setTimeout(check, 250);
    };
    check();
  });
}

/*
 * the pages' labels (Migrated, Screenshot, …) fade out while the pointer is on them (and a little
 * around), so what is behind them shows; clicks always went through them
 */
const AWAY = 14;
function labelsAt(x, y) {
  document.querySelectorAll('.rv-frame .rv-tag').forEach((tag) => {
    if (!tag.offsetParent) return;
    const r = tag.getBoundingClientRect();
    const near = x !== null && x >= r.left - AWAY && x <= r.right + AWAY
      && y >= r.top - AWAY && y <= r.bottom + AWAY;
    tag.classList.toggle('rv-tag-away', near);
  });
}
/** a point in a frame (its own pixels) → the tool's window */
function fromFrame(side, x, y) {
  const f = frames[side];
  const r = f.getBoundingClientRect();
  const k = f.offsetWidth ? r.width / f.offsetWidth : 1;
  return [r.left + x * k, r.top + y * k];
}

async function onFrameLoad(side) {
  ready[side] = false;
  const d = doc(side);
  if (!d) return;
  // (the live frame before its first copy is an empty page)
  if (side === 'live' && !live.url) return;
  d.addEventListener('mousemove', (e) => labelsAt(...fromFrame(side, e.clientX, e.clientY)), { passive: true });
  d.documentElement.addEventListener('mouseleave', () => labelsAt(null, null));
  await whenReady(side);
  const style = d.createElement('style');
  style.textContent = '.rv-hl { outline: 3px solid #ffb500 !important; outline-offset: 2px; }';
  d.head.append(style);
  win(side).addEventListener('scroll', () => {
    if (Date.now() < quietUntil[side]) return;
    window.requestAnimationFrame(() => syncFrom(side));
  }, { passive: true });
  d.addEventListener('keydown', frameKeys);
  // the live copy's links: the real page, in a new tab (the copy itself can't navigate)
  if (side === 'live') {
    d.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      e.preventDefault();
      if (a && /^https?:/.test(a.href)) window.open(a.href, '_blank', 'noopener');
    });
  }
  new ResizeObserver(scheduleRebuild).observe(d.body);
  ready[side] = true;
  rebuildAnchors();
  // late content (fragments, lazy images) moves things: rebuild once more
  window.setTimeout(rebuildAnchors, 2500);
  if (side !== 'std') return;
  notes.attach();
  // (its pins' size: set by the layout, now that the frame has its page)
  layout();
  setNoteMode(notes.adding);
  if (PANEL) $('.rv-blocks').replaceChildren(el('li', { class: 'rv-none' }, 'Preparing the variants…'));
  const review = PANEL ? await whenSwitcher() : null;
  if (review) {
    d.addEventListener('std-review-change', () => {
      scheduleRebuild();
      listBlocks();
      notes.render();
    });
    await applySaved(review);
  }
  listBlocks();
  // opened from the results at a note (?note=<id>): show its pin, once
  const wanted = params.get('note');
  if (wanted && !noteShown) {
    noteShown = true;
    await savedLoad;
    window.setTimeout(() => noteHooks.select(wanted), 600);
  }
  // opened from the AOE summary at a block (?block=s1b0) or a text section (?section=s3): once
  // (links from the summary may name a block or section by its key: known once the page loaded)
  if (params.get('block') || params.get('section')) await savedLoad;
  const block = params.get('block') && toPosition(params.get('block'), pageKeys);
  const section = params.get('section') && toPosition(params.get('section'), pageKeys);
  if (review && (block || section) && !targetShown) {
    targetShown = true;
    const on = (v) => (block ? review.highlight(block, v) : review.highlightSection(section, v));
    // the page may still settle (late blocks, the first sync) and move back: scroll again until
    // the target stays near the top, at most a few times
    const show = (tries) => {
      if (block) review.reveal(block);
      else review.revealSection(section);
      window.setTimeout(() => {
        const target = d.querySelector('.rv-hl');
        const top = target ? target.getBoundingClientRect().top : 0;
        if ((top < 0 || top > win('std').innerHeight / 2) && tries > 1) show(tries - 1);
        else window.setTimeout(() => on(false), 2500);
      }, 1500);
    };
    window.setTimeout(() => {
      on(true);
      show(4);
    }, 600);
  }
}

/* ---------- start ---------- */

/** the filter button's icon (a funnel) */
function funnelIcon() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'rv-funnel');
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', 'M3 5h18l-7 8v6l-4 2v-8z');
  svg.append(path);
  return svg;
}

/** a page with its status and latest activity (the overview) */
const withInfo = (p) => {
  const i = infoOf.get(p.path);
  return { ...p, state: i?.state || 'unreviewed', last: i?.last || null };
};

/** what the filters show, in words ('' for none) */
function filterWords(f = getFilters()) {
  return [
    f.search.trim() ? `"${f.search.trim()}"` : '',
    f.states.length ? f.states.map(stateName).join(', ') : '',
    f.templates.length ? `template ${f.templates.join(', ')}` : '',
    f.batches.length ? f.batches.map((b) => (b === 'none' ? 'no batch' : `batch ${b}`)).join(', ') : '',
    f.groups.length ? f.groups.map((g) => (g === 'none' ? 'no group' : `group ${g}`)).join(', ') : '',
    f.reps ? 'representatives' : '',
    f.areas.length ? f.areas.map(areaLabel).join(', ') : '',
    f.owners.length ? `owner ${f.owners.map((o) => ownerChoices().find((c) => c.value === o)?.label || o).join(', ')}` : '',
    f.tags.length ? `tag ${f.tags.map((t) => (t === 'none' ? 'none' : tagLabel(t))).join(', ')}` : '',
    f.checks.length ? `QA checklist: ${checkFilterWords(f)}` : '',
  ].filter(Boolean).join(' · ');
}

/**
 * the pages the filters let through, in the chosen order (the same filters as the status page,
 * batches.js), the picker's list and the filter button
 */
function applyFilters() {
  const f = getFilters();
  const through = allPages.map(withInfo).filter((p) => matches(p, orgOf.get(p.path), f));
  pages = sortPages(through, f.order, me.role);
  const n = filtersSet(f);
  const summary = $('.rv-filter summary');
  summary.replaceChildren(funnelIcon(), 'Filter', n ? el('span', { class: 'rv-filter-n' }, String(n)) : '');
  summary.classList.toggle('rv-filter-on', n > 0);
  summary.title = n ? `Showing: ${filterWords(f)} (${ORDERS[f.order]})` : `All pages (${ORDERS[f.order]}): filter them`;
  const i = pages.findIndex((p) => p.path === state.page);
  $('.rv-count').textContent = i >= 0 ? `${i + 1} / ${pages.length}` : `– / ${pages.length}`;
  $('.rv-count').title = i >= 0 ? 'Where this page is in the list the filters show' : 'This page is not among the pages the filters show';
  picker?.update();
}

/**
 * the filter popover: the same filters as the status page (batches.js, shared with it): a search,
 * states, the sort, then batches, tags, groups, owners, the QA checklist, templates, areas and
 * representatives only (the Status page panel's order); Clear all
 */
function filterPanel() {
  const f = getFilters();
  const set = (change) => {
    setFilters(change);
    applyFilters();
    // (the line on top says how many filters are on, whichever control changed them)
    const on = filtersSet();
    const top = $('.rv-filter-top b');
    if (top) top.textContent = on ? `Filtered: ${on}` : 'No filter';
    $('.rv-filter-clear')?.toggleAttribute('disabled', !on);
  };
  const numbers = [...new Set(allPages.map((p) => orgOf.get(p.path)?.batch).filter(Boolean))]
    .sort((a, b) => a - b);
  const count = (b) => allPages.filter((p) => (orgOf.get(p.path)?.batch || 'none') === b).length;
  const select = (name, value, choices, onchange) => {
    const sel = el('select', { 'aria-label': name, onchange: (e) => onchange(e.target.value) }, ...choices.map(([v, t]) => el('option', { value: v }, t)));
    sel.value = value;
    return sel;
  };
  const areas = [...new Set(allPages.map((p) => areaOf(p.path)))].sort();
  const templates = [...new Set(allPages.map((p) => p.template).filter(Boolean))].sort();
  const groups = [...new Set(allPages.map((p) => orgOf.get(p.path)?.group).filter(Boolean))]
    .sort(compareGroups);
  const n = (test) => allPages.filter((p) => test(p, orgOf.get(p.path) || {})).length;
  // (several choices each, with a search box: 15 Dec 2026, multiselect.js)
  const multi = (name, list, choices, { toValue = (v) => v } = {}) => multiSelect({
    name, choices, picked: f[list].map(String), inline: true, cls: `rv-f-${list}`, onChange: (values) => set({ [list]: values.map(toValue) }),
  }).el;
  const stateCount = (st) => allPages.filter((p) => withInfo(p).state === st).length;
  const search = el('input', {
    type: 'search', class: 'rv-filter-search', placeholder: 'Words of the title or path, or paste a page address', 'aria-label': 'Search for pages: words of the title or path, or a stryker.com or migrated page address', title: 'Words of the title or path; or paste whole addresses: the stryker.com page or the migrated one (several: each of them)', value: f.search,
  });
  search.addEventListener('input', () => set({ search: search.value }));
  const states = STATE_ORDER[me.role === 'aoe' ? 'aoe' : 'reviewer'].filter((st) => st !== 'unpublished')
    .map((st) => el('label', { class: 'rv-check rv-filter-state' }, el('input', {
      type: 'checkbox',
      ...(f.states.includes(st) ? { checked: '' } : {}),
      onchange: (e) => {
        const now = getFilters().states.filter((x) => x !== st);
        set({ states: e.target.checked ? [...now, st] : now });
      },
    }), el('span', { class: `rv-dot st-${st}` }), `${stateName(st)} (${stateCount(st)})`));
  // (19 Dec 2026: the same order and words as the Status page's panel: Search for page(s), then
  // Batch, Tag, Group, Owner, QA checklist, Template, Area, then the switch; the statuses (the
  // Status page's tiles) and the sort after the search)
  $('.rv-filter-body').replaceChildren(...[
    el('div', { class: 'rv-filter-top' }, el('b', {}, filtersSet(f) ? `Filtered: ${filtersSet(f)}` : 'No filter'), el('button', {
      type: 'button',
      class: 'rv-btn-light rv-filter-clear',
      ...(filtersSet(f) ? {} : { disabled: '' }),
      title: 'Every filter off (the sort stays); the status page\'s filters are the same',
      onclick: () => {
        clearFilters();
        applyFilters();
        filterPanel();
      },
    }, 'Clear all filters')),
    el('p', { class: 'rv-filter-note' }, 'The same filters as on the status page (the view open there): a change here shows there too.'),
    el('p', { class: 'rv-filter-head' }, 'Search for page(s)'),
    search,
    el('p', { class: 'rv-filter-head' }, 'Status (none ticked: all)'),
    el('div', { class: 'rv-filter-states' }, ...states),
    el('p', { class: 'rv-filter-head' }, 'Sort'),
    select('Sort', f.order, Object.entries(ORDERS), (v) => set({ order: v })),
    el('p', { class: 'rv-filter-head' }, 'Filters'),
    numbers.length ? multi('Batch', 'batches', [
      ...numbers.map((b) => ({ value: String(b), label: `Batch ${b} (${count(b)})`, short: `Batch ${b}` })),
      { value: 'none', label: `No batch (${count('none')})`, short: 'no batch' },
    ], { toValue: (v) => (v === 'none' ? 'none' : Number(v)) }) : null,
    // (colour tags, 7 Dec 2026: shared with the status page)
    multi('Tag', 'tags', [
      ...TAG_COLOURS.map((c) => ({
        value: c, label: `${tagLabel(c)} (${n((p, o) => o.tags?.includes(c))})`, short: tagLabel(c), dot: TAG_HEX[c],
      })),
      { value: 'none', label: `No tag (${n((p, o) => !o.tags?.length)})`, short: 'no tag' },
    ]),
    multi('Group', 'groups', [
      ...groups.map((g) => ({ value: g, label: `${groupName(g, groupInfo)} (${n((p, o) => o.group === g)})`, short: g })),
      { value: 'none', label: `In no group (${n((p, o) => !o.group)})`, short: 'no group' },
    ]),
    // (owners, 2 Dec 2026: shared with the status page)
    multi('Owner', 'owners', ownerChoices()),
    // (the QA checklist, 14 Dec 2026: shared with the status page)
    el('p', { class: 'rv-filter-head' }, 'QA checklist'),
    checkFilter(f, (change) => {
      set(change);
      filterPanel();
    }, (c) => allPages.filter((p) => !orgOf.get(p.path)?.checks?.[c]).length),
    templates.length ? multi('Template', 'templates', templates.map((t) => ({ value: t, label: `${t} (${n((p) => p.template === t)})`, short: t }))) : null,
    multi('Area', 'areas', areas.map((a) => ({ value: a, label: `${areaLabel(a)} (${n((p) => areaOf(p.path) === a)})`, short: areaLabel(a) }))),
    el('label', { class: 'rv-check' }, el('input', {
      type: 'checkbox',
      ...(f.reps ? { checked: '' } : {}),
      onchange: (e) => set({ reps: e.target.checked }),
    }), 'Only representative pages (one per group)'),
  ].filter(Boolean));
}

/**
 * Render's warning (without the extension): a badge, and on hover or focus what Render is not,
 * and how to see the real page (the Extension button, top right)
 */
function renderWarning() {
  const b = $('[data-cmp="live"]');
  if (!b) return;
  const tip = el(
    'span',
    { class: 'rv-render-tip', id: 'rv-render-tip', 'aria-hidden': 'true' },
    el('b', {}, 'May not always be 1:1 with the live site. '),
    `Render is the ${SOURCE_NAME} page as the review backend draws it now: it can differ from the real page (menus, tabs and carousels don't move, and some parts may look different). For the real, interactive page, install the review extension (⬇ Extension, at the top right), then choose Live.`,
  );
  b.removeAttribute('title');
  b.setAttribute('aria-describedby', tip.id);
  b.replaceChildren('Render', el('span', { class: 'rv-render-badge', 'aria-hidden': 'true' }, '!'), tip);
}

/**
 * the source shot box as a dropdown (30 Nov 2026): Screenshot works as before; the triangle
 * joined to it (always there) opens the shots of the page (their dates, which one is shown,
 * Refresh for the AOE team, what the change check found). Closes on Esc, on a click anywhere else
 * (in the pages too) and when another view is chosen.
 */
function setUpShotMenu() {
  const shot = $('[data-cmp="src"]');
  if (!shot) return;
  const body = el('div', { class: 'rv-shotbox-body' });
  const menu = el(
    'div',
    {
      class: 'rv-shotbox rv-shot-menu', id: 'rv-shot-menu', role: 'dialog', 'aria-label': 'Source shot', hidden: '',
    },
    el('h3', {}, 'Source shot'),
    body,
  );
  const chevron = el('button', {
    type: 'button',
    class: 'rv-btn rv-shot-more',
    'aria-haspopup': 'dialog',
    'aria-expanded': 'false',
    'aria-controls': menu.id,
    title: 'The source shot: its date, the earlier shots, a new one',
    'aria-label': 'Source shot: dates and refresh',
  }, el('span', { class: 'rv-caret', 'aria-hidden': 'true' }, '▾'));
  const place = () => {
    const r = chevron.getBoundingClientRect();
    menu.style.top = `${Math.round(r.bottom + 6)}px`;
    menu.style.left = `${Math.round(Math.max(8, Math.min(r.left, window.innerWidth - menu.offsetWidth - 8)))}px`;
  };
  const show = (on) => {
    menu.hidden = !on;
    chevron.setAttribute('aria-expanded', String(on));
    if (on) {
      renderShotBox();
      place();
    }
  };
  chevron.addEventListener('click', () => show(menu.hidden));
  document.addEventListener('mousedown', (e) => {
    if (!menu.hidden && !menu.contains(e.target) && !chevron.contains(e.target)) show(false);
  });
  // (a click in one of the pages goes to its frame, not here: the tool loses the focus to it)
  window.addEventListener('blur', () => {
    window.setTimeout(() => {
      if (!menu.hidden && document.activeElement?.tagName === 'IFRAME') show(false);
    }, 0);
  });
  // (another view chosen: the box closes)
  document.querySelectorAll('[data-cmp]').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.cmp !== 'src') show(false);
  }));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) {
      show(false);
      chevron.focus();
    }
  });
  window.addEventListener('resize', () => { if (!menu.hidden) place(); });
  shot.after(chevron);
  document.body.append(menu);
}

/** the toolbar and the panels of this review (config.js) */
function setUpShell() {
  document.title = REVIEW.title;
  // the batch / area filter by the page picker, the page's batch by its status badge
  const filter = el(
    'details',
    { class: 'rv-filter' },
    el('summary', { title: 'Filter and order the pages (the same filters as the status page)' }, funnelIcon(), 'Filter'),
    el('div', { class: 'rv-filter-body' }),
  );
  filter.addEventListener('toggle', () => {
    if (filter.open) filterPanel();
  });
  $('.rv-count').after(filter);
  // the page in a new tab, above its pane (3 Dec 2026): the migrated page and its document in DA
  // (the AOE team's) over it, the as-is copy (where the review has one) and the source over the
  // other one
  const link = (open, text, title, extra = '') => el('a', {
    class: `rv-open-link${extra}`, 'data-open': open, target: '_blank', rel: 'noopener', title,
  }, text);
  $('.rv-sb-links-std').replaceChildren(
    link('eds', 'EDS ↗', `The ${BASE_WORD} page (EDS) in a new tab`),
    link('da', 'DA ↗', 'Edit the page\'s document in Document Authoring (a new tab)', ' rv-aoe-only'),
  );
  $('.rv-sb-links-cmp').replaceChildren(...[
    REVIEW.compare.includes('rs') ? link('rs', 'As-is ↗', 'The as-is page (as migrated, before standardisation) in a new tab') : null,
    link('src', 'Source ↗', 'The stryker.com page in a new tab'),
  ].filter(Boolean));

  // the page picker: the page's title and short path; its list right below it (picker.js)
  picker = mountPicker($('.rv-pick-box'), {
    list: () => pages.map((p) => ({ ...p, stateLabel: stateName(p.state) })),
    total: () => allPages.length,
    paths: () => allPages.map((p) => p.path),
    current: () => state.page,
    find: (path) => allPages.find((p) => p.path === path),
    go: (path) => leavePage().then(() => {
      state.page = path;
      loadPage();
    }),
    filters: () => filterWords(),
    clear: () => {
      clearFilters();
      applyFilters();
    },
    extra: (p) => orgLines(orgOf.get(p.path)),
  });
  // the widths
  const widths = $('[aria-label="Viewport"]');
  widths.replaceChildren(...REVIEW.widths.map((w) => el('button', {
    type: 'button', class: 'rv-btn', 'data-vp': String(w.vp), title: `${w.label}, ${w.vp} px wide`,
  }, w.label)));
  // the compare options: only this review's (one alone stays, as what the page is compared with)
  document.querySelectorAll('[data-cmp]').forEach((b) => {
    // (Representative: every review; it shows for pages of a group only)
    const keep = REVIEW.compare.includes(b.dataset.cmp) || b.dataset.cmp === 'rep' || (b.dataset.cmp === 'real' && HAS_REAL);
    // (Render: not with the extension, which shows the real page: Live)
    if (!keep || (b.dataset.cmp === 'live' && HAS_REAL)) b.remove();
  });
  if (!REVIEW.compare.includes('rs')) panes.rs.remove();
  if (!REVIEW.compare.includes('live') || HAS_REAL) panes.live.remove();
  else renderWarning();
  if (!HAS_REAL) panes.real.remove();
  // (Live takes notes with an extension that captures the window: outlined in note mode)
  else if (HAS_CAPTURE) panes.real.classList.add('rv-notable');
  panes.std.querySelector('.rv-tag').textContent = BASE_LABEL;
  panes.std.querySelector('iframe').title = `${BASE_LABEL} page`;
  document.querySelectorAll('[data-mode]').forEach((b) => {
    b.title = b.title.replace(/the standard page/g, `the ${BASE_WORD} page`);
  });
  $('[data-action="note"]').title = REVIEW.compare.includes('src')
    ? `Then drag a box around what the note is about, on the ${BASE_WORD} page or the source: the screenshot, Render or Live (N; Esc to stop)`
    : `Then drag a box around what the note is about, on the ${BASE_WORD} page (N; Esc to stop)`;
  // the source shot box (its history, Refresh): a dropdown from the chevron after Screenshot
  setUpShotMenu();
  if (!PANEL) $('.rv-panel-left').remove();
}

/**
 * the Extension button (top bar, before the name; everyone's): what the review extension does,
 * whether it is installed here (or a newer one is out), how to install it, the download; under
 * the button
 */
function setUpExtensionButton() {
  const body = el('div', { class: 'rv-ext-body' });
  const box = el(
    'details',
    { class: 'rv-ext' },
    el('summary', { title: 'The review extension: the real, clickable stryker.com page here (Live)' }, '⬇ Extension'),
    body,
  );
  const draw = async () => {
    const offer = await latest();
    const s = stateText(installed(), offer);
    box.querySelector('summary').classList.toggle('rv-ext-update', s.state === 'update');
    body.replaceChildren(
      el('p', { class: 'rv-filter-head' }, 'Live stryker.com: the review extension'),
      el('p', { class: 'rv-ext-about' }, ABOUT),
      el('p', { class: `rv-ext-state rv-ext-${s.state}` }, s.text),
      downloadButton('rv-ext-download'),
      el('p', { class: 'rv-filter-head' }, 'Install it'),
      steps(),
      el('p', { class: 'rv-ext-note' }, NOTE),
    );
  };
  box.addEventListener('toggle', () => {
    if (box.open) draw();
  });
  // (closes on a click elsewhere or Esc)
  document.addEventListener('mousedown', (e) => {
    if (box.open && !box.contains(e.target)) box.open = false;
  });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') box.open = false;
  });
  $('.rv-appbar .ui-who').before(box);
  // (an update out: the button says so, before it is opened)
  latest().then((offer) => {
    if (stateText(installed(), offer).state === 'update') box.querySelector('summary').classList.add('rv-ext-update');
  });
  return box;
}

async function start() {
  setUpShell();
  // the two panels fold to a strip (kept per browser); the page view takes the space
  document.querySelectorAll('.rv-collapse').forEach((button) => {
    const panel = button.closest('.rv-panel');
    const key = storageKey(`panel-${button.dataset.panel}`);
    const fold = (folded) => {
      panel.classList.toggle('rv-collapsed', folded);
      button.setAttribute('aria-expanded', String(!folded));
      button.textContent = (button.dataset.panel === 'left') === folded ? '›' : '‹';
      button.title = folded ? 'Show this panel' : 'Hide this panel';
      window.localStorage.setItem(key, folded ? '1' : '');
      layout();
    };
    fold(window.localStorage.getItem(key) === '1');
    button.addEventListener('click', () => fold(!panel.classList.contains('rv-collapsed')));
  });
  // the right panel's width: drag its left edge (kept per browser)
  const rightPanel = $('.rv-panel-right');
  const WIDTH_KEY = storageKey('panel-right-width');
  const keptWidth = Number(window.localStorage.getItem(WIDTH_KEY));
  if (keptWidth) rightPanel.style.setProperty('--rv-panel-right', `${keptWidth}px`);
  $('.rv-resize').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    document.body.classList.add('rv-resizing');
    let { width } = rightPanel.getBoundingClientRect();
    const move = (ev) => {
      // (between 260 px and what leaves the page view 480 px)
      const most = Math.max(260, window.innerWidth - 480);
      width = Math.round(Math.min(Math.max(window.innerWidth - ev.clientX, 260), most));
      rightPanel.style.setProperty('--rv-panel-right', `${width}px`);
      layout();
    };
    const up = () => {
      document.body.classList.remove('rv-resizing');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.localStorage.setItem(WIDTH_KEY, String(width));
      layout();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  });
  // a new message redraws the panels that show chats; the panels keep their place, and a message
  // box being typed in keeps its focus and cursor (its text: kept in the browser, `typing`)
  threadHooks.redraw = () => {
    const right = $('.rv-panel-right');
    const top = right.scrollTop;
    const active = document.activeElement;
    const chat = active?.classList?.contains('rv-reply') ? active.closest('[data-chat]')?.dataset.chat : null;
    const at = chat ? [active.selectionStart, active.selectionEnd] : null;
    listBlocks();
    renderPageBox();
    notes.setNotes(savedNotes());
    renderNotes();
    right.scrollTop = top;
    settleChats();
    sendingHooks.update();
    if (chat) {
      const area = document.querySelector(`[data-chat="${CSS.escape(chat)}"] textarea.rv-reply`);
      if (area) {
        area.focus();
        area.setSelectionRange(...at);
      }
    }
  };
  statusHooks.render = renderPageStatus;
  filterHooks.apply = applyFilters;
  if (!PREVIEW) {
    $('.rv-blocked').hidden = false;
    return;
  }
  Object.keys(frames).forEach((side) => {
    if (side === 'std' || side === 'rep' || REVIEW.compare.includes(side)) frames[side].addEventListener('load', () => onFrameLoad(side));
  });
  // (the page of the address: its reviews and document asked for now, not after the page list)
  if (state.page) {
    early = { page: state.page, saved: store.load(state.page), keys: keysOf(state.page) };
  }
  allPages = await loadPages();
  // (the first page of a group without a chosen representative: among the pages shown)
  const organisation = await loadOrganisation(allPages.map((p) => p.path));
  orgOf = organisation.org;
  groupInfo = organisation.body?.groups || {};
  infoOf = new Map((organisation.body?.pages || []).map((p) => [p.page, p]));
  applyFilters();
  showRepChoice();
  // (the status page changed the filters, in another tab)
  onFiltersChange(() => {
    applyFilters();
    if ($('.rv-filter').open) filterPanel();
  });
  if (PANEL) {
    const groupsResp = await fetch('./groups.json');
    GROUPS = groupsResp.ok ? (await groupsResp.json()).groups : {};
  }
  if (!state.page && pages.length) state.page = pages[0].path;

  document.querySelectorAll('[data-action="prev"], [data-action="next"]').forEach((b) => b.addEventListener('click', () => step(b.dataset.action === 'prev' ? -1 : 1)));
  $('[data-action="note"]').addEventListener('click', () => setNoteMode(!notes.adding));
  // (the outlines' toggle: also in note mode; that choice stays afterwards)
  $('.rv-notes-toggle')?.addEventListener('click', () => {
    outlines.chosen = !outlines.shown;
    showOutlines(outlines.chosen);
  });
  document.querySelectorAll('[data-vp]').forEach((b) => b.addEventListener('click', () => {
    if (state.vp === Number(b.dataset.vp)) return;
    state.vp = Number(b.dataset.vp);
    layout();
    scheduleRebuild();
    loadSnapshot();
    loadLive();
  }));
  document.querySelectorAll('[data-cmp]').forEach((b) => b.addEventListener('click', () => {
    state.cmp = b.dataset.cmp;
    layout();
    // (the source's notes on the view shown: the screenshot, or the layer over Live / Render)
    notes.render();
    rebuildAnchors();
    syncFrom('std');
    loadLive();
    loadReal();
    loadRep();
  }));
  // the real page's bridge (the review extension): where its texts and images are, its scrolling
  window.addEventListener('message', (e) => {
    if (!HAS_REAL || e.origin !== REAL_ORIGIN || !e.data?.reviewLive) return;
    if (e.source !== frames.real.contentWindow) return;
    const m = e.data;
    // (where it is scrolled to: its scroll and description messages only. A pointer message's y
    // is the pointer's place in the window, not the scroll: read as the scroll, the notes' layer
    // moved against the pointer and a Live note's area was measured from it, 16 Dec 2026)
    if (m.type === 'scroll' || m.type === 'leaves') {
      real.y = Number(m.y) || 0;
      real.h = Number(m.h) || real.h;
      placeOverlay('real');
    }
    if (m.type === 'leaves' && state.cmp === 'real') window.requestAnimationFrame(() => notes.render());
    // (its whole height: for Scroll Sync's ends)
    if (m.height) real.height = Number(m.height);
    if (m.type === 'leaves') {
      real.leaves = Array.isArray(m.leaves) ? m.leaves : [];
      real.at = m.url || '';
      ready.real = true;
      const elsewhere = real.url && real.at && real.at.split('#')[0] !== real.url.split('#')[0];
      panes.real.querySelector('.rv-tag').textContent = elsewhere ? 'Live stryker.com: another page (clicked through)' : 'Live stryker.com';
      rebuildAnchors();
      if (!real.synced) {
        real.synced = true;
        syncFrom('std');
      }
    } else if (m.type === 'scroll' && Date.now() >= quietUntil.real) {
      window.requestAnimationFrame(() => syncFrom('real'));
    } else if (m.type === 'pointer') {
      real.pointer = true;
      if (m.out) labelsAt(null, null);
      else labelsAt(...fromFrame('real', Number(m.x) || 0, Number(m.y) || 0));
    }
  });
  // (an older extension doesn't say where the pointer is: its label goes while the pointer is
  // on the page)
  frames.real?.addEventListener('mouseenter', () => {
    if (!real.pointer) panes.real.querySelector('.rv-tag').classList.add('rv-tag-away');
  });
  frames.real?.addEventListener('mouseleave', () => labelsAt(null, null));
  document.addEventListener('mousemove', (e) => labelsAt(e.clientX, e.clientY), { passive: true });
  stage.addEventListener('mouseleave', () => labelsAt(null, null));
  frames.real?.addEventListener('load', () => {
    frames.real.contentWindow?.postMessage({ reviewLive: true, type: 'hello' }, REAL_ORIGIN);
  });
  panes.live?.querySelector('.rv-live-again').addEventListener('click', () => loadLive(true));
  scroller.addEventListener('scroll', () => {
    if (Date.now() < quietUntil.src) return;
    window.requestAnimationFrame(() => syncFrom('src'));
  }, { passive: true });
  document.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => {
    state.mode = b.dataset.mode;
    layout();
    scheduleRebuild();
  }));
  $('.rv-opacity input').addEventListener('input', (e) => {
    state.opacity = Number(e.target.value);
    layout();
  });
  $('.rv-sync').addEventListener('change', (e) => {
    state.sync = e.target.checked;
    if (state.sync) syncFrom('std');
  });
  const name = $('.rv-reviewer');
  name.value = window.localStorage.getItem(NAME_KEY) || '';
  name.addEventListener('change', () => {
    window.localStorage.setItem(NAME_KEY, name.value.trim());
    if (name.value.trim()) $('.rv-name').classList.remove('rv-need');
  });
  // with the review backend the name is the one of the review link, not typed
  store.identity?.then((who) => {
    if (!who) return;
    me.name = who.name;
    me.role = who.role || 'reviewer';
    helpHooks.setRole(me.role, who.name);
    // (the order "what waits for me first" depends on the side)
    if (allPages.length) applyFilters();
    document.body.classList.toggle('rv-role-aoe', me.role === 'aoe');
    threadHooks.redraw();
    name.value = me.role === 'aoe' ? `${who.name} (AOE)` : who.name;
    name.readOnly = true;
    name.title = `From your review link${who.expires ? `, valid until ${when(who.expires)}` : ''}`;
    $('.rv-name').classList.remove('rv-need');
  });
  window.addEventListener('beforeunload', (e) => {
    // changes still on their way to the review service
    window.clearTimeout(flushing);
    if (drafts.size) saveAll();
    if (!drafts.size && !store.busy()) return;
    e.preventDefault();
    e.returnValue = '';
  });
  $('.rv-retry').addEventListener('click', () => store.retry());
  // each message's sending state, in place
  sendingHooks.update = () => {
    document.querySelectorAll('[data-sending]').forEach((span) => {
      const [item, kind] = splitKey(span.dataset.sending);
      const st = sendingOf(item, kind);
      span.textContent = { sending: 'sending…', failed: 'not sent: Retry above' }[st] || '';
      span.className = `rv-msg-state${st ? ` rv-msg-${st}` : ''}`;
    });
  };
  document.addEventListener('keydown', frameKeys);
  window.addEventListener('resize', () => {
    layout();
    scheduleRebuild();
  });
  layout();
  loadPage();
  // the open page kept up to date (live.js)
  keepFresh(refreshSaved);
  Object.assign(helpHooks, mountBar('review', $('.rv-appbar')));
  // (whether the changes are saved: in the top bar, between the tools and who you are; 3 Dec 2026)
  $('.rv-appbar .ui-nav')?.after($('.rv-status'));
  setUpExtensionButton();
  if (me.name) helpHooks.setRole(me.role, me.name);
}

start();
