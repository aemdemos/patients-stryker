/*
 * Review tool: pinned QA notes on the standard page. In note mode a click on the page drops a pin;
 * the pin is tied to the nearest text run or image (its sync.js key and the spot inside its box),
 * so it keeps its place when the page reflows or a block changes variant; without one, the page
 * position is kept. Pins live in the standard frame's document (they scroll with it); the shell
 * owns the editor, the list and saving.
 * A note: { id, created, vp, cat, status: open | resolved, anchor: { key, fx, fy } | null,
 *   at: { x, y }, deleted } (since 25 Nov 2026 no text of its own: its chat's first message says
 *   what it is about; older notes keep their `text`). A deleted note (30 Nov 2026) is folded away
 *   in the list, its pin hidden, until someone opens it on their side (shown: true, the shell's).
 * On the source (25 Nov 2026): side 'src', shot (the screenshot's version id, 'first' for the
 * first shots), at: { x, y } in that screenshot's pixels at its width: for what the source has and
 * the migrated page hasn't. Its pin is on that screenshot only (fixed: it never moves).
 * Its number is its place among every note of
 *   the page by creation, deleted ones included, so "note 4" stays note 4 for good.
 * An area (30 Nov 2026): box { x, y, w, h } in its side's units (the page's px; the screenshot's
 *   px), the area the person marked, drawn as a dashed outline with the number at its corner; its
 *   anchor and `at` are the area's starting corner (where the drag began), so it follows the page
 *   like a pin. span: the area went across both sides (its picture shows both). Older notes:
 *   pins, as before.
 * The other side's part of an area across both sides (1 Dec 2026): part { side ('std' | 'src'),
 *   box, at (its top left corner), and on the migrated page its anchor; on the screenshot its
 *   shot }, in that side's px: drawn there too, with the note's number (notes saved before keep
 *   their outline on the starting side only).
 */
import { TEXT, keyOf, findKey } from './sync.js';
import { NOTE_CATEGORIES } from './threads.js';

// (one list for the notes, the checklist and the summaries: threads.js)
export const CATEGORIES = NOTE_CATEGORIES;

const STYLE = `
#rv-pins { position: absolute; top: 0; left: 0; width: 0; height: 0; z-index: 2147483000; }
#rv-pins .rv-pin { position: absolute; display: grid; place-items: center; width: 26px; height: 26px;
  margin: -13px 0 0 -13px; border: 2px solid #fff; border-radius: 50%; background: #ffb500; color: #000;
  font: 700 12px/1 system-ui, sans-serif; box-shadow: 0 1px 4px rgb(0 0 0 / 45%); cursor: pointer;
  transform: scale(var(--rv-unscale, 1)); }
#rv-pins .rv-pin.rv-resolved { background: #1a7f37; color: #fff; opacity: 0.75; }
#rv-pins .rv-pin.rv-draft { border-style: dashed; background: #fff3d1; }
#rv-pins .rv-pin.rv-sel { outline: 3px solid #1f2328; outline-offset: 2px; }
#rv-pins .rv-area { position: absolute; box-sizing: border-box; border: 2px dashed #ffb500; background: rgb(255 181 0 / 8%); pointer-events: none; }
#rv-pins .rv-area.rv-resolved { border-color: #1a7f37; background: rgb(26 127 55 / 6%); }
#rv-pins .rv-area.rv-sel { border-style: solid; border-width: 3px; background: rgb(255 181 0 / 14%); }
#rv-pins .rv-area > .rv-pin { top: 0; left: 0; pointer-events: auto; }
#rv-pins .rv-area.rv-part > .rv-pin { opacity: 0.8; }
body.rv-notes-hidden #rv-pins > :not(.rv-draft, .rv-sel) { display: none; }
body.rv-adding, body.rv-adding * { cursor: crosshair !important; }
`;

