---
title: |
  The stryker.com\
  authoring reference
subtitle: "Every panel step by step, and every block's choices: the authors' reference"
date: "December 8, 2026"
---

# The stryker.com authoring reference

This reference is for the authors who build and style stryker.com pages on Edge Delivery
Services: each panel step by step, the formatting rules that need no panel, and every block's
choices. Why the model was chosen and what needs deciding are in the overview, *The stryker.com
authoring model*, which also shows where each kind of change is made. Like the overview, this
reference is a **draft for review**.

The lists of choices come from the panels themselves (the Block Library sheet), so they match
what the panels offer today; a new choice shows once its sheet row is updated. The screenshots are
from the review pages. **Rule of thumb:** the structure comes from the block's variant, the whole
block from Block options, a part of the page from Section style, a few words from Text style, and
buttons and heading lines from formatting, always with the nearest standard value, never a measured
pixel size.

## Block options, step by step

The panel opens beside the document in Experience Workspace. Click anywhere in a block:

1. **What it is and has.** The top stays pinned while scrolling: the block's name, its current
   options (**On the block**), a live preview at *Desktop* (1200px) or *Phone* (375px) width, and the
   button.
2. **Current values are selected.** The block's layout and options show as selected choices; the
   value used when nothing is set reads **— default**. Colours are exact stryker.com swatches in four
   rows: **Light**, **Accent**, **Dark** and **Gradients**. Follow-up choices appear after their main
   choice (*Which cell* and *Text spacing in a box* after a box colour).
3. **Only what fits.** Choices that would do nothing for the block are not shown (a text block gets
   no *Images*, *Image border* or *Links*); a choice the block already has always shows, so it can be
   removed.
4. **Preview before applying.** Each pick updates the preview, marked **Not applied yet**; *Apply
   options* writes it into the block (*No changes* when there is nothing to apply).
5. **Phone view.** A tall block scrolls inside the phone preview, so all of it can be checked.
6. **A colour per card.** Cards blocks list **Card colours**, one per card: *Row colour* keeps the
   block's Card box, or any of the 17 box colours.
7. **The section.** Below the block's options, **Section** offers the same choices as the Section
   style panel. Tab, accordion panel and carousel slide are folded away unless the section or a
   neighbour already is one.

```{=typst}
#grid(columns: (1fr, 1fr), column-gutter: 18pt, row-gutter: 14pt, align: top,
  figure(image("img/authoring/bo-top.png", width: 100%), caption: [Step 1: a Columns block with a gold first cell]),
  figure(image("img/authoring/bo-not-applied.png", width: 100%), caption: [Step 4: Blue picked, previewed, not applied yet]),
  figure(image("img/authoring/bo-layout.png", width: 100%), caption: [Step 2: its layout is selected (Wide + narrow)]),
  figure(image("img/authoring/bo-groups.png", width: 100%), caption: [Step 3: only the groups that fit a two-column text block]),
  figure(image("img/authoring/bo-colours.png", width: 100%), caption: [Step 2: Cell box gold, with Which cell and Text spacing after it]),
  figure(image("img/authoring/bo-card-colours.png", width: 100%), caption: [Step 6: Card colours, one list per card]),
  figure(image("img/authoring/bo-phone.png", width: 100%), caption: [Step 5: Statistics on a phone, scrolled]),
  figure(image("img/authoring/bo-section-top.png", width: 100%), caption: [Step 7: Section, side by side]),
  figure(image("img/authoring/bo-section-bottom.png", width: 100%), caption: [Step 7: Section, text and width, show on, copy]),
)
```

## Section style, step by step

Section style is for the whole part of the page between two section breaks (`---`), whatever it
holds:

1. **Point at the section.** Click in one of its blocks, or select a few words of its text. The panel
   names the section ("This section: 5 of 28, …"), says what it holds and previews it; a change shows
   as **Not applied yet**.
2. **What do you want to do?** The choices are grouped by task, each with a stryker.com example:
   only the tasks that fit the section show (no *Button colour* without buttons), and a task the
   section uses is open with its current value. The tasks are *Colour behind it*, *Put its parts side
   by side*, *Line above / more space*, *Centre or narrow the text*, *Button colour*, *Show only on
   desktop or on phones*, and *Make it a tab, accordion panel or carousel slide*; their choices are in
   the Section table below.
