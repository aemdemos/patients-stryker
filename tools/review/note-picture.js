/*
 * A QA note's picture (30 Nov 2026): the area a person marked on the review page, as it looked
 * when the note was made, for the note's first message. Each side's part drawn from what the tool
 * has: the migrated page from its document (modern-screenshot, in vendor/, MIT, loaded
 * only here; Render's copy the same way), the Live page from the extension's capture of the
 * screen, the source screenshot cut from the screenshot's own pictures (its tiles); side by
 * side, where they were on screen, when the area spans both. Drawn at the pages' own size (1 px of
 * the picture = 1 px of the page at its width).
 * DOM and canvas only (no innerHTML).
 */
let lib = null;
const library = async () => {
  lib = lib || await import('./vendor/modern-screenshot.js');
  return lib;
};

/** a picture, loaded so that its pixels can be read (the storage allows any origin) */
function loadImage(url) {
  return new Promise((ok, no) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => ok(img);
    img.onerror = () => no(new Error(`a picture of the screenshot could not be read (${url.slice(0, 80)}…)`));
    img.src = url;
  });
}

/**
 * the elements drawn where they are on screen, not where the page has them (16 Dec 2026): fixed
 * ones and the top layer (an open modal dialog: stryker.com modals, the ProCare tile), outermost
 * first. Moved up to the area, the page carries them along: they would be drawn at its top.
 */
function onScreen(doc) {
  const win = doc.defaultView;
  const shown = (e) => e.getClientRects().length && win.getComputedStyle(e).visibility !== 'hidden';
  const found = [...doc.querySelectorAll('body *')].filter((e) => !e.closest('#rv-pins')
    && (e.matches(':modal') || win.getComputedStyle(e).position === 'fixed') && shown(e));
  return found.filter((e) => !found.some((o) => o !== e && o.contains(e)));
}

/**
 * the part of the migrated page (or another page drawn from its document: Render's copy): its
 * document's area x, y, w, h (document px), drawn at dx, dy (picture px, same size). The document
 * is drawn at its full width, moved up to the area, without its fixed and top-layer elements;
 * then an open modal's shade over the area, and those elements where they are on screen.
 */
async function drawDoc(ctx, part) {
  const { domToCanvas } = await library();
  const { doc } = part;
  const win = doc.defaultView;
  const root = doc.documentElement;
  const width = Math.max(root.scrollWidth, win.innerWidth);
  const lifted = onScreen(doc);
  const canvas = await domToCanvas(root, {
    width,
    height: part.h,
    scale: 1,
    backgroundColor: '#ffffff',
    // (the area: the page moved up to it; the review's own pins and the lifted elements left out)
    style: { transform: `translateY(${-part.y}px)`, transformOrigin: '0 0' },
    filter: (node) => !(node.id === 'rv-pins' || node.classList?.contains?.('rv-pin')
      || lifted.includes(node)),
    timeout: 15000,
  });
  ctx.drawImage(canvas, part.x, 0, part.w, part.h, part.dx, part.dy, part.w, part.h);
  if (!lifted.length) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(part.dx, part.dy, part.w, part.h);
  ctx.clip();
  // (a modal's shade: its ::backdrop, over the whole area)
  lifted.filter((e) => e.matches(':modal')).forEach((dlg) => {
    const shade = win.getComputedStyle(dlg, '::backdrop').backgroundColor;
    if (shade && !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(shade)) {
      ctx.fillStyle = shade;
      ctx.fillRect(part.dx, part.dy, part.w, part.h);
    }
  });
  await lifted.reduce((before, e) => before.then(async () => {
    const r = e.getBoundingClientRect();
    // (where it is on screen, in the document's px: the area's px)
    const x = r.left + win.scrollX - part.x + part.dx;
    const y = r.top + win.scrollY - part.y + part.dy;
    const outside = x > part.dx + part.w || y > part.dy + part.h
      || x + r.width < part.dx || y + r.height < part.dy;
    if (outside) return;
    const own = await domToCanvas(e, {
      width: Math.ceil(r.width),
      height: Math.ceil(r.height),
      scale: 1,
      // (drawn in place: not moved again by its own position, margins or centring; at its size
      // on screen, not limited by sizes relative to the window, e.g. max-height: calc(100% - 60px))
      style: {
        position: 'static',
        inset: 'auto',
        margin: '0',
        transform: 'none',
        translate: 'none',
        width: `${r.width}px`,
        height: `${r.height}px`,
        maxWidth: 'none',
        maxHeight: 'none',
        boxSizing: 'border-box',
      },
      filter: (node) => !(node.id === 'rv-pins' || node.classList?.contains?.('rv-pin')),
      timeout: 15000,
    });
    ctx.drawImage(own, x, y, r.width, r.height);
  }), Promise.resolve());
  ctx.restore();
}

