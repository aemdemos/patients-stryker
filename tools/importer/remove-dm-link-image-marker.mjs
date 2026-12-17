// After an import: remove the DA link-image marker from Dynamic Media image links (#623), so every
// DM image stays a link in DA, as it was before December 2026.
//
//   node tools/importer/remove-dm-link-image-marker.mjs [--content-dir DIR] <page path | list>...
//
// Page paths are document paths (us/en/…/courses), with or without a leading `/`, `content/` or
// `.plain.html`; a list file holds one per line. --content-dir defaults to content (use
// <output-dir>/content for a candidate run).
//
// Why: the platform's import program (run-bulk-import.js) runs our import script and then, for
// every DA project, adds data-edit-as="image" to each DM link whose text is its own URL (in our
// imports: the images without alt on the source page). DA then shows and edits that link as an
// image, while images with alt stay links. The program has no setting to turn this off, so run
// this script right after each import, before checking and uploading the pages.
//
// Import baselines: the program keeps the hash of every page it wrote
// (migration-work/importer/content-baselines*.json) and keeps a page whose hash changed as
// "edited" on the next re-import. A page still as imported gets the cleaned page's hash as its
// baseline, so a re-import still replaces it; a page edited since its import keeps its baseline.
import { createHash } from 'crypto';
import {
  existsSync, lstatSync, readFileSync, readlinkSync, renameSync, statSync, writeFileSync,
} from 'fs';
import { dirname, join, resolve } from 'path';
import { pathToFileURL } from 'url';

const MARKER = /\s+data-edit-as="image"/;

/** A Dynamic Media image URL: Scene7 (`…/is/image/…`) or DM Open API (`…/adobe/assets/…`). */
export function isDmImageUrl(href) {
  return /^(https?:)?\/\/[^/]+\/is\/image\//i.test(href) || /^(https?:)?\/\/[^/]+\/adobe\/assets\//i.test(href);
}

/**
 * Remove data-edit-as="image" from every link to a DM image. Everything else is left as it is,
 * byte for byte.
 * @param {string} html a page's .plain.html
 * @returns {{html: string, count: number}}
 */
export function removeDmLinkImageMarker(html) {
  let count = 0;
  const out = html.replace(/<a\s[^>]*>/gi, (tag) => {
    if (!MARKER.test(tag)) return tag;
    const href = (tag.match(/\shref="([^"]*)"/i) || [])[1] || '';
    if (!isDmImageUrl(href.replace(/&amp;/g, '&').trim())) return tag;
    count += 1;
    return tag.replace(MARKER, '');
  });
  return { html: out, count };
}

const sha256 = (content) => createHash('sha256').update(content).digest('hex');

/** The import program's baselines file for a workspace (same rule as its content-baselines.js). */
export function baselinesFile(workspacePath) {
  const contentPath = join(workspacePath, 'content');
  let target = null;
  try {
    if (lstatSync(contentPath).isSymbolicLink()) {
      target = resolve(dirname(contentPath), readlinkSync(contentPath));
    }
  } catch {
    // no content folder: no scope
  }
  const dir = join(workspacePath, 'migration-work', 'importer');
  return join(dir, target ? `content-baselines-${sha256(target).slice(0, 16)}.json` : 'content-baselines.json');
}

const docPathOf = (input) => input.trim().replace(/\\/g, '/').replace(/^\/+/, '').replace(/^content\//, '')
  .replace(/\.plain\.html$/, '')
  .replace(/\/+$/, '');

function readDocPaths(args) {
  return args.flatMap((arg) => {
    if (existsSync(arg) && statSync(arg).isFile() && !arg.endsWith('.plain.html')) {
      return readFileSync(arg, 'utf8').split('\n').filter((l) => l.trim());
    }
    return [arg];
  }).map(docPathOf).filter(Boolean);
}

function main(argv) {
  const args = [...argv];
  let contentDir = 'content';
  const i = args.indexOf('--content-dir');
  if (i !== -1) [, contentDir] = args.splice(i, 2);
  const docPaths = readDocPaths(args);
  if (!docPaths.length) {
    console.error('Usage: node tools/importer/remove-dm-link-image-marker.mjs [--content-dir DIR] <page path | list file>...');
    return 2;
  }

  // Baselines belong to the workspace's own content folder only (a candidate run has none).
  const workspace = process.env.WORKSPACE_PATH || process.cwd();
  const ownContent = resolve(contentDir) === resolve(workspace, 'content');
  const file = ownContent ? baselinesFile(workspace) : null;
  const baselines = file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
  let baselinesChanged = false;
  let total = 0;

  docPaths.forEach((docPath) => {
    const path = join(contentDir, `${docPath}.plain.html`);
    if (!existsSync(path)) {
      console.log(`missing        ${docPath}`);
      return;
    }
    const before = readFileSync(path);
    const { html, count } = removeDmLinkImageMarker(before.toString('utf8'));
    if (!count) {
      console.log(`no marker      ${docPath}`);
      return;
    }
    writeFileSync(path, html);
    total += count;
    let note = '';
    if (file) {
      const entry = baselines?.documents?.[docPath];
      if (entry && entry.sha256 === sha256(before)) {
        entry.sha256 = sha256(readFileSync(path));
        baselinesChanged = true;
        note = ' (import baseline updated)';
      } else {
        note = entry ? ' (baseline kept: page edited since its import)' : ' (no import baseline)';
      }
    }
    console.log(`removed ${String(count).padStart(2)}     ${docPath}${note}`);
  });

  if (baselinesChanged) {
    const tmp = `${file}.${process.pid}.tmp`;
    writeFileSync(tmp, `${JSON.stringify(baselines, null, 2)}\n`);
    renameSync(tmp, file);
  }
  console.log(`${total} marker(s) removed on ${docPaths.length} page(s) checked`);
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  process.exitCode = main(process.argv.slice(2));
}
