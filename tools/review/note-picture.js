/*
 * A QA note's picture (30 Nov 2026): the area a person marked on the review page, as it looked
 * when the note was made, for the note's first message. Each side's part drawn from what the tool
 * has: the migrated page from its document (modern-screenshot, in vendor/, MIT, loaded
 * only here), the source screenshot cut from the screenshot's own pictures (its tiles); side by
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
 * the part of the migrated page: its document's area x, y, w, h (document px), drawn at dx, dy
 * (picture px, same size). The document is drawn at its full width, moved up to the area.
 */
async function drawDoc(ctx, part) {
  const { domToCanvas } = await library();
  const root = part.doc.documentElement;
  const width = Math.max(part.doc.documentElement.scrollWidth, part.doc.defaultView.innerWidth);
  const canvas = await domToCanvas(root, {
    width,
    height: part.h,
    scale: 1,
    backgroundColor: '#ffffff',
    // (the area: the page moved up to it; the review's own pins left out)
    style: { transform: `translateY(${-part.y}px)`, transformOrigin: '0 0' },
    filter: (node) => !(node.id === 'rv-pins' || node.classList?.contains?.('rv-pin')),
    timeout: 15000,
  });
  ctx.drawImage(canvas, part.x, 0, part.w, part.h, part.dx, part.dy, part.w, part.h);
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
 * dx, dy } | { kind: 'tiles', tiles, width, x, y, w, h, dx, dy }] → { blob (PNG), w, h, failed }
 * (failed: the parts that could not be drawn, said; null when nothing could be)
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
      else await drawTiles(ctx, part);
    } catch (e) {
      failed.push(`${part.kind === 'doc' ? 'the migrated page' : 'the source screenshot'}: ${e.message || e}`);
    }
  }), Promise.resolve());
  if (failed.length === parts.length) return null;
  const blob = await new Promise((ok) => { canvas.toBlob(ok, 'image/png'); });
  return blob ? {
    blob, w, h, failed,
  } : null;
}
