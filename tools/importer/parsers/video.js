/* eslint-disable */
/* global WebImporter */
import { STD_DRAFT_IMPORT, STD_PAGES_IMPORT } from '../transformers/corp-text-markers.js';

/**
 * Parser: www.stryker.com `.c-standalone-video` → `Video` block.
 *
 * Block table: 1 column, 2 rows — the block name, then one cell with the video link
 * (blocks/video/video.js plays Dynamic Media and YouTube links).
 *
 * Source shapes:
 *   - Dynamic Media viewer: .s7dm-dynamic-media[data-asset-path="stryker/<asset>-AVS"]
 *     with data-videoserver / data-imageserver (and the poster from data-posterimage or the
 *     VideoPlayer.posterimage viewer setting when set). Imported
 *     as the Scene7 HLS link with the poster as `?poster=`, the same shape as the authored
 *     corp video drafts:
 *       https://media-assets.stryker.com/is/content/stryker/<asset>-AVS.m3u8
 *         ?poster=https://media-assets.stryker.com/is/image/stryker/<poster>?fit=constrain,1&wid=909&hei=511
 *     The link text is the source asset name (data-asset-name, without extension).
 *   - YouTube iframe: imported as the watch URL.
 */

const DM_HOST = 'https://media-assets.stryker.com';

function encodePath(path) {
  return path.split('/').map((part) => encodeURIComponent(part)).join('/');
}

export function videoLink(element, document) {
  const a = document.createElement('a');
  const dm = element.querySelector('[data-asset-path]');
  if (dm) {
    const assetPath = dm.getAttribute('data-asset-path');
    const videoServer = dm.getAttribute('data-videoserver') || `${DM_HOST}/is/content/`;
    const imageServer = dm.getAttribute('data-imageserver') || `${DM_HOST}/is/image/`;
    // the poster: data-posterimage, or the viewer setting VideoPlayer.posterimage=<asset>
    // (e.g. data-viewermodifiers="VideoPlayer.posterimage=stryker/jeff-bradley&"), else the
    // video's own first frame
    const modifiers = dm.getAttribute('data-viewermodifiers') || '';
    const modifierPoster = (modifiers.match(/(?:^|&)VideoPlayer\.posterimage=([^&]+)/i) || [])[1];
    const poster = dm.getAttribute('data-posterimage')
      || (modifierPoster && decodeURIComponent(modifierPoster.replace(/\+/g, ' ')).trim())
      || assetPath;
    a.href = `${videoServer}${encodePath(assetPath)}.m3u8?poster=${imageServer}${encodePath(poster)}?fit=constrain,1&wid=909&hei=511`;
    a.textContent = (dm.getAttribute('data-asset-name') || assetPath.split('/').pop()).replace(/\.[a-z0-9]+$/i, '');
    return a;
  }
  const iframe = element.querySelector('iframe[src*="youtube"], iframe[data-src*="youtube"]');
  const src = iframe && (iframe.getAttribute('src') || iframe.getAttribute('data-src'));
  const id = src && (src.match(/(?:embed\/|v=|youtu\.be\/)([\w-]{11})/) || [])[1];
  if (!id) return null;
  a.href = `https://www.youtube.com/watch?v=${id}`;
  a.textContent = iframe.getAttribute('title') || a.href;
  return a;
}

/**
 * The video's Block options (docs/standardisation/video.md), staging build only: `border`
 * when the source shows its frame (black-border or gray-border without hide-border; grey
 * joins black), `autoplay` (muted) and `loop` from the Dynamic Media viewer settings.
 * @param {Element} element The .c-standalone-video component
 * @returns {string[]} The option names
 */
export function videoOptions(element) {
  const box = element.closest('.c-standalone-video') || element.querySelector('.c-standalone-video') || element;
  const options = [];
  // (stryker.com frames every standalone video, 1px black, unless it has hide-border; the
  // standardised build follows that; other builds as before: only black-border / gray-border)
  const framed = STD_PAGES_IMPORT ? box.matches('.c-standalone-video') : box.matches('.black-border, .gray-border');
  if (framed && !box.matches('.hide-border')) options.push('border');
  const modifiers = element.querySelector('[data-viewermodifiers]')?.getAttribute('data-viewermodifiers') || '';
  if (/(?:^|&)VideoPlayer\.autoplay=1/i.test(modifiers)) options.push('autoplay');
  if (/(?:^|&)VideoPlayer\.loop=1/i.test(modifiers)) options.push('loop');
  return options;
}

export default function parse(element, { document }) {
  const link = videoLink(element, document);
  if (!link) return;
  const cells = [[link]];
  const options = STD_DRAFT_IMPORT ? videoOptions(element) : [];
  const name = options.length ? `Video (${options.join(', ')})` : 'Video';
  element.replaceWith(WebImporter.Blocks.createBlock(document, { name, cells }));
}
