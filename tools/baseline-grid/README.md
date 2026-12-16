# Baseline-grid validator

Measures pages in the browser against the **baseline-grid formula** (Stryker digital brand
guidelines, *Hierarchy: spacing*) and writes a validation report: every line height, every
margin, padding and gap, and the position of every line's baseline, compared with the value the
formula gives. Use it whenever the baseline grid is applied to more pages or templates, and send
the report with the pages.

## The formula

| Rule | Formula |
|:--|:--|
| Base | body text 16px, line height 24px (1rem = 16px) |
| Grid step | 0.25rem = 4px (`unit` in the config) |
| Line height, text | size × 1.5, rounded up to the next step |
| Line height, headings and large text | size × 1.125, rounded up to the next step (large text: Text style X-large and larger, and the Headline sizes) |
| Spaces | every margin, padding and gap a whole number of steps |
| Space below headings | 32 / 24 / 16px (2 / 1.5 / 1rem); below paragraphs 24px (1.5rem) |

The site applies it with the `baseline-grid` theme (`templates/news-detail-std/news-detail-std-themes.css`).

## Run it

```bash
npm install   # once: installs Playwright and its Chromium
node tools/baseline-grid/validate.mjs --config tools/baseline-grid/configs/news-detail-std.json
node tools/baseline-grid/report.mjs   --config tools/baseline-grid/configs/news-detail-std.json
```

- `validate.mjs` opens each page at each width, one page at a time, waits until it has loaded
  completely (it scrolls to the real bottom so fragments and lazy images load, waits for the
  network to go quiet and for the page height to stop changing), measures it and writes one JSON file per page and width, plus
  `summary.json`, to `migration-work/baseline-grid/<name>/` (or `--out <folder>`). It prints a
  line per page: line heights on the formula, spaces on the grid, paragraphs whose line spacing
  follows the formula, and the share of values on the step.
- `report.mjs` turns that folder into `report.md`: the formula, how it was measured, how to read
  the tables, a summary, every page's values and what is off and why. Make the PDF with the
  `project-management:whitepaper` skill (Adobe template).
- Pages can be on any host: the live site, a feature branch, or `http://localhost:3000` to check
  local changes before pushing.

## Config

```json
{
  "name": "news-detail-std",
  "title": "Baseline grid: validation report",
  "subtitle": "Five news pages measured line by line against the 16px baseline-grid formula",
  "unit": 4,
  "widths": [1440, 390],
  "pages": [
    {
      "name": "A winning spirit",
      "url": "https://main--stryker-com--strykerenterprise.aem.live/us/en/drafts/standardisation/baseline-grid/a-winning-spirit",
      "before": "https://main--stryker-com--strykerenterprise.aem.live/us/en/drafts/standardisation/a-winning-spirit",
      "source": "https://www.stryker.com/us/en/about/news/features/a-winning-spirit.html"
    }
  ],
  "skip": [".my-embed"]
}
```

| Key | Meaning |
|:--|:--|
| `name` | output folder name (default: the config file name) |
| `title`, `subtitle`, `date` | the report's cover |
| `unit` | the grid step in px (default 4) |
| `widths` | viewport widths (default `[1440, 390]`) |
| `pages[].url` | the page with the grid |
| `pages[].before` | optional: the same page without the grid; adds the before → after share and the length change to the summary |
| `pages[].source` | optional: the stryker.com page, linked in the report |
| `pages[].slug` | optional: the file name (default: the last part of the path) |
| `skip` | optional: more selectors not to measure (the header, footer, navigation, videos, forms, widgets and the disclaimer section are always skipped; the disclaimer keeps its own spacing by decision) |
| `largeText` | optional: the regular expression for large-text class names (default: the Text style sizes X-large and up, and the Headline sizes) |
| `largeBlocks` | optional: a selector for display text in blocks that takes the heading multiplier too (default: the statistics numbers, `.statistics .statistics-value`) |

## What it measures, exactly

- **Text** (`measure.mjs`): headings, paragraphs, list items, quotes and Text style runs in
  `<main>` that change the size or line height of their parent. The formula's line height uses
  × 1.125 for headings, large text and statistics numbers, × 1.5 for all other text.
- **Spaces:** margin and padding (top and bottom) of sections, blocks, rows, cells and text
  elements, and the row gap of flex and grid layouts whose items sit above each other.
- **Line spacing:** for each paragraph of two lines or more, a zero-size marker after every space
  stands on its line's baseline; the distance between consecutive lines is compared with the
  formula (`rules.mjs`). Raised text (footnote numbers) is left out. A paragraph passes when every
  distance is a whole number of steps and, in one font, equals the line height (or twice it after
  an empty line).

Line heights can all be on the formula while the line spacing is not: a line that holds two
fonts, or text in another font than the paragraph's own, is made a little taller by the browser.
The report lists these paragraphs with the fonts in them and the reason.