/**
 * src (the source screenshot, in the shell): { page() (its element while a screenshot is shown,
 * else null), shot() (its version id), scrollTo(y), show(note) (to the note's screenshot, width,
 * comparison; resolves once it is there), blocked() (true: no pin on it now, e.g. while the
 * shell checks that it is still the live page's; 30 Nov 2026), onBlocked() (a click then) }
 */
export function createNotes({
  doc, vp, onPlace, onSelect, src = null,
}) {
  let notes = [];
  let adding = false;
  let draft = null;
  let selected = null;
  let attachedTo = null;
  // (the outlines hidden, 16 Dec 2026: while a note is being added, or by the toggle; the new
  // note's draft and the selected note stay)
  let hidden = false;

  const onSource = (n) => n.side === 'src';
  // (a deleted note's pin: only while it is opened on this side)
  const showing = (n) => !n.deleted || n.shown;
  const visible = () => notes.filter((n) => showing(n) && n.vp === vp() && !onSource(n));
  const onShot = () => notes.filter((n) => showing(n) && n.vp === vp() && onSource(n)
    && n.shot === src?.shot());
  // (areas across both sides: their part on the screenshot shown, on the migrated page)
  const partOn = (n, side) => n.part?.side === side
    && (side === 'std' || n.part.shot === src?.shot());
  const partsOn = (side) => notes.filter((n) => showing(n) && n.vp === vp() && partOn(n, side));
  // (a note's part as a note of its own for drawing: its box, corner and anchor)
  const asPart = (n) => ({
    ...n, box: n.part.box, at: n.part.at, anchor: n.part.anchor || null,
  });
  // (every note numbered, deleted ones too: a number never moves to another note)
  const byCreation = () => [...notes].sort((a, b) => (a.created < b.created ? -1 : 1));
  const numberOf = (id) => byCreation().findIndex((n) => n.id === id) + 1;

  /** the page position of a note: from its anchor when the anchor is on the page */
  function positionOf(d, note) {
    const win = d.defaultView;
    const el = note.anchor ? findKey(d, note.anchor.key) : null;
    if (el && el.getClientRects().length) {
      const r = el.getBoundingClientRect();
      return {
        x: r.left + win.scrollX + note.anchor.fx * r.width,
        y: r.top + win.scrollY + note.anchor.fy * r.height,
      };
    }
    return note.at;
  }

  /**
   * a note's mark at its spot (pos: where it is now, its starting corner for an area): a pin, or
   * the area's outline (kept within the page's width) with the pin at its top left corner
   */
  function markOf(d, note, n, extra, pos, pageWidth) {
    const state = `${note.status === 'resolved' ? ' rv-resolved' : ''}${extra}${selected === note.id ? ' rv-sel' : ''}`;
    const p = d.createElement('div');
    p.className = `rv-pin${state}`;
    p.textContent = n;
    p.title = `${CATEGORIES[note.cat] || ''}${note.words ? `: ${note.words}` : ''}`;
    p.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (note.id !== 'draft') onSelect(note.id);
    });
    if (!note.box) {
      p.style.left = `${pos.x}px`;
      p.style.top = `${pos.y}px`;
      return p;
    }
    // (the area moves with its starting corner: where the page has put that spot now)
    const left = pos.x + (note.box.x - note.at.x);
    const top = pos.y + (note.box.y - note.at.y);
    const area = d.createElement('div');
    area.className = `rv-area${state}`;
    area.style.left = `${Math.max(0, left)}px`;
    area.style.top = `${Math.max(0, top)}px`;
    area.style.width = `${Math.max(8, Math.min(note.box.w + Math.min(0, left), pageWidth - Math.max(0, left)))}px`;
    area.style.height = `${Math.max(8, note.box.h + Math.min(0, top))}px`;
    // (an area at the page's edge, e.g. a part across both sides: its pin kept inside, whole)
    if (left <= 13) p.style.left = '13px';
    if (top <= 13) p.style.top = '13px';
    area.append(p);
    return area;
  }

  /** the pins on the source screenshot (in the shell, inside its scaled page) */
  function renderSource() {
    const page = src?.page();
    if (!page) return;
    let box = page.querySelector(':scope > .rv-src-pins');
    if (!box) {
      box = document.createElement('div');
      box.className = 'rv-src-pins';
      page.append(box);
    }
    box.replaceChildren();
    box.classList.toggle('rv-notes-hidden', hidden);
    const pin = (note, n, extra = '') => box.append(markOf(document, note, n, extra, note.at, page.offsetWidth));
    onShot().forEach((note) => pin(note, numberOf(note.id)));
    partsOn('src').forEach((note) => pin(asPart(note), numberOf(note.id), ' rv-part'));
    if (draft && onSource(draft) && draft.vp === vp() && draft.shot === src.shot()) pin({ ...draft, id: 'draft' }, '+', ' rv-draft');
    if (draft && draft.vp === vp() && partOn(draft, 'src')) pin({ ...asPart(draft), id: 'draft' }, '+', ' rv-draft rv-part');
  }

  // a click on the source screenshot in note mode: its spot in the screenshot's pixels
  let sourcePage = null;
  function attachSource() {
    const page = src?.page();
    if (!page || sourcePage === page) return;
    sourcePage = page;
    page.addEventListener('click', (e) => {
      if (!adding || e.target.closest('.rv-src-pins')) return;
      // (not while the shell checks the screenshot against the live page: said, not placed)
      if (src.blocked?.()) {
        src.onBlocked?.();
        return;
      }
      const r = page.getBoundingClientRect();
      const scale = page.offsetWidth ? r.width / page.offsetWidth : 1;
      draft = {
        id: null,
        created: new Date().toISOString(),
        vp: vp(),
        cat: 'text',
        text: '',
        status: 'open',
        side: 'src',
        shot: src.shot(),
        anchor: null,
        at: {
          x: Math.round((e.clientX - r.left) / scale),
          y: Math.round((e.clientY - r.top) / scale),
        },
      };
      renderSource();
      onPlace(draft);
    });
  }

  function render() {
    attachSource();
    renderSource();
    const d = doc();
    if (!d || !d.body) return;
    let box = d.getElementById('rv-pins');
    if (!box) {
      box = d.createElement('div');
      box.id = 'rv-pins';
      d.body.append(box);
    }
    box.replaceChildren();
    d.body.classList.toggle('rv-notes-hidden', hidden);
    const width = d.documentElement.scrollWidth;
    const pin = (note, n, extra = '') => box.append(markOf(d, note, n, extra, positionOf(d, note), width));
    visible().forEach((note) => pin(note, numberOf(note.id)));
    partsOn('std').forEach((note) => pin(asPart(note), numberOf(note.id), ' rv-part'));
    if (draft && !onSource(draft) && draft.vp === vp()) pin({ ...draft, id: 'draft' }, '+', ' rv-draft');
    if (draft && draft.vp === vp() && partOn(draft, 'std')) pin({ ...asPart(draft), id: 'draft' }, '+', ' rv-draft rv-part');
  }

  /** the anchor of a click: the innermost text run or the image under it */
  function anchorAt(d, e) {
    const win = d.defaultView;
    const x = e.clientX + win.scrollX;
    const y = e.clientY + win.scrollY;
    const t = e.target;
    const holder = (t.closest && (t.closest('img') || t.closest(TEXT))) || null;
    let anchor = null;
    if (holder && !holder.closest('#rv-pins')) {
      const key = keyOf(holder);
      if (key && findKey(d, key) === holder) {
        const r = holder.getBoundingClientRect();
        anchor = {
          key,
          fx: r.width ? Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) : 0,
          fy: r.height ? Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) : 0,
        };
      }
    }
    return { anchor, at: { x: Math.round(x), y: Math.round(y) } };
  }

  /** once per frame document: the pins' style and the click of note mode */
  function attach() {
    const d = doc();
    // (a frame between two pages has no body yet: attached when its page has loaded)
    if (!d || !d.body || !d.head || attachedTo === d) return;
    attachedTo = d;
    const style = d.createElement('style');
    style.textContent = STYLE;
    d.head.append(style);
    d.addEventListener('click', (e) => {
      if (!adding || e.target.closest?.('#rv-pins')) return;
      e.preventDefault();
      e.stopPropagation();
      const { anchor, at } = anchorAt(d, e);
      draft = {
        id: null, created: new Date().toISOString(), vp: vp(), cat: 'text', text: '', status: 'open', anchor, at,
      };
      render();
      onPlace(draft);
    }, true);
    d.body.classList.toggle('rv-adding', adding);
    render();
  }

  /**
   * an area marked over the pages (the shell's layer, 30 Nov 2026): side 'std' (the migrated page:
   * client { x, y }, the starting corner in the frame's viewport, for its anchor) or 'src' (the
   * screenshot); at: the starting corner, box: the area, both in the side's px; span: across both;
   * part: the other side's part ({ side, box, at, and client on the migrated page }: 1 Dec 2026)
   */
  function placeArea({
    side, client, at, box, span, part = null, created = new Date().toISOString(),
  }) {
    // (the other side's part: on the migrated page tied to the text at its corner, like a pin; on
    // the screenshot to that screenshot)
    let other = null;
    if (span && part?.side === 'std' && doc()) {
      const d = doc();
      const target = d.elementFromPoint(part.client.x, part.client.y) || d.body;
      const { anchor } = anchorAt(d, { clientX: part.client.x, clientY: part.client.y, target });
      other = {
        side: 'std', box: part.box, at: part.at, anchor,
      };
    } else if (span && part?.side === 'src' && src?.page()) {
      other = {
        side: 'src', box: part.box, at: part.at, shot: src.shot(),
      };
    }
    const base = {
      id: null, created, vp: vp(), cat: 'text', text: '', status: 'open', box, ...(span ? { span: true } : {}), ...(other ? { part: other } : {}),
    };
    if (side === 'src') {
      draft = {
        ...base, side: 'src', shot: src?.shot(), anchor: null, at,
      };
    } else {
      const d = doc();
      if (!d) return null;
      const target = d.elementFromPoint(client.x, client.y) || d.body;
      const { anchor } = anchorAt(d, { clientX: client.x, clientY: client.y, target });
      draft = { ...base, anchor, at };
    }
    // (both sides drawn: the area's part may be on the other one)
    render();
    onPlace(draft);
    return draft;
  }

  return {
    attach,
    render,
    placeArea,
    setNotes(list) {
      notes = list;
      render();
    },
    // (every note, deleted ones too: the list folds those away)
    list: () => byCreation().map((n) => ({ ...n, n: numberOf(n.id) })),
    get adding() { return adding; },
    // (every note's outline and pin hidden, or shown again)
    setHidden(on) {
      hidden = !!on;
      render();
    },
    setAdding(on) {
      adding = on;
      doc()?.body?.classList.toggle('rv-adding', on);
      attachSource();
    },
    clearDraft() {
      draft = null;
      render();
    },
    // (the note selected, or null)
    get selected() { return selected; },
    /**
     * a note selected (its outline highlighted, shown on its page), or, when it is selected
     * already, no note any more (15 Dec 2026: a second click on the note, in the list or on its
     * number, takes the selection off: the selected note shows even with the outlines hidden)
     */
    async select(id) {
      if (id && id === selected) {
        selected = null;
        render();
        return;
      }
      selected = id;
      const note = notes.find((n) => n.id === id);
      // a note on the source: its screenshot, at its width, then its pin
      if (note && onSource(note) && src) {
        await src.show(note);
        render();
        src.scrollTo(note.at.y);
        return;
      }
      render();
      const d = doc();
      if (!d || !note) return;
      const { y } = positionOf(d, note);
      d.defaultView.scrollTo({ top: Math.max(0, y - d.defaultView.innerHeight / 3), behavior: 'smooth' });
    },
  };
}
