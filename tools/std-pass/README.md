# The standardisation pass (std-layer)

Turns a **1:1 reference page** (`/rs/…`, the import library's readable form, drawn by `rs-code/`)
into its **standardised copy** (`/us/en/drafts/std/…`, the standard vocabulary, drawn by the site's
own code), and writes a **breadcrumb** for every value it changes. The fragments the page uses get
standardised copies too. Nothing else is read or written.

```
node tools/std-pass/std-pass.mjs <out dir> <page path …>     # e.g. /us/en/acute-care/products/isolibrium
  RS_CONTENT=<folder with the /rs documents>   (default content/rs)
  STD_DEPS=<folder with node_modules/linkedom> (default /tmp/run-outputs/std-deps)
→ <out>/us/en/drafts/std<path>.plain.html, <out>/breadcrumbs<path>.json, <out>/summary.json
```

## The rules

- **The vocabulary is the standardisation's own**: block and section choices and their aliases
  come from `tools/block-options/options.js` (imported, not copied); text style words from
  `scripts/span-markers.js`. A name the site's CSS already styles is kept as it is.
- **Its limits apply in full**: every value joins one choice, however far it is. The 1:1 page
  keeps the exact value; the breadcrumb says what changed.
- `rules.mjs`: values → choices (text sizes 0.8–2.5×, headline sizes S/M/L/XL, spacing steps,
  Columns layouts, cards per row, hero headline position, box colours, image borders, section
  styles, block options, colours by value: the 1:1 side's Gray is the pale grey, not "gray").
- `markers.mjs`: the 1:1 colon markers (`:Gold::x1p5:…`) and the section's text styles (serif
  headings, copy size, label size, Headings / Text rows) → standard markers, one pair per stretch
  of text with its whole style (never nested, never across bold or italic).
- `std-pass.mjs`: per section: section styles, settings rows, block options, linked images,
  inline boxes, blank lines, the lines' markers; `/rs/` links → the standardised copies;
  templates → the standard's names (`news-detail-engine` → `news-detail-std` …).

## A breadcrumb

`{ section, block, where, property, before, after, rule, change, delta }` (`near`: for a line the
pass removes, a box or a blank line, the line next to it), `change` one of:
`renamed` (same look, the standard name) · `snapped` (within the standardisation's tolerance) ·
`moved` (beyond it) · `dropped` (the setting goes) · `recarried` (the same look, set another way)
· `unmapped` (no rule yet: kept as it was).

In the review's copy (`<out>/review<page>.json`, the page's and its fragments' breadcrumbs, each
fragment's tagged `fragment`) each also says where its section is on the standardised page, so the
review can show it however its own text is drawn: `anchor` (the section's first line that shows;
a section holding only a fragment is drawn as the fragment's sections), else `anchorImage` (its
first image's file), with `gap: true` for a section that shows nothing (a spacer, blank lines: the
gap before the next section), or `page: true` for a page-wide one (the template). The review finds
the section by its anchor, then the element by `where` / `near` inside it, else the block, else the
section.

## Known gaps (10 Dec 2026)

- Boxes inside the text (`Box: …` lines) are dropped; the standard has them as Panel blocks or the
  Columns cell box.
- Where the two renderers' own conventions differ (bold + italic is gold in the standard), the
  page changes with no breadcrumb: a check that renders both and compares is still to come.
