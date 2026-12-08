---
title: |
  The stryker.com\
  authoring model
subtitle: "Variants, Block options, section styles and Text style: what an author picks where in Experience Workspace"
date: "December 8, 2026"
---

# The stryker.com authoring model

This document describes how authors build and style stryker.com pages on Edge Delivery Services:
what an author picks, and where, for every standardised block. It is written for the people who
author, review and approve the site's content. It is a **draft for review**: the model applies to the
review pages today and becomes the way of working once it is approved.

## Why this model

### How pages are styled today

On stryker.com today, most of a page's look is set by hand, component by component and page by
page. An author enters the spacing inside and around a box for each side, a font size, a colour or a
style name, each value chosen on its own. This has added up. Measured across all 2,340 live pages
(desktop and phone, tabs and accordions opened):

| Setting | Different values on stryker.com today | Choices in this model |
|:------------------------|:--------------------------------|:--------------------------------------------|
| Font sizes | 49 | 11 (normal, 6 text sizes, 4 headline sizes) |
| Fonts | 3 brand fonts, written 9 ways in the code | the same 3, unchanged (Futura, Egyptienne, Humanist) |
| Text colours | 21 colours, written 35 ways | all 21 kept, each at its exact value |
| Spacing inside a box | 15 to 44 values per side | 4 steps (none, small, medium, large) |
| Spacing around a box | 18 to 35 values per side | none: one standard gap |

Most of these differences are not design decisions. They are near-identical values typed slightly
differently on different pages (a 4% and a 5% padding, two ways of writing the same gold). Each one
makes a page look a little different from its neighbours, and each has to be checked again whenever a
page is reviewed or redesigned.

