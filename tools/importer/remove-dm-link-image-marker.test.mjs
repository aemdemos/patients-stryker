// Quick check of the DM link-image marker clean-up (#623):
//   node tools/importer/remove-dm-link-image-marker.test.mjs
import { removeDmLinkImageMarker } from './remove-dm-link-image-marker.mjs';

const DM = 'https://media-assets.stryker.com/is/image/stryker/ispies-main?$max_width_1440$';
const OPEN_API = 'https://delivery-p1-e1.adobeaemcloud.com/adobe/assets/urn:aaid:aem:1234/as/hero.jpg';
const cases = [
  // the import program's marker on a DM image link without alt → removed, the rest byte for byte
  [`<p><a href="${DM}" data-edit-as="image">${DM}</a></p>`, `<p><a href="${DM}">${DM}</a></p>`, 1],
  // a DM Open API image, and the marker before href
  [`<a data-edit-as="image" href="${OPEN_API}">${OPEN_API}</a>`, `<a href="${OPEN_API}">${OPEN_API}</a>`, 1],
  // an image with alt (alt as link text, never marked) → unchanged
  [`<a href="${DM}">surgical safety academy</a>`, `<a href="${DM}">surgical safety academy</a>`, 0],
  // the marker on a link that is not a DM image (e.g. authored in DA) → unchanged
  ['<a href="https://example.com/a.png" data-edit-as="image">x</a>', '<a href="https://example.com/a.png" data-edit-as="image">x</a>', 0],
  // a DM video link → unchanged
  ['<a href="https://media-assets.stryker.com/is/content/stryker/a.m3u8">a</a>', '<a href="https://media-assets.stryker.com/is/content/stryker/a.m3u8">a</a>', 0],
  // two marked links in one block
  [`<div><a href="${DM}" data-edit-as="image">${DM}</a></div><div><a href="${DM}" data-edit-as="image">${DM}</a></div>`,
    `<div><a href="${DM}">${DM}</a></div><div><a href="${DM}">${DM}</a></div>`, 2],
];

let failed = 0;
cases.forEach(([input, expected, count], i) => {
  const out = removeDmLinkImageMarker(input);
  if (out.html !== expected || out.count !== count) {
    failed += 1;
    console.log(`FAIL ${i + 1}\n  got      ${out.html} (${out.count})\n  expected ${expected} (${count})`);
  }
});
console.log(failed ? `${failed} of ${cases.length} failed` : `all ${cases.length} passed`);
process.exitCode = failed ? 1 : 0;
