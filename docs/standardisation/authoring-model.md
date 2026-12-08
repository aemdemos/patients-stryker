---
title: |
  The stryker.com\
  authoring model
subtitle: "What the standardisation means, and how authors style pages in Experience Workspace"
date: "December 8, 2026"
---

# The stryker.com authoring model

This overview explains what the stryker.com standardisation means for the people who review,
approve and author the site's content on Edge Delivery Services. It is a **draft for review**. The
step-by-step detail for authors is in the companion document, *The stryker.com authoring reference*.

**At a glance**

- Today, most of a page's look is set by hand, value by value. That has produced 49 font sizes and
  15 to 44 different spacing values per side of a box across the site.
- In the new model, authors pick from **short, named lists** instead: a few sizes and spacings.
- **The brand is not touched:** the same 3 Stryker fonts, and every text colour stryker.com uses kept
  at its exact value. Only sizes and spacings are grouped.
- The **current look is kept**: every size and spacing value joins its nearest step, and 95% to 100%
  of uses look the same or almost the same.
- Approval is needed for the model itself and for five open points (see *Decisions needed*).

## Why standardise

On stryker.com today, an author sets the spacing inside and around each box, side by side, plus
a font size, a colour or a style name, one component at a time. Each value is chosen on its own,
and over all 2,340 live pages (measured on desktop and phone) the differences have added up:

| Setting | Values on stryker.com today | Choices in the new model |
|:--------|:--------|:-----------|
| Font sizes | 49 | 11: normal, 6 text sizes, 4 headline sizes |
| Fonts | 3 brand fonts, written 9 ways in the code | the same 3, unchanged: Futura, Egyptienne, Humanist |
| Text colours | 21 colours, written 35 ways | all 21 kept, each at its exact value |
| Spacing inside a box | 15 to 44 values per side | 4 steps: none, small, medium, large |
| Spacing around a box | 18 to 35 values per side | none: one standard gap |

Most of these differences are accidental: a 4% padding next to a 5% one, or the same gold written
two ways. They make pages drift apart, and each one has to be checked again at every review or
redesign.

| What Stryker gains | How |
|:---------|:-------------------|
| **A consistent brand** | every colour is the exact Stryker value and every size a named step, so a choice looks the same on every page |
| **Faster, simpler authoring** | short lists instead of free values, a preview before anything is applied, and only the choices that fit the selection |
| **Lighter review** | reviewers check named choices, not pixel values; a page cannot drift to a 50th font size |
| **Change once, everywhere** | each look is defined once: changing a colour or a step updates every page that uses it |
| **Controlled growth** | a new choice is added only when someone asks for it, so the lists grow by decision, not by accident |

```{=typst}
#pagebreak()
```

## How authors work in the new model

Each kind of change has one place, so authors always know where to go:

| To change… | the author uses | Example |
|:--------|:---------|:-----------|
| the structure of a block | the **block variant**, picked when the block is inserted from the Block Library | Columns, *two equal columns* |
| the look of a whole block | the **Block options** panel | a gold box in the first column |
| a whole part of the page | the **Section style** panel | a full-width gold band, a spacer |
| a few words | the **Text style** panel | a gold name, a serif sentence |
| buttons, links and heading lines | the editor's own **Bold, Italic, Underline** | Bold + Italic link on its own line = gold button |
| page-wide parts | the page's **metadata** | `procare: acute-care` shows the ProCare tile |

The three panels open beside the document in Experience Workspace and work the same way. They:

- show only the choices that fit what is selected;
- mark what is applied now;
- preview the change at desktop and phone width before it is applied;
- use the same exact Stryker colours.

```{=typst}
#figure(
  grid(columns: (1fr, 1fr, 1fr), gutter: 14pt, align: top,
    image("img/authoring/bo-top.png", width: 100%),
    image("img/authoring/ss-section.png", width: 100%),
    image("img/authoring/ts-heading-top.png", width: 100%),
  ),
  caption: [Block options (a Columns block with a gold box), Section style (a numbers band) and Text style (a gold heading with its gold rule), each with its live preview],
)
```