/**
 * the part of a page from the screen itself (16 Dec 2026: the Live page, another site, its
 * document out of reach): the extension's capture of the visible tab (a picture of the window at
 * its device pixels), its rect (window px) cut out and drawn at dx, dy, at the area's size
 */
async function drawScreen(ctx, part) {
  const shot = await part.capture;
  const img = await loadImage(shot);
  const k = img.naturalWidth / (part.viewport || window.innerWidth) || 1;
  const { rect } = part;
  const from = [rect.left * k, rect.top * k, rect.width * k, rect.height * k];
  ctx.drawImage(img, ...from, part.dx, part.dy, part.w, part.h);
}

/**
 * the part of the source screenshot: its area x, y, w, h (screenshot px), from its tiles
 * ([{ url, y, h }]), drawn at dx, dy (picture px, same size)
 */
async function drawTiles(ctx, part) {
  const over = part.tiles.filter((t) => t.y < part.y + part.h && t.y + t.h > part.y);
  const imgs = await Promise.all(over.map((t) => loadImage(t.url).then((img) => ({ img, t }))));
  imgs.forEach(({ img, t }) => {
    const top = Math.max(part.y, t.y);
    const bottom = Math.min(part.y + part.h, t.y + t.h);
    // (a tile's picture may be stored at another size than its place: scaled to it)
    const k = img.naturalHeight / t.h || 1;
    const kx = img.naturalWidth / part.width || 1;
    const from = [part.x * kx, (top - t.y) * k, part.w * kx, (bottom - top) * k];
    ctx.drawImage(img, ...from, part.dx, part.dy + (top - part.y), part.w, bottom - top);
  });
}

/**
 * the picture of an area: size { w, h } (picture px), parts [{ kind: 'doc', doc, x, y, w, h,
 * dx, dy } | { kind: 'tiles', tiles, width, x, y, w, h, dx, dy } | { kind: 'screen', capture
 * (a promise of the window's picture), rect, viewport, w, h, dx, dy }]
 * → { blob (PNG), w, h, failed } (failed: the parts that could not be drawn, said; null when
 * nothing could be)
 */
export default async function notePicture({ size, parts }) {
  const w = Math.max(1, Math.round(size.w));
  const h = Math.max(1, Math.round(size.h));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  // (between the sides, or beyond a page: the stage's own colour)
  ctx.fillStyle = '#3a3936';
  ctx.fillRect(0, 0, w, h);
  const failed = [];
  await parts.reduce((before, part) => before.then(async () => {
    try {
      if (part.kind === 'doc') await drawDoc(ctx, part);
      else if (part.kind === 'screen') await drawScreen(ctx, part);
      else await drawTiles(ctx, part);
    } catch (e) {
      const what = {
        doc: 'the page', screen: 'the Live page', tiles: 'the source screenshot',
      }[part.kind] || 'a part';
      failed.push(`${what}: ${e.message || e}`);
    }
  }), Promise.resolve());
  if (failed.length === parts.length) return null;
  const blob = await new Promise((ok) => { canvas.toBlob(ok, 'image/png'); });
  return blob ? {
    blob, w, h, failed,
  } : null;
}