3. **Copy and paste.** *Copy section style*, then paste where the picture shows: over the Style row
   of the section's Section Metadata, or as a new table at the end of the section. The panel can't
   write the section itself: the editor lets an extension replace only the block or line at the
   cursor.

More space between two sections is an **empty section of its own** with the style `spacer` (Small
about 30px, Large 60px, X-large 90px, XX-large 120px), never an empty section without a style and
never a fixed height.

```{=typst}
#grid(columns: (1fr, 1fr), column-gutter: 18pt, row-gutter: 14pt, align: top,
  figure(image("img/authoring/ss-section.png", width: 100%), caption: [Step 1: Pangea's numbers band, Blue picked instead of Gold]),
  figure(image("img/authoring/ss-colour.png", width: 100%), caption: [Step 2: Colour behind it, the current colour selected]),
  figure(image("img/authoring/ss-space.png", width: 100%), caption: [Step 2: Line above / more space, with the spacer sizes]),
  figure(image("img/authoring/ss-copy.png", width: 100%), caption: [Step 3: where the copied style goes]),
)
```

## Text style, step by step

Text style is for a few words or one line: select them, pick a style, then *Style selected text*.
The code it adds (e.g. `:start-gold:`) is hidden in Experience Workspace and on the page.

1. **An existing style is selected.** Selecting styled words selects their colour, font, size and
   look, and previews them in their block; *Remove style* takes the style off.
2. **Colours.** The 21 text colours, each at its exact stryker.com value, in the same rows as Block
   options (the screenshot shows the first 11; the 10 rarer ones join the same rows).
3. **Looks for a whole line.** For a whole line or heading, **Special look** offers the gold rule
   under a heading and a box around the line; the preview shows it on white and on a dark background.
4. **Words inside a sentence.** Only colour, font and size apply; the line looks are not shown.

```{=typst}
#grid(columns: (1fr, 1fr), column-gutter: 18pt, row-gutter: 14pt, align: top,
  figure(image("img/authoring/ts-styled-top.png", width: 100%), caption: [Step 1: styled words previewed in their Columns block]),
  figure(image("img/authoring/ts-styled-groups.png", width: 100%), caption: [Step 1: their font and size are selected (Serif, 2×)]),
  figure(image("img/authoring/ts-colours.png", width: 100%), caption: [Step 2: the text colours]),
  figure(image("img/authoring/ts-looks.png", width: 100%), caption: [Step 3: special looks for a whole line or heading]),
  figure(image("img/authoring/ts-heading-top.png", width: 100%), caption: [Step 3: a gold heading with the gold rule]),
  figure(image("img/authoring/ts-words-looks.png", width: 100%), caption: [Step 4: words inside a sentence, no special looks]),
)
```

```{=typst}
#pagebreak()
```

## Formatting conventions (no panel needed)

Buttons, links and heading lines come from the editor's own formatting, as on the authoring
conventions page. On stryker.com pages they render as follows (checked on the review pages):