```{=typst}
#pagebreak()
```

## Formatting does the rest

Buttons, links and heading lines need no panel. They come from plain formatting, as the
authoring conventions describe:

| Author writes | The page shows |
|:-----------|:-------------------|
| a link alone on its line, **Bold + Italic** | a gold button |
| a link alone on its line, **Bold** | a teal button (a section can make its buttons purple or blue) |
| a link in **Bold + Underline** | a bold teal text link, e.g. *Learn more* |
| a heading with **Underline** | the heading with a grey line below it |
| **Bold** words | Futura bold, Stryker's display font |

## What is covered

Every block used on the standardised stryker.com pages has its variants and choices:

| Block | Variants | Main choices |
|:-------|:------|:--------------------|
| Hero (banners) | 5 | headline box colour and position, title and subline colours, stripe, layout on phones |
| Columns | 6 layouts | box colour and which column, spacing in the box, image border, text and image looks, lines, links |
| Cards | 8 | cards per row, card box colour (also per card), image border, spacing, shadow |
| Panel | 1 | box colour, gradient direction, spacing, shadow, centred text |
| Statistics | 1 | number colour and size, numbers per row, centred |
| Video, Accordion, Table, Chart | 1, 1, 1, 3 | a few on/off choices each (e.g. black border, start open, header row, values on the bars) |
| Tabs, Carousel | 1, 2 | built from sections marked as tabs or slides; autoplay and cross-fade for carousels |
| Media gallery, Local navigation, Social share, News list | 2, 1, 1, 1 | gallery or 360° spin; one switch each for the others |
| Widget, Form, Sticky navigation, Interactive image, Event calendar, Fragment | 5, 1, 1, 1, 1, 1 | content only: no styling choices |
| **Section styles** | | colour behind it, side by side, line above, spacer, centred or narrow text, button colour, desktop or phone only, tab / accordion / carousel |
| **Text style** | | 21 colours, 3 fonts, 10 sizes, a gold rule under a heading, a box around a line |

Every Experience Fragment on stryker.com stays a shared fragment, placed on the page where it
appears today.

## What stays the same, and how it was checked

- **The look of stryker.com.** Every size and spacing value joins its nearest step; each step is the
  value used most in its group, so most pages don't move. 95% to 100% of uses keep their look for
  spacing inside boxes and sizes.
- **Brand fonts and colours, unchanged.** The same 3 fonts; all 21 text colours authors use (Stryker's
  content export: the 11 Stryker palette colours, 98.5% of coloured text, and 10 rarer ones) are kept
  at their exact values. No colour was blended, approximated or replaced.
- **Checked on real content.** Eight stryker.com product pages and the 31 fragments they use were
  migrated with the model as review pages (in /us/en/drafts/). Each was compared with stryker.com on
  desktop and phone, section by section.
- **Nothing live was changed.** The review work changed no real page.

## Decisions needed

1. **Approve the model**: the layers, the panels and the lists of choices described here.
2. **Decide five open points**, which keep their current stryker.com look until decided:
   - bold words inside sentences;
   - heading sizes on phones;
   - footnote numbers;
   - the video border in Cards and Columns;
   - the gradient direction of line boxes.

## Next steps

| Step | What happens |
|:-------|:--------------------|
| 1. Review | reviewers read this overview and check the review pages in /us/en/drafts/ against stryker.com |
| 2. Decide | the model is approved and the open points are decided |
| 3. Finalise | the DRAFT mark is removed; this overview and the authoring reference become the authors' guides |
| 4. Roll out | the Block Library follows the approved model; new choices are added only on request |

## Document information

| | |
|:-------|:--------------------|
| Document | The stryker.com authoring model (overview) |
| Status | **Draft for review**, not yet approved |
| Date | December 8, 2026 |
| Related documents | *The stryker.com authoring reference* (every panel step by step and every block's choices, for authors); *stryker.com standardisation: values before and after* (every measured value and the choice that replaces it) |

*End of document.*
