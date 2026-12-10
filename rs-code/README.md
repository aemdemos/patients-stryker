# /rs-code: the renderer of the 1:1 reference pages (std-layer)

Every page under `/rs/` is the **1:1 import** of a www.stryker.com page (the import library,
branch `import-library-v3`, in its readable form: Section Metadata rows, colon markers). It is the
reference: likeness to the original is checked on it, and the standardised copy of the page is
made from it by the standardisation pass, with a breadcrumb for every value it changes.

This folder is the code those pages were built and checked with, **frozen**: a copy of branch
`readable-settings-v3` (`scripts/`, `styles/`, `blocks/`, `templates/`, `widgets/`, `icons/`,
`fonts/`, taken on 10 Dec 2026 at `4996a15`). The site's own code can change without changing how
a reference page looks.

## How a /rs page gets here

- `scripts/scripts.js` (the site's) starts `rs-code/boot.js` instead of its own page load when
  the path starts with `/rs/`.
- `boot.js` loads the copy's `aem.js`, sets the code base path to `/rs-code` (blocks, templates,
  styles, icons, widgets and fonts then load from here), swaps the site's stylesheet for the
  copy's and starts the copy's `scripts.js`.
- One change in the copy: `scripts/scripts.js` makes the page's Trusted Types default policy only
  when none exists (the site's scripts.js has made it already; a second one would throw).

## Rules

- **Don't edit the copy to fix the site.** A fix to how a reference page looks is a fix to the
  1:1 import or to `readable-settings-v3`; then refresh the copy.
- **Refresh:** `git archive <ref> scripts styles blocks templates widgets icons fonts | tar -x -C rs-code`,
  re-apply the one change above, and compare the reference pages against that branch's own
  preview (same sections, same text styles and positions at 1440 and 375).
- Not linted (`.eslintignore`, `.stylelintignore`), except `boot.js`.