| Author writes | Renders as |
|:------------------------------------|:----------------------------------------------------------------|
| A link alone on its line, **Bold + Italic** | gold button |
| A link alone on its line, **Bold** | teal button (Section style → *Button colour* turns a section's buttons purple or blue) |
| A link, **Bold + Underline** | bold teal text link (Futura), e.g. *Learn more*, *LINKEDIN* |
| A **Bold** link inside a sentence | bold teal text link in the sentence's font |
| A heading, **Underline** | the heading with a grey line below it (no underlined text) |
| A Heading 2 in the text | grey line below it automatically, except a Bold + Italic heading 2 (a gold label) |
| **Bold** words | Futura bold (Stryker's display font) |
| Bold words in the body font | Text style *Body* around the bold words: Humanist bold (e.g. the Pangea video captions) |

Never add a class, a block or a measured size to get one of these looks; if stryker.com shows a
look none of the layers carries, ask before adding a choice.

## Blocks with variants and Block options

### Hero (corp)

**Variants (5, one Block Library entry each):** Image slide (`image-slide`) · Page intro (text + image) (`page-hero`) · Tagline band (`tagline-band`) · Large header (`large-header`) · Long text (`long-text`)

| Block options group | Kind | Choices | Shown when |
|:--------------------|:------------|:--------------------------------------------|:------------------------|
| Headline box | one choice | None (text on the image) · White · Gold · Blue · Light grey · Dark grey · Gold gradient · Purple gradient · Dark slate gradient · Purple · Teal · Black · Pale grey · Mid grey · Dark gold · Grey gradient · Dark teal gradient · Dark orange gradient | Image slide layout |
| Headline column | one choice | Not set · Left (about 45% wide) · Right (about 40% wide) · Wide (almost full width) | Image slide layout |
| Headline height | one choice | Not set · Top (5%) · Upper (18%) · Middle (30%) · Lower (45%) | Image slide layout |
| Title colour (bold words) | one choice | As set in the text · Gold · White · Light grey · Blue | Image slide layout |
| Subline colour (plain words) | one choice | As set in the text · Gold · White · Light grey · Blue | Image slide layout |
| Stripe under the slide | one choice | None · Gold · Gold gradient | Image slide layout |
| Banner | switches | Framed, with shadow · Video background | Image slide layout; needs a video |
| On phones | one choice | Text over the image · Text below the image · Text above the image | Image slide layout |
| Phone text | switches | Black text | Image slide layout; needs text |
| Band colour | one choice | Gold · Purple gradient · Gold gradient | Tagline band layout |
| Page intro | switches | No image · No grey rule · Black title | Page intro layout; needs text |

### Video

**Variants:** 1 (the block itself)

| Block options group | Kind | Choices | Shown when |
|:--------------------|:------------|:--------------------------------------------|:------------------------|
| Options | switches | Black border · Autoplay (muted) · Loop | needs a Dynamic Media video |

### Statistics

**Variants:** 1 (the block itself)

| Block options group | Kind | Choices | Shown when |
|:--------------------|:------------|:--------------------------------------------|:------------------------|
| Number colour | one choice | Gold · Blue · Purple · Teal · Dark gold · White · Light grey · Pale grey · Mid grey · Grey · Black | always |
| Number size | one choice | Medium · Small · Large | always |
| Numbers per row | one choice | Three · One · Two · Four · Six | needs 2 or more rows / 4 or more rows / 6 or more rows |
| Options | switches | Centred · Number and text on one line | needs text |

### Accordion

**Variants:** 1 (the block itself)

| Block options group | Kind | Choices | Shown when |
|:--------------------|:------------|:--------------------------------------------|:------------------------|
| Options | switches | Panels start open · Lists in a light grey box | needs a list |

### Chart

**Variants (3, one Block Library entry each):** Columns (`column`) · Bars (`bar`) · Pie (`pie`)

| Block options group | Kind | Choices | Shown when |
|:--------------------|:------------|:--------------------------------------------|:------------------------|
| Options | switches | Values on the bars | needs a column or bar chart |

### Media gallery

**Variants (2, one Block Library entry each):** Gallery · 360° spin (`spin-set`)

**Block options:** none

### Social share (corp)

**Variants:** 1 (the block itself)

| Block options group | Kind | Choices | Shown when |
|:--------------------|:------------|:--------------------------------------------|:------------------------|
| Options | switches | Grey icons · Right aligned | always |

### News list

**Variants:** 1 (the block itself)

| Block options group | Kind | Choices | Shown when |
|:--------------------|:------------|:--------------------------------------------|:------------------------|
| Options | switches | Show dates | always |

### Local navigation

**Variants:** 1 (the block itself)

| Block options group | Kind | Choices | Shown when |
|:--------------------|:------------|:--------------------------------------------|:------------------------|
| Options | switches | No top line | always |

### Table

**Variants:** 1 (the block itself)

| Block options group | Kind | Choices | Shown when |
|:--------------------|:------------|:--------------------------------------------|:------------------------|
| Header row | one choice | Header · No header | always |
| Options | switches | Rows as lines on phones · Data from a sheet | needs 2 or more cells / a sheet link |

### Columns

**Variants (6, one Block Library entry each):** Two equal (`columns-50-50`) · Narrow + wide (`columns-33-67`) · Wide + narrow (`columns-67-33`) · Three equal (`columns-3-cols`) · Four equal (`columns-4-cols`) · Wide + narrow (3/4 + 1/4) (`columns-75-25`)

| Block options group | Kind | Choices | Shown when |
|:--------------------|:------------|:--------------------------------------------|:------------------------|
| Cell box | one choice | None · White with soft shadow · Light grey · Gold · Blue · Purple · Teal · Dark slate gradient · Dark grey · Dark purple gradient · Gold gradient · Black · Pale grey · Mid grey · Dark gold · Grey gradient · Dark teal gradient · Dark orange gradient | always |
| Which cell | one choice | Last cell · First cell · Every cell | needs a cell box chosen first |
| Text spacing in a box | one choice | Medium (5%) · None · Small (3%) · Large (10%) | needs a box chosen first |
| Image border | one choice | None · Grey · Teal · Black | needs images in the block |
| Text | switches | Centred · Text centred beside the image or video · First cell right-aligned (labels) · Page title beside a photo | needs text / exactly 2 cells / an image or video / an image in the first cell |
| First line of the text | one choice | As written · In a light grey box · In a gold bar · In a dark grey bar · In a blue bar · In a white box with a soft shadow | needs text |
| Text look | switches | Large headline · Serif lead paragraph · Serif captions · Pull quote in the last cell · Large pull quote beside a photo · Numbered quotes | needs text / a photo with a caption / 2 or more cells / an image in the first cell / 3 cells |
| Images | switches | Linked images · Images centred at their size · Photo two thirds wide on phones · Icon beside text · Caption right under the photo | needs images in the block / an image in the first cell / a photo with a caption |
| On phones | switches | One per row on phones | needs 3 or more cells |
| Lines | switches | Rule under the first cell · Line below the row | needs exactly 2 cells |
| Links | switches | Related links · Link groups | needs links / lists of links |

### Panel

**Variants:** 1 (the block itself)

| Block options group | Kind | Choices | Shown when |
|:--------------------|:------------|:--------------------------------------------|:------------------------|
| Box colour | one choice | White · Gold · Light grey · Gold gradient · Blue · Dark slate gradient · Teal · Purple · Dark grey · Purple gradient · Black · Pale grey · Mid grey · Dark gold · Grey gradient · Dark teal gradient · Dark orange gradient | always |
| Gradient direction | one choice | Left to right · Right to left · Bottom to top | needs a gradient box |
| Inner spacing | one choice | Medium (5%) · None · Small (3%) · Large (10%) | always |
| Options | switches | Soft shadow · Centred text | needs text |

### Cards (corp)

**Variants (8, one Block Library entry each):** Image · Video (`video`) · Teaser (`teaser`) · Resources (`resources`) · Product grid (`product-item`) · Category tiles (`category`) · Text only (`text`) · One wide card (`one-up`)

| Block options group | Kind | Choices | Shown when |
|:--------------------|:------------|:--------------------------------------------|:------------------------|
| Cards per row | one choice | Four · Two · Three · Five · Six | always |
| Image border | one choice | None · Grey · Teal · Black | needs images in the block |
| Card box | one choice | None · White · Gold · Light grey · Blue · Teal · Purple · Dark grey · Gold gradient · Dark slate gradient · Purple gradient · Black · Pale grey · Mid grey · Dark gold · Grey gradient · Dark teal gradient · Dark orange gradient | needs text |
| Text spacing in a box | one choice | Medium (5%) · None · Small (3%) · Large (10%) | needs a box chosen first |
| Options | switches | Soft shadow · Centred text · Title above the image · Image only · Images centred at their size · Card text in a box | needs a box chosen first / text / images in the block |
| Teaser | switches | No description | Teaser layout |
| Card colours | one list per card | Row colour (the Card box) or any of the 17 box colours, per card | needs text; written as the card's first cell |

### Section (Section style panel, and Block options → Section)

| Group | Kind | Choices |
|:----------------------|:-------------|:-----------------------------------------------------------------|
| Side by side | one choice | No (one under the other) · Equal parts · Wide + narrow (2/3 + 1/3) · Narrow + wide (1/3 + 2/3) |
| On phones | switches | Side by side on phones too |
| Background | one choice | None · White · Light grey · Gold · Blue · Purple · Teal · Dark grey · Gold gradient · Dark slate gradient · Purple gradient · Black · Pale grey · Mid grey · Dark gold · Grey gradient · Dark teal gradient · Dark orange gradient |
| The background | switches | Full width (a band) · Soft shadow |
| Gradient direction | one choice | Left to right · Right to left · Bottom to top |
| Text and width | switches | Centred text · Narrow column · Line above (divider) |
| Buttons | one choice | As authored (gold, teal) · Purple · Blue |
| Show on | one choice | Desktop and phones · Desktop only · Phones only |
| Section is | one choice | A normal section · A tab · An accordion panel · A carousel slide |
| Accordion panel | switches | Starts open |
| Carousel | switches | Autoplay (5 seconds) · Cross-fade · Split slide |
| Split slide band | one choice | Purple gradient (default) · Dark slate gradient · Dark grey |
| More space (a spacer section) | copy | Small (about 30px) · Large (about 60px) · X-large (about 90px) · XX-large (about 120px) |


### Blocks without Block options

| Block | Variants | How it is set up |
|:--------------------------|:------------------------------|:--------------------------------------------|
| Tabs | 1 | each tab is a section with the section style *A tab* (Block options → Section) |
| Carousel | 2 (image slides, split slides) | each slide is a section with *A carousel slide*; image slides are Hero image slides with their own options; autoplay, fade, split band in Section |
| Section layout | 4 | section styles (side by side equal / 67-33 / 33-67, side by side on phones) in Section |
| Widget | 5 (product explorer, calculator, map, medical information request, Cvent calendar) | the app's address; no options |
| Form | 1 (Marketo) | the Marketo instance and form id rows; no options |
| Sticky navigation, Interactive image, Event calendar, Fragment | 1 each | content rows only (labels, hotspots, folder, fragment link) |

## Text style (a few words)

| Group | Choices |
|:------------------|:----------------------------------------------------------------------------------|
| Colour | the 11 Stryker colours: blue, gold, purple, teal, grey, white, light grey, black, mid grey, dark gold, pale grey; and 10 rarer ones authors use, each exact: charcoal #323232, jet #212121, black 54%, dim grey #545454, steel grey #8b8b8b, smoke #f0f0f0, mist #ebebeb, plum #954f72, petrol #005274, ocean #005293 |
| Font | serif (Egyptienne), sans (Futura), body (Humanist) |
| Size | small 0.8×, large 1.25×, X-large 1.5×, XX-large 1.75×, 2×, 2.5×; headline S, M, L, XL |
| Special look | gold rule under a heading; a box around one whole line in gold, blue, purple, teal, dark grey, dark purple gradient, dark gold, gold gradient, grey gradient, dark teal gradient, dark orange gradient, mid grey, pale grey, black |

Selecting words that already have a style shows that style as the current choice; *Remove style*
takes it off. Text style is for words and lines only: a whole section's size or font is set line by
line with Text style, not as a section style. The nearest size step is used, never a pixel size.

## Page metadata and review pages

| Metadata | What it does |
|:------------------------------------|:----------------------------------------------------------------|
| `site: corp` | the page uses the stryker.com design |
| `template: product-detail` (or the page's own stryker.com template) | the template's styles and parts |
| `procare: <business unit>` (e.g. `acute-care`) | product pages: the business unit's shared ProCare tile, after the page content and before the small print; the tile opens its pop-up (fragment `stryker/<unit>/en/procare-tile`) |

Review pages live under **/us/en/drafts/** (and /drafts/): there the standardised blocks, section
styles and Text style apply, and each page uses the fragments in the **fragments** folder next to
it. Every Experience Fragment stryker.com places on a page is a **Fragment** block on EDS.


## Document information

| | |
|:--------------------------|:--------------------------------------------------------------------------|
| Document | The stryker.com authoring reference |
| Status | **Draft for review**, not yet approved |
| Date | December 8, 2026 |
| Covers | the block variants, Block options, Section style, Text style, formatting conventions and page metadata offered on the standardisation branch |
| Related documents | *The stryker.com authoring model* (the overview: why, what changes, decisions); *stryker.com standardisation: values before and after* (every measured value and the choice that replaces it) |

*End of document.*