**The brand is not touched.** Only sizes and spacings are grouped. The fonts stay the same 3 Stryker
fonts, and every text colour authors use on stryker.com is kept at its exact value: the 11 Stryker
palette colours (98.5% of coloured text) and 10 rarer ones (Stryker's content export).

### What changes

In this model an author no longer types values. They pick from short, named lists in three panels
beside the document in Experience Workspace: **Block options** for a whole block, **Section style**
for a part of the page, and **Text style** for a few words. Each list holds only the looks
stryker.com actually uses. Each size and spacing value found on the site joined the nearest named
step, and each step is the value used most in its group, so most pages do not move at all. Fonts and
colours are never grouped or replaced.

### Why it is better

| Benefit | What it means for Stryker |
|:------------------------------|:----------------------------------------------------------------------|
| **A consistent brand, by design** | every colour is the exact Stryker value and every size a named step, so the same choice looks the same on every page |
| **Faster, simpler authoring** | short lists instead of free values; the panels show only the choices that fit what is selected, and a preview shows the result before it is applied |
| **Fewer errors, lighter review** | a page cannot drift to a 50th font size or a near-miss colour; reviewers check choices, not pixel values |
| **Change once, everywhere** | each look is defined once in the site's code: changing a step or a colour updates every page that uses it, with no page-by-page edits |
| **The current look is kept** | the migration maps every size and spacing to its nearest step automatically (95% to 100% of uses keep their look) and keeps fonts and colours exactly, checked on review pages before anything goes live |
| **Easier to learn and hand over** | new authors learn one model of a few layers instead of each page's settings |

The variety stryker.com needs is kept: every look in use has a choice. What goes is the accidental
variety that free values produced. Where a look has no choice yet, authors ask for one, so the lists
grow by decision, not by accident.

### How to read this document

The next chapters follow an author's work: how the layers fit together, then each panel step by step
with screenshots from the review pages, the formatting rules that need no panel, every block's
choices, and page metadata. The lists of choices are taken from the panels themselves, so they match
what the panels offer today. The document ends with a summary, the next steps and the document's
status.

## How the layers fit together

| Step | Where | What the author does | Example |
|:----------------|:------------------------|:----------------------------------|:--------------------------|
| 1. Pick the **variant** | Block Library (insert a block) | choose the block in the structure it needs: one library entry per variant | Columns *Two equal* |
| 2. Add **properties** | Block options panel | click in the block; pick colours, boxes, spacing, borders, switches | Cell box *Gold* in the *First cell* |
| 3. Style the **section** | Section style panel (or Block options → Section) | colour behind it, side by side, line above, spacer, tab / accordion / carousel … (copied into Section Metadata) | *Gold*, *Full width (a band)* |
| 4. Style a **few words** | Text style panel | select the words; pick colour, font, size or a look | *Gold* name, *Serif* sentence |
| 5. **Format** text | the editor's own Bold, Italic, Underline, heading level | buttons, links and heading rules come from plain formatting (see Formatting conventions) | Bold + Italic link alone on its line = gold button |
| 6. Page **metadata** | Metadata table at the end of the page | page-wide parts such as the template and the ProCare tile | `procare: acute-care` |

Rules of thumb for authors: **the structure comes from the variant**; **the whole block → Block options**;
**the whole section → Section style**; **a few words → Text style**; **buttons and heading lines →
formatting**; **only the nearest standard value**, never a measured pixel size.

## The Block options panel, step by step

The panel opens beside the document in Experience Workspace. Click anywhere in a block and the
panel shows that block's options. The screenshots are from the review pages.

### 1. Click in a block: what it is, what it has, how it looks

The top of the panel stays pinned while the author scrolls. It shows the block's name, the options
it has now (**On the block**), a live **preview** at *Desktop* or *Phone* width, and the button.

![A Columns block with a gold first cell: its options and its preview](img/authoring/bo-top.png){width=48%}

### 2. Pick choices: the current values are already selected

The block's current layout and options show as the selected choices. Colours are swatches in four
rows: **Light**, **Accent** (Stryker's strong colours), **Dark** and **Gradients**, each the exact
stryker.com colour. The value used when nothing is set reads **— default**. Follow-up choices
appear after their main choice (*Which cell* and *Text spacing in a box* after a box colour).

![Layout: the block's layout is selected (Wide + narrow)](img/authoring/bo-layout.png){width=48%}

![Cell box: gold is selected; Which cell and Text spacing follow it; defaults marked](img/authoring/bo-colours.png){width=48%}

### 3. Only what fits the block is shown

Choices that would do nothing for this block are not shown. This two-column text block gets
*Text*, *First line of the text*, *Text look* and *Lines*. It has no images or links, so *Images*,
*Image border* and *Links* don't appear.

![Only the groups that fit a two-column text block](img/authoring/bo-groups.png){width=48%}

### 4. See it before applying

Every pick updates the preview straight away. Under the block name the panel says
**Not applied yet** with the new options; *Apply options* writes them into the block
(*No changes* when there is nothing to apply).

![Blue chosen instead of gold: shown in the preview, not applied yet](img/authoring/bo-not-applied.png){width=48%}

### 5. Check the phone view

*Phone* shows the block at phone width. A tall block (here three statistics stacked on a phone)
scrolls inside the preview, so the whole block can be checked.

![Statistics on a phone, scrolled to the second and third numbers](img/authoring/bo-phone.png){width=48%}

### 6. A colour per card

Cards blocks also list **Card colours**: one list per card, named by the card's first words.
*Row colour* keeps the block's Card box; any of the 17 box colours gives that card its own colour.

![Card colours: one list per card](img/authoring/bo-card-colours.png){width=48%}

### 7. The section

Below the block's options, **Section** offers the same section choices as the Section style panel
(next chapter), from the same list: side by side, background, centred text, narrow column, line
above, and showing on desktop or phones only. *Tab*, *accordion panel* and *carousel slide* are
folded away unless the section or a neighbour already is one. It copies a Section Metadata table to
paste at the end of the section.

![Section: side by side](img/authoring/bo-section-top.png){width=48%}

![Section: text and width, show on, tab / accordion / carousel, copy](img/authoring/bo-section-bottom.png){width=48%}

## The Section style panel, step by step

Section style is for the whole part of the page between two section breaks (`---`), whatever it
holds: blocks, text or both. It shows the choices by what the author wants to do, each with a
stryker.com example.

### 1. Point at the section

Click in one of its blocks, or select a few words of its text. The panel names the section
("This section: 5 of 28, “20 anatomic plates …”"), says what it holds and previews it at *Desktop*
or *Phone* width, pinned at the top. A change shows in the preview first: **Not applied yet**.

![Pangea's numbers band, previewed with Blue picked instead of Gold](img/authoring/ss-section.png){width=48%}

### 2. What do you want to do?

Only the tasks that fit the section show; a task the section already uses is open with its current
value selected.

| Task | Choices | stryker.com example |
|:--------------------------|:--------------------------------------------|:------------------------------|
| Colour behind it | the 17 box colours; full width (a band) or a box; soft shadow; gradient direction | Pangea's gold band with the numbers |
| Put its parts side by side | equal parts · wide + narrow · narrow + wide; side by side on phones too | text beside a Panel box |
| Line above / more space | Line above (divider); spacer sections to copy: Small (about 30px) · Large (about 60px) · X-large (about 90px) · XX-large (about 120px) | Connected OR's separators |
| Centre or narrow the text | Centred text · Narrow column | — |
| Button colour | As authored (gold, teal) · Purple · Blue | the section's buttons (a link alone on its line) in another colour |
| Show only on desktop or on phones | Desktop and phones · Desktop only · Phones only | — |
| Make it a tab, accordion panel or carousel slide | A tab · An accordion panel (starts open) · A carousel slide (autoplay, cross-fade, split slide) | Pangea's resources accordion |

![Colour behind it: the current colour is selected; Blue picked](img/authoring/ss-colour.png){width=48%}

More space between two sections is an **empty section of its own** with the style `spacer`, never
an empty section without a style and never a fixed height. Picking a size copies the spacer section
to paste between the two sections.

![Line above / more space: the divider and the spacer sizes](img/authoring/ss-space.png){width=48%}

### 3. Copy and paste

*Copy section style*, then paste where the picture shows: over the Style row of the section's
Section Metadata table, or as a new table at the end of the section. The panel doesn't write the
section itself: the editor lets an extension replace only the block or line at the cursor.

![Copy and paste: where the style goes](img/authoring/ss-copy.png){width=48%}

## The Text style panel, step by step

Text style is for a few words, not a whole block: select the words in the document, pick a style,
then *Style selected text*. The code it adds (shown at the top, e.g. `:start-gold:`) is hidden in
Experience Workspace and on the page.

### 1. Select words: an existing style is selected

Selecting words that already have a style shows that style as the chosen values (here *Serif* and
*2×*) and previews the words in their block. *Remove style* takes the style off.

![Styled words in a Columns block, previewed in the block](img/authoring/ts-styled-top.png){width=48%}

![Their font and size are selected (Serif, 2×)](img/authoring/ts-styled-groups.png){width=48%}

### 2. Colours

The 21 text colours, each at its exact stryker.com value, in the same **Light · Accent · Dark** rows as
Block options (the screenshot shows the first 11; the 10 rarer ones join the same rows).

![Text colours](img/authoring/ts-colours.png){width=48%}

### 3. Looks for a whole line

When the selection is a whole line or heading, **Special look** offers the gold rule under a
heading and a box around the line in the box colours. The preview shows the line on white and on a
dark background.

![A whole heading in gold with the gold rule](img/authoring/ts-heading-top.png){width=48%}

![Special looks for a whole line or heading](img/authoring/ts-looks.png){width=48%}

### 4. A few words inside a sentence

For a few words inside a sentence only colour, font and size apply; the line looks are not shown.

![Words inside a sentence: sizes, then no special looks](img/authoring/ts-words-looks.png){width=48%}


## How the panels behave (summary)

| Behaviour | Block options | Section style | Text style |
|:----------------|:----------------------------|:----------------------------|:----------------------------|
| Only what fits is shown | choices that would do nothing for the selected block are not shown (e.g. *Image border* without images, *Which cell* without a box); a choice the block already has always shows, so it can be removed | only the tasks that fit the section (e.g. no *Button colour* without buttons, no *Put its parts side by side* for a section with only one part) | looks that don't fit the selected words are not shown (a line box only for a whole line, the gold rule only in a heading) |
| Follow-up choices | appear once their main choice is made (*Text spacing in a box* after a box; *Gradient direction* after a gradient) | the same (*Starts open* after *An accordion panel*) | — |
| Current values pre-selected | the block's applied options are selected | the section's styles are selected; their tasks are open | selecting styled words selects their colour, font, size and look |
| Defaults marked | "… — default" (e.g. *Medium (5%) — default*) | the same | — |
| Colours | four rows: **Light** (white, greys) · **Accent** (gold, blue, purple, teal, dark gold) · **Dark** (dark grey, black) · **Gradients**; every colour exact from stryker.com | the same 17 box colours | the same rows for the 21 text colours and line boxes |
| Preview | pinned at the top; *Desktop* (1200px) or *Phone* (375px); a tall preview scrolls inside its frame | the whole section, the same widths | words inside a block are previewed in that block |
| What is applied | "On the block: …" or "Not applied yet: …"; *Apply options* writes into the block | *Copy section style*, then paste into Section Metadata | *Style selected text*; *Remove style* |
| Where the lists come from | the Block Library sheet rows; a new choice shows only once its sheet row is updated | the same list as Block options → Section | the Text style rows of the Block Library sheet |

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

```{=typst}
#pagebreak()
```

## Summary and next steps

**In short:** authors pick named, exact-brand choices in three panels instead of typing values page
by page. The structure comes from the block's variant, the whole block's look from Block options, a
part of the page from Section style, and a few words from Text style. Buttons, links and heading lines
come from plain formatting. The current look of stryker.com is kept, and the accidental variety is
gone.

**Next steps**

| Step | What happens |
|:--------------------------|:--------------------------------------------------------------------------|
| 1. Review | reviewers read this draft and check the review pages in /us/en/drafts/ against stryker.com |
| 2. Decide the open points | bold words inside sentences, heading sizes on phones, footnote numbers, the video border in Cards and Columns, and the gradient direction of line boxes are kept as they are on stryker.com until decided |
| 3. Approve | once the model is approved, the DRAFT mark is removed and this document becomes the authors' reference |
| 4. Roll out | the Block Library entries and the authors' guide follow the approved model, and new choices are added only on request |

## Document information

| | |
|:--------------------------|:--------------------------------------------------------------------------|
| Document | The stryker.com authoring model |
| Status | **Draft for review**, not yet approved |
| Date | December 8, 2026 |
| Covers | the block variants, Block options, Section style, Text style, formatting conventions and page metadata offered on the standardisation branch |
| Related document | *stryker.com standardisation: values before and after* (every measured value and the choice that replaces it) |

*End of document.*
