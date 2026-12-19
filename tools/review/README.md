# Migrated pages review tool (client review, branch `client-review-v3`)

The customer reviews the migrated www.stryker.com pages **at their final paths on the main
branch** (`/us/en/…`), side by side with a snapshot of the source page, and talks to the AOE
team (Agentic Outcome Engineers) in the tool: page status, page comments, pinned QA notes, each
a chat. Authoring-agnostic: the tool reads the rendered page, so it works whatever system a page
was authored with (colon markers, bracket tags, plain formatting). It never changes documents.
Not part of the site: it runs on preview hosts only (`*.aem.page`, the workspace preview).

The same code is the standard-pages review on `standardise-v3` (design switches, as-is
comparison); **`config.js` is the one file that differs** between the two (see below).

Open with an invitation link:
`https://main--stryker-com--strykerenterprise.aem.page/tools/review/index.html?invite=<token>`
(before the merge: `client-review-v3--stryker-com--strykerenterprise.aem.page`); the browser
keeps the invitation, later visits need no link.


> **Branch da-app-v3 (27 Nov 2026): the DA sign-in.** On this branch people sign in with their
> Adobe account through Document Authoring (`start.html`), not with invitation links; the AOE
> team manages them on the People page. Design, findings and what is built: `DA-APP.md`.

## What this review has (`config.js`)

| Setting | Here |
|---|---|
| `space` | `main`: its entries and invitations in the review backend are its own (the standard-pages review is `std`; never mixed) |
| `base` | the page at its final path on the same host (prefix `''`; the workspace preview proxies those paths to main) |
| `compare` | `src`: the source snapshot, `live`: a live copy of the source page (as-is `rs` hidden) |
| `design` | off: no design panel (variants, widths, backgrounds, text sets, groups) |
| `widths` | Desktop 1440, Tablet 860 (source and EDS both in their tablet layouts), Phone 375 |
| `mode` | side by side (flip and overlay stay available) |
| `pages` | the site's query index `/us/en/query-index.json`, read on every visit: new pages appear at once; fragments left out |
| (none) | The source shots: every version in the backend's own storage, through its `tile` action. The older copies in Document Authoring (`/review/snapshots-main`, first `/review-snapshots-main`) were deleted on 8 Dec 2026 after the last Stage version was copied (an archive of all 1,967: `.cbr/archives/da-review-snapshots-main-2026-12-08.tar`, local) |
| `edit` | the DA editor of the site's content source (`https://da.live/edit#/strykerenterprise/stryker-com`): the AOE team's "Edit in Document Authoring" links (below) |

## Files

| File | What |
|---|---|
| `config.js` | What this copy of the tool reviews (above) and the browser storage keys (`main-review-…`) |
| `index.html`, `review.css`, `review.js` | The shell: page, widths, compare, flip / overlay / side by side, sync; the Feedback panel (page status banner and buttons, comments on this page, QA notes, links); every change saved at once |
| `pages.js` | The pages of the review for the tool, the status page and the results: the migration scope and the published pages through the backend (below), else the query index, else `pages.json` |
| `ask.js` | The one confirmation dialog of every page (below) |
| `batches.js` | Review batches, groups and representative pages, and the filters (batches, groups, representatives, areas, templates, owners, tags, states, QA checklist; several choices each) shared by the status page and the tool (below) |
| `multiselect.js` | A filter of several choices: a dropdown of ticks with a search box (template, area, group, owner, tag; status page and the tool's Filter) |
| `viewtabs.js` | The Status page's views as tabs: built-in, saved and unsaved views, their menu and description (18 Dec 2026) |
| `sync.js` | Text-matched scroll sync between the page and the snapshot (since 1 Dec 2026 with the two pages' ends matched too, `withEnds` in `review.js`: both sides reach their top and their end together, however different their layouts) |
| `notes.js` | Pinned QA notes: a click on the page drops a pin tied to the nearest text run or image, so it keeps its place on reflow; category, text, width, open / resolved |
| `store.js` | Saving and loading through the review backend (invitation in the browser, `rev` per change, conflicts refused, pending changes kept until confirmed) |
| `threads.js` | The shared rules: page statuses, chats, Done |
| `blockkeys.js` | Stable keys of blocks (used by the design side; harmless here) |
| `status.html`, `status.js`, `status.css` | Status of every page: colour-coded states (the tiles filter them), batch chips, filters (template, area, group, owner, tag, QA checklist, search, new), "waits for me" order; the AOE team's batch and group marking |
| `NEW-PAGES.md` | The design of the migration scope, published pages and the backend's first shots (built 23 Nov 2026), with the facts and decisions behind it |
| `people.html`, `people.js`, `people.css`, `invites.css` | The AOE team's People page: who takes part, their role and pages (`invites.css`: the form and list styles it shares, first made for the Invitations page) |
| `summary.html`, `summary-page.js`, `summary-page.css` | The review summary (the results page until 25 Nov 2026; `results.html` forwards): progress, comments, QA notes, CSV downloads; for every invitation (no design decisions here) |
| `summary-dash.js` | The summary page's dashboard (2 Dec 2026): since the last visit, where the work is (statuses from the overview, as the status page counts them), waiting longest, progress by batch and template |
| `live.js` | Keeps an open page up to date: every 15 s while its tab is visible, at once when it is shown again |
| `launch.html`, `launch.js`, `launch.css` | The start page (where invitation links open): who you are, where the review stands (kept up to date), a card per page of the review, the way of working between the customer and the AOE team with the statuses in their colours; Adobe red |
| `help.js`, `help.css` | The help on every page: an ⓘ at the right end of the top bar opens a dialog as large as the window, with its contents on the left: the statuses (a diagram + what each means, who sets it, what comes next), step-by-step tasks, then what is on the page; the start page's has the review from start to finish. For the viewer's side (AOE: theirs first, the reviewers' folded below) |
| `ui.css` | The shared design of every page (25 Nov 2026): tokens (Adobe red = the AOE team, blue = reviewers, the statuses' colours, type sizes in rem, spacing, corners, shadows), base elements (fields, tables, focus rings) and the top bar; in cascade layers, so each page's own stylesheet refines it without specificity fights |
| `bar.js` | The top bar of every page: the brand (to the start page), the tools in the order of the work (Summary, Status, Review tool, People for the AOE team; the current one underlined in red), who you are with a red AOE team or blue Reviewer chip, Start and ⓘ; pinned at the top on wide screens |
| `pictures.js`, `pictures.css` | Pictures in the chats: added (button, paste, drop), made smaller, uploaded in parts (backend `images`), shown as thumbnails; the viewer with zoom |
| `summary.js`, `summarise.mjs`, `set-status.mjs` | The feedback summary for the AOE team (`migration-work/review-summary-main/`) and the AOE team's answers in the threads (in progress, done, won't do) |
| `import-statuses.mjs` | Page statuses imported from a spreadsheet export (CSV / TSV / JSON), e.g. the one the review used before the tool; a dry run unless `--apply`, `--undo` puts the statuses before back |
| `shots.js` | The page's source shots in the tool: the history, one version, the AOE team's request for a new one |
| `backend/` | The review backend on App Builder (`backend/README.md`): invitations, state per page, audit; spaces |

- **Wording (1 Dec 2026):** the statuses "Waiting for the AOE team / the reviewer" are called
  **Assigned to AOE Team / Assigned to Reviewers** everywhere (the stored values stay
  `waiting-aoe` / `waiting-customer`; the status import still reads the old words), and the
  order "What waits for me first" is **Assigned to me first**.
- **The selection bar's messages (1 Dec 2026):** what a bulk change did (or why it couldn't) is
  said in the dark selection bar itself, which stays in view down the list; without a selection,
  above the list as before (`.st-org-msg`, moved by `drawBulk`).

- **The summary as a dashboard (2 Dec 2026, `summary-dash.js`):** at the top, **Since your last
  visit** (the others' new QA notes and comments, messages, statuses and Done ticks by page;
  the last visit per browser, a tab's reloads and the 15-second refresh no new visit; or the last
  24 hours / 7 days), **Where the work is** (a tile per status, counted from the overview like
  the status page, so pages approved with their group count; before, only pages approved
  themselves did), **Waiting longest** (the pages assigned to each team, oldest first; no chat
  lists: a chat doesn't say whom it waits for) and **Progress by batch and template**. Tiles and
  names open the status page with those filters (the shared filters). Long lists show 15 rows,
  then "Show all". A bar of the sections stays in view (the one shown marked). **General page
  comments** only (comments on blocks belong to the design panel). The QA notes' numbers are
  coloured as on the review page, and a note counts as resolved by its Resolved tick (before,
  ticked notes still counted as open). On the review page every chat's tick says **Resolved** (it said Done).

- **Pasted pages (2 Dec 2026):** quotes and brackets around an address are left out (a
  spreadsheet copies a cell with a line break as `"https://….html⏎"`; before, each such cell
  showed as two "not pages of this review", the address with its quote and a lone `"`).

- **Owners and saved views (2 Dec 2026):** each page has one owner per team, or none
  (`owner-aoe`, `owner-reviewer`: organisation entries like batch and group, threads.js
  `OWNER_KINDS`). The status says whose team's turn it is, the owner who on that team.
  - **Stored as a person's code** (`people.mjs personRef`: sha256 of space and email, 12 hex),
    never an email: the overview gives `people` (code → name, role, pages; no emails) and `me`.
    Reviewers see the AOE owners' names.
  - **Who assigns:** the AOE team both sides' owners, reviewers the reviewers'; the backend
    checks the person is of the review, of that side, not removed, and their pages include the
    page (save.mjs). The people list is kept 10 s per container.
  - **In the tools** (`owners.js`): the status page's Owners column (Assign in the row), the
    Owner filter (Assigned to me / no owner for my team / a person; shared with the review
    tool's Filter), Owner for … in the selection bar (asked first when it replaces someone); the
    review page's owners under the status, with Assign to me; the start page's "N pages assigned
    to you"; the summary's "Assigned to you, waiting for you" and "assigned to you by …" news.
  - **Saved views** (`views.js`): the filters saved under a name in this browser, applied in one
    click; "Assigned to me" built in.
  - Tests: `owners-live.test.mjs` (the backend's rules), `owners-tool.test.mjs` (the browser).

- **The review page's layout (3 Dec 2026):** one bar above the pages: the page box (the status
  as a dot before the title, the path selectable, the batch and group on the right; no Copy), ‹ ›
  and the count, Filter, then Flip / Overlay / Side by side, the overlay's slider and Scroll Sync.
  On the dark backdrop above each pane (`.rv-stagebar`, placed by `layout()`): the widths and
  EDS ↗ / DA ↗ over the migrated page, the comparisons (Screenshot ▾, Render, Live,
  Representative) and Source ↗ over the other one; one pane (Flip, Overlay): half each. The
  saving state in the middle of the top bar; **+ Add QA note** on the QA notes heading in the
  Feedback panel. No Start link in the top bar (every page): the brand opens the start page.

## Saving, chats and QA notes (since 25 Nov 2026)

- **Saved at once**: no Save or Undo button. A message is saved on Send (Ctrl+Enter), the page
  status, a Done tick or a QA note on click. Each message shows *sending…* until the backend has
  it, *not sent* (Retry in the toolbar) when it failed; what is typed and not sent stays in the
  browser; a change kept in the browser and not sent (the tab closed at once) is sent on the next
  visit to the page.
- **Withdraw**: a message sent is final, but its author may withdraw it (asked first). Since 30 Nov
  2026 it is folded away for everyone as "Message withdrawn" and kept whole: anyone can open it
  (**Show**, on their side only) and read it. It counts for nothing. The backend allows it to the
  author only, and only as the same message with `withdrawn: true` (`threads.js`
  `withdrawalProblem`); messages withdrawn before 30 Nov kept nothing but the audit's copy.
- **The start page** (`launch.html`, 25 Nov 2026): where new invitation links open (a link to one
  page still opens the review tool on it; older links keep opening the tool). The viewer's name
  and role, the review in numbers (pages in the review, assigned to AOE Team, assigned to
  Reviewers, in review, approved, % done; the same for both sides, kept up to date), buttons in
  the order of the work (summary, pages, review tool), a card per page (Review tool, Status page,
  Summary, People for the AOE team), and the way of working step by step with the statuses.
  Colours: everything of the AOE team (Adobe) red, everything of the reviewers blue; the word is
  always "reviewer" (never "customer") on every page of the tool.
- **Compare with: Representative** (26 Nov 2026): the migrated page of the group's representative
  (chosen ★, else the group's first page ☆), labelled "Migrated representative", side by side /
  Flip / Overlay with Scroll Sync, like the as-is page. Always there; disabled while the page has
  no migrated representative (in no group, the representative itself, or not published yet:
  tooltip "No representative has been established or migrated for this page yet"); chosen
  already, such a page shows a message in its place. Note mode switches it to the Screenshot (a
  note belongs to the page reviewed). Test: `rep-tool.test.mjs`.
- **Selecting on the status page** (26 Nov 2026): the header tick selects every page the filters
  show, also those not loaded yet (half ticked: some); selecting all is all, nothing ever mentions
  how many rows are loaded (the user's rule, 26 Nov 2026). A change asks first in the confirmation
  dialog (below) only when it replaces or removes what the pages are in (another batch or group, a
  chosen representative) or touches selected pages the filters hide now: their batch or group now,
  those hidden; else it is done at once. After a filter change the bar says how many selected pages the list
  doesn't show, with "Keep only the listed ones". Show more goes once every page is shown. Test:
  `status-select-tool.test.mjs` (one test batch, removed after).
- **One confirmation everywhere** (26 Nov 2026, the user's rule: consistent throughout the tool):
  `ask.js` is the only way to confirm, a modal dialog with the question, boxes of what it touches
  (up to six items each), a note, then the choices (the main one dark, a dangerous one red; Esc:
  the last, Cancel / Keep it). Used for approving a page of a group, withdrawing a message, a
  change to many pages on the status page and revoking an invitation. Never a question in place of
  a page's own buttons. Styles: `ui.css` `.ui-dialog`.
- **Approving a page of a group asks first** (26 Nov 2026): the dialog lists the group's other
  pages by what happens to them (not reviewed yet / in review: they count as approved; other
  statuses: kept, shown with the group's approval; already approved), with Approve the group /
  Cancel (Esc: Cancel). Not asked when the page is in no group, alone in it, or its group is
  approved already. Nothing is written on the other pages.
- **Labels out of the way** (26 Nov 2026): the pages' labels fade out while the pointer is on
  them (and 14 px around): the frames' own mouse moves, the extension's bridge for Live (0.4.0).
- **Live: the real stryker.com page** (25 Nov 2026, `extension/`; for everyone since 30 Nov, mostly the reviewers): with the
  review extension (Chrome / Edge, loaded unpacked from `review-live-extension.zip`, linked by the
  **⬇ Extension** button at the top right of the review tool and on the start page) Compare with offers **Live**: the real, interactive stryker.com page.
  The extension removes stryker.com's framing headers only for www.stryker.com framed by a review
  page (`rules.json`, aem.page / aem.live / localhost), and its bridge inside that page sends the
  tool its anchors and scroll position (as `sync.js` does) and scrolls on request: Scroll Sync both
  ways, the approach of fullyframe. Notes go on it since 0.5.0 (16 Dec 2026, below: their picture
  from the extension's capture of the window; an older extension: note mode switches to the
  Screenshot). (Snap, 0.2.0, was removed in 0.3.0: no more than a screenshot of
  one's own, pasted into the chat.) Without the extension nothing changes. After changing the extension: bump its
  version, `node tools/review/extension-zip.mjs`. Test: `live-extension-tool.test.mjs` (Chromium
  with the extension, from a copy: Chrome writes into the folder it loads).
- **The review page's panels, 30 Nov 2026:** no "Open in a new tab" section any more (its links
  are in the toolbar: EDS ↗, As-is ↗ where the review has it, Source ↗, DA ↗ for the AOE team; the
  status and summary pages are in the top bar). The **Source shot** box (the shots' dates, Refresh
  for the AOE team, what the change check found) opens from the **▾** joined to Screenshot (one
  button, always there), which works as before; the box closes on Esc, a click anywhere else
  (inside the pages too) or another view. Every dropdown triangle on the page (page box, Filter,
  Extension, Screenshot) is the same ▾, one size (`.rv-caret`). The group line under the page status takes the banner's text colour (white on
  Assigned to AOE Team, Assigned to Reviewers and Skipped).
- **Render's warning** (30 Nov 2026): without the extension, Render has a "!" badge and, on hover
  or focus, a tooltip: may not always be 1:1 with the live site; for the real page, the extension
  (the Extension button, top right). With the extension, Render and its pane are
  removed (Live replaces it; `?cmp=live` opens Live).
- **QA notes on what is on screen (16 Dec 2026, the customer's feedback):**
  - **On Live and Render too:** note mode no longer switches them to the Screenshot (only the
    Representative, another page, and Live with an extension older than 0.5 do), so a state
    behind a click (an open menu, tab or modal) can be noted. Their notes are the source's, in
    the page's px at that width, with the screenshot shown or newest (`shot`; none yet: `null`)
    and `view` (`live` / `real`), drawn on that screenshot too, at the same place; the page may
    have moved since (the risk accepted). Over Live and Render the outlines are drawn in a layer
    shaped like the page (`.rv-src-over`: the frame's width and scale, moved with its scroll, the
    bridge's for Live); the wheel in note mode scrolls them.
  - **Pictures:** Render's part drawn from its copy's document, like the migrated page; Live's cut
    from a **capture of the window** by the extension (0.5.0: `capture.js`, a background worker,
    `chrome.tabs.captureVisibleTab`; asked by the review page through `tool.js`, answered to that
    page only, kept nowhere). Chrome allows that capture only to an extension with every site's
    access (`<all_urls>`, chosen 16 Dec 2026; a site's own access isn't enough, tested). For that
    moment the tool's outlines, labels and the area's frame are hidden (`.rv-capturing`).
  - **Modals in the pictures:** a document's fixed and top-layer elements (an open `<dialog>`
    modal, the back-to-top button) are drawn where they are on screen, over the page and the
    modal's shade (`::backdrop`), at their size on screen (`note-picture.js` `onScreen`); before,
    moved up to the area with the page, they were drawn at its top, and the shade was missing.
  - **Outlines out of the way:** while a note is being added the other notes' outlines are hidden
    (the new one's and the selected one stay); **Hide outlines / Show outlines** next to + Add QA
    note toggles them any time, and leaving note mode puts back that choice (`notes.setHidden`).
  - **Selection off again (15 Dec 2026):** a second click on the selected note, in the list or on
    its number on the page, takes the selection off (before, only another note's click did, and
    the selected note's outline stayed even with the outlines hidden; `notes.select` toggles,
    `notes.selected`).
  - Test: `notes-live-tool.test.mjs` (a note over the ProCare modal of operon-d860, the outlines,
    Render, and Live with the extension 0.5.0).
- **QA notes as areas, with a picture (30 Nov 2026):** in note mode a layer over the pages
  (`.rv-area-layer`) takes a drag: the area to note (a click: 240 × 140 page px around the spot;
  the wheel still scrolls the page under the pointer). Where the drag starts gives the note's side
  (the migrated page or the screenshot) and its anchor (`at`, and on the migrated page the nearest
  text or image), like a pin; the area is `box` { x, y, w, h } in that side's px, `span` when it
  went across both sides. The note shows as a dashed outline with its number at the starting
  corner (older notes keep their pins). Its first message carries the **picture of the area**
  (`note-picture.js`): the migrated page drawn from its document by modern-screenshot (vendored,
  `vendor/`, MIT, loaded only then), the screenshot cut from its tiles (the tile action's redirect
  carries the review's CORS headers; the storage allows any origin), side by side where they were
  on screen; sent like any message picture (with its small version). It can't be made: the note
  is saved without it, and the person can paste a screenshot. Not on the screenshot while it is
  checked against the live page. **Across both sides** (1 Dec 2026): the other side's part is
  saved too (`part` { side, box, at; on the migrated page its anchor, on the screenshot its shot },
  in that side's px) and outlined there with the note's number, so neither side is left empty
  (notes saved before keep their outline on the starting side only). A pin at a side's edge is
  kept inside it. Test: `notes-area-tool.test.mjs`.
- **QA notes on the source screenshot** (25 Nov 2026): side `src`, the screenshot's version and a
  point in its pixels; with Render or Live showing, note mode switches to the Screenshot.
- **The source check in the background** (1 Dec 2026): a page that stays open 4 s has its live
  source checked against its newest screenshot (backend `shots` op `check`), without a word,
  unless it was checked in the last hour by anyone (the page's history carries its last check:
  that outcome is used, no new check). A confirmed change brings a new
  screenshot, shown at once (said in a card when the screenshot is in view; an older screenshot
  chosen stays). A note started while the check runs shows the "Checking…" card and waits for it
  on the screenshot; once checked (an outcome up to an hour old), a note shows nothing. A failed
  check is tried again when a note starts. Pages flipped past within the 4 s aren't checked.
  Test: `source-check-tool.test.mjs`.
- **Pictures in the chats** (25 Nov 2026, `pictures.js`, `pictures.css`, backend action `images`):
  for what only shows after a click on the real page, a screenshot goes with a message: pasted
  into the message box, dropped onto it, or added with **Picture**; up to 6 per message. A big
  one is made smaller in the browser first (over 1.5 MB or 4096 px: WebP, JPEG where WebP can't
  be written); a request may not be over 1 MB, so it is sent in parts of 600 KB, put together and
  checked by the backend (PNG, JPEG, WebP or GIF by its bytes, never SVG; up to 8 MB) and kept in
  Files (`<space>/images/<id>.<ext>` + `.json`: page, who, when). The message holds the pictures'
  ids (`images: [{ id, w, h }]`); the first message of a comment chat stays the comment's text
  ("Picture" when there is none) and its pictures follow as the next message. An `<img>` can't
  send the invitation, so the tool asks the backend for short-lived links (only for pictures of
  pages in the viewer's review). A click shows the picture in the viewer: − + (or Ctrl+wheel,
  − + 0 1 keys), Fit, 100%, dragged around when larger than the window, ‹ › for the message's
  others, Esc closes. A withdrawn message folds its pictures away with it (Show shows them);
  `purge-invite` removes a test invitation's pictures. Not kept across a reload: pictures added
  but not sent yet. Tests: `pictures-live.test.mjs`, `pictures-tool.test.mjs`.
- **Fast loading** (25 Nov 2026, measured on Stage: pictures shown on a reload 1.25 s → 0.3 s,
  no picture downloaded again): a picture never changes, so each one is kept in the browser
  (Cache Storage `review-pictures-v1`) the first time it is shown, and the sender's own are kept
  at once; the chat shows a small version made when it is sent (≤ 640 px wide, its top; `t` in
  the message), the viewer the whole picture; a page's picture links come with its messages
  (state action `pictures`). The page list is kept in the browser (`review-data-v1`, per
  invitation and backend, up to a day) and used at once while it is asked again; the status
  page's Refresh waits for a fresh one (`pages?fresh=1`). The backend keeps the scope sheet and
  the live index a minute in a warm container (the capture always reads them fresh). The tool
  asks for the page of its address (messages, document) at once, with the page list.
  Not used on purpose: App Builder's CDN (for files deployed with the app, not for pictures
  uploaded during the review) and its action-response cache (keyed by address, not by
  invitation: it could hand one person's answer to another). The database reads are by key
  (~0.1 s), so no index was needed.
- **One design for every page** (`ui.css`, `bar.js`, 25 Nov 2026): the same dark top bar with
  the tools in the order of the work, page heads with the title and when the page was read,
  cards, pill buttons, status tiles that filter the list when clicked, tables whose head stays
  while the page scrolls (on phones they scroll sideways in their box). Keep new pages on the
  tokens of `ui.css`; the class names the code and tests use did not change.
- **Help on every page** (`help.js`): an ⓘ at the right end of every top bar opens a dialog
  about the page for the viewer's side (reviewers or AOE team). Since 19 Dec 2026 (the client
  asked for step-by-step guides) the dialog is as large as the window allows, with its contents
  on the left (from 900px). The Status, Summary and review pages start with **The statuses** (a
  diagram of a page's way through them, then a table: what each status means, who sets it, what
  comes next; the AOE team's adds Not published yet), then **Step by step** (the page's tasks as
  numbered steps, a card each), then the page's parts. The start page starts with **From start
  to finish**: a diagram of a page between the two teams (a lane each; one under the other on
  phones) and the end-to-end guides (a reviewer's first review, groups, working as a team; the
  AOE team's side), then The statuses. The texts live in `help.js` (`HELP` for the parts,
  `STATUS_ROWS` for the statuses, `TASKS` for the steps: `all` for both sides, `reviewer` /
  `aoe` for one); the labels come from `threads.js` (`STATE_LABELS`). Keep them in step with the
  pages.
- **Kept up to date** (25 Nov 2026, `live.js`): the review page, the status page and the
  summary page ask the backend again every 15 s while their tab is visible (at once when it is
  shown again; nothing in a hidden tab). The review page draws its chats, notes and status again
  only when something changed, and a message box being typed in keeps its text, cursor and focus
  (not while changes are on their way, a dialog is open or a status field is in use); the status
  page keeps filters, selection and scroll and waits while a row is edited; the summary keeps its
  scroll. Each check is one small call (~0.05 GB-s): ~6% of the App Builder pack for 10 people, 8
  hours a day. (App Builder can't push to the browser: it asks.)
- **The summary page** (`summary.html`, the results page until 25 Nov 2026; older links to
  `results.html` forward): for every invitation, the customer's too, within its pages; linked
  from the review tool and the status page, and given with every new invitation. The "Hide test
  entries" switch is the AOE team's only (test entries are hidden for everyone else). The
  invitations' `results` right is no longer used.
- **QA notes start their chat**: a new note asks for its first message (no subject of its own);
  "Add note" saves the note and that message at once and opens the chat; note mode ends, on Cancel too
  (since 1 Dec 2026: **+ Add QA note** again for the next one). A note is referred to by
  its number ("note 4 on page X"): numbered by creation, withdrawn notes included, so a number never
  moves. The list shows the newest note on top (since 1 Dec 2026). Edit changes the category or
  withdraws the note (**Withdraw QA note**, asked first; called Delete until 1 Dec 2026, like
  Withdraw on a message: the data keeps `deleted: true`). Since 30 Nov 2026 a withdrawn
  note is folded away for everyone ("QA note withdrawn by …"), its pin hidden: anyone can open it
  (**Show**, on their side only) with its chat. It counts as done, not open (a page approved after
  it counts as resolved). The rules: `threads.js` (`isWithdrawn`, `withdrawnOf`, `isDeletedNote`,
  `firstText`), used by the backend, the tool, the summary page and the AOE summary.
- **A QA note's category** (10 Dec 2026, the team's list): Content, Images & Assets, Layout &
  Presentation, Responsive Behavior, Links, CTAs & Functionality, Accessibility, Other
  (`CATEGORIES` in `notes.js`; the same list in `summary-page.js` and `summary.js`). A note keeps
  a short key (`cat`); the earlier ones kept theirs and show the new names: `text` → Content,
  `image` → Images & Assets, `layout` → Layout & Presentation, `link` → Links, CTAs &
  Functionality, `other` → Other. New keys: `responsive`, `accessibility`. A new note starts on
  Content. (Performance Score and a separate CTAs & Functionality were in the list for a day,
  `performance` and `cta`; no note used them, so they were removed, not mapped.)

## The status page (customer and AOE team)

One page for both sides (`status.html`, opened with the review link, or from the tool's
"Review status of every page"): what it shows depends on the invitation. **The customer**
(reviewer invitations) sees the published pages of its review with their states, batches,
groups and filters, worded for its side; **the AOE team** also gets the organising box, the
Migration scope box, "Not published yet" and Edit in DA. The backend refuses the
AOE team's operations to reviewers anyway. Pages open in a new tab. **The page keeps its state
on refresh** (in the browser): the picked status tiles, search, template, state, order, "only
new", how many rows are shown and the scroll position; the batch, group, representatives and
area filters are shared with the tool; "new since my last visit" counts from the tab's first
load, so a refresh isn't a new visit.

## Migration scope and published pages

The review's pages come from the **migration scope table** in Document Authoring,
`review/migration-scope` (a sheet: `source` = `https://www.stryker.com/….html`, `eds` = the EDS
path, `template` = the AEM template), together with the **live query index** (the published
pages). The backend's `pages` action reads both (the previewed sheet: edit it in DA, then
**preview** it) and checks the table.

A scope page counts as **published** when it is in the live index, or when Adobe's admin service
says it is published (its publish time, which the backend reads every 10 minutes, `lib/published.mjs`).
Since 11 Dec 2026: the index leaves some folders out (`/drafts/`), so scope pages there, e.g.
`/us/en/drafts/standardisation/…`, never counted as published and never got their first shot.

- **Reviewers** see the pages of the scope that are **published**. A page published later joins
  by itself, "Not reviewed yet"; the filters (batch, group, template, area) count the published
  pages.
- **The AOE team** sees the whole scope on the status page ("Not published yet" for the others)
  and organises batches and groups on all of it. The **Migration scope** box lists: pages
  published but not in the table, rows of the table to correct (a source or an EDS page in two
  rows, an address that isn't a stryker.com page), sources to correct (a first shot failed: the
  source answers 404 or redirects to another page), pages waiting for their first shot, the
  capture's last run and its browser check.
- The table started (23 Nov 2026) with all 2,553 pages of the migration catalog
  (made once from the catalog): the 568 pages with a first shot keep their known pair, the others have
  their EDS path by the importer's rule (renamed pages: change the row). The AOE team removes
  what is out of scope. A local copy is in the workspace (`content/review/migration-scope.json`).
- **Behind the site login** (27 Nov 2026): since the site login is on for the preview addresses,
  the backend can't read the previewed table (401). It falls back to **its own copy**
  (`main/scope-copy.json` in its storage, `lib/scope.mjs`). An AOE member's Status page reads the
  table through the site login, compares fingerprints and hands it over when it changed (`pages`
  POST `scope-copy`). The admin op `scope-copy` writes it too (with `data`) or tells its date.
  The Migration scope box says when the copy is in use.
- **Site token** (9 Dec 2026): the backend reads the table itself with a site token of
  strykerenterprise/stryker-com (in the site's preview access, kept in the backend as the package
  parameter `REVIEW_SITE_TOKEN` on Stage and Production, set like the database credential, see
  `backend/DATABASE.md`; never printed). It sends it only to the site's own addresses and keeps its copy in step, so new
  rows reach reviewers within a minute without anyone opening the Status page; the copy stands in
  only if the token stops working (the Migration scope box then says so again).
- **Publish and preview times** (9 Dec 2026): the label of the migrated side says when the page
  was last published and previewed. Only Adobe's admin service knows; the backend asks it itself
  every 10 minutes (a bulk status job for the site, schedule `review-times`, admin op
  `published-refresh`) with an Admin API key of the site, role `basic_author` (reads status,
  can't publish; package parameter `REVIEW_ADMIN_KEY`, expires 9 Dec 2027). The AOE team's
  browsers still hand over what they read through Sidekick (Status page, review page).

## Live: the source page, rendered now

**Live** (next to Source) shows a **live copy of the stryker.com page**, rendered on request by
the backend's browser (action `live`) at the width being viewed, next to the page under review,
synced by text like the as-is page.

- **Why a copy:** stryker.com refuses to be shown inside another site (`X-Frame-Options:
  SAMEORIGIN`, a strict CSP) and answers 404 to every request that isn't a real browser, so the
  page can't be framed or fetched directly. The backend's browser (which loads it as for the
  shots) gives its rendered page with **every script removed** and a `<base>` to stryker.com;
  the reviewer's browser loads its stylesheets, images and fonts from stryker.com (its fonts
  allow any site). Shown in a same-origin frame (a blob URL, sandboxed, no scripts), so the sync
  reads it like the as-is page.
- **What it is not:** not clickable as on stryker.com (menus, tabs, carousels stay as rendered;
  a link opens the real page in a new tab), and **not evidence**: the dated shots are. No
  analytics, trackers or ALTCHA run, so the copy leaves no traces on stryker.com's statistics.
- **Per width:** stryker.com builds some parts with its scripts for each width (the main menu at
  1024 px), so each width is its own copy. A copy is kept 10 minutes (the tag says when it was
  rendered; **Render again** makes a fresh one). Measured: ~5 s the first time (the browser
  starts), ~3 s with a warm browser, instant when kept.
- The source: the migration scope table's (client review), else the newest shot's, else the
  tool's snapshot facts (standard review).
- **How close it is** (measured 24 Nov 2026, `backend/test/live-fidelity.mjs`: the real page in a
  browser vs its copy, 7 pages of 6 templates at 1440 and 375): the same page height and text on
  every page, 0% of pixels different on all but the home page at 1440 (5%: its banner video
  shows its poster frame). Two causes were found and fixed: count-up numbers caught mid-count
  (the backend now waits until the page's text stops changing, at most 4 s: pages with count-ups
  take ~4 s) and videos played from an in-browser stream (now their poster image).
- **What can still differ:** anything moving (videos show their poster, carousels the slide at
  render time, animations their end state); embedded players and widgets in frames (videos,
  maps, Marketo forms) that need their own scripts; parts that depend on the window's height
  (the Live frame is as tall as the pane); content stryker.com varies by visitor (location,
  personalisation: the backend is a first-time visitor without cookies); the page changing
  after the copy was made (kept 10 minutes: Render again). A source that redirects is refused
  (never another page than the one in the table).

## Source shots taken by the backend

The backend takes the source shots itself (action `capture`, a browser inside App Builder):

- **First shots:** every 15 minutes (a scheduled trigger, `admin.mjs schedule`) it takes the
  first shot of every published page of the scope without one, with the source from the table,
  within ~15 minutes of the page being published. When the page was first seen published is
  recorded with the shot.
- **Refresh source shot** (AOE team): the request starts a capture at once; the new shot shows
  in the tool within minutes (the tool looks for it by itself).
- **Checks:** the source must answer 200 and not redirect to another page, else the page is
  listed as a source to correct (tried again when its row changes, or after a day); a failed
  Refresh shows its reason in the tool.
- **Evidence** as for every shot: never replaced or removed, the date each width was taken, the
  URL, status, final URL and title, a SHA-256 of every tile. The backend's tiles are in its own
  storage (only the backend writes there) and reach the tool through the `tile` action (a
  redirect to a short-lived read link). The first shots of 23 Nov were taken locally and uploaded to
  DA; since 27–30 Nov they are in the backend's storage too (`backend/tiles-to-files.mjs`, every
  tile checked by its SHA-256).
- **The browser** (`backend/browser/`): the Runtime container is Debian 10 (glibc 2.28), so
  Chromium is pinned to 133 (the last build with Amazon Linux 2 libraries), with Debian 10's own
  NSS / NSPR shipped in the action (`debian-libs.json`, checked by SHA-256 at deploy). A daily
  browser check reports in the Migration scope box if it stops working (e.g. after a change of
  Adobe's container). Measured: ~15 s per page (three widths), about 14 pages per run.
- Admin: `admin.mjs capture-state --space main`, `admin.mjs schedule --json '{"enabled":false}'`
  (off) or `'{"cron":"*/15 * * * *"}'` (on).

## Review batches and filters (`batches.js`)

The AOE team splits the pages into numbered **review batches** (one batch per page) and works
through them one by one; everyone filters by batch and by area.

- **From a list** (status page, "Select pages from a list", both sides since 4 Dec 2026): paste
  the pages, one per line (client URLs `https://www.stryker.com/us/en/….html`, spreadsheet cells
  in quotes; this site's URLs and paths work too), **Select these pages**: they become the
  selection, and the selection bar moves them to a batch (the AOE team), a group or a new group,
  sets their status, owner or representative, with its usual questions and warnings. **Use the
  pages shown** fills the box with what the filters show. (Before 4 Dec the box was the AOE
  team's and marked batches and groups itself: Mark, Take them out, Make the representative.) Lines that are no page of the
  review are listed back, never guessed (the page name: the importer's cleaned segments, `.html`
  and `/index` dropped). Marking moves a page out of any other batch.
- **Filters:** batch chips on the status page (several at once; none = all; "No batch"), the
  Filter popover by the tool's page picker (batches and area); the page picker, the count and
  page stepping go through the filtered pages. The chosen filters are kept in the browser, the
  same for both pages. The status page also shows each page's batch and area; the tool shows the
  page's batch by its status badge.
- **Several choices in every filter (15 Dec 2026):** Template, Area, Group, Owner and Tag each
  take several choices (a page passes with any one of them; different filters together: all of
  them), like the batches, states and QA checklist. Each is a dropdown of ticks with a search box
  (type words of a name; Enter ticks the only one left), **Clear**, Esc or a click elsewhere
  closes it (`multiselect.js`, the same on the status page and in the tool's Filter popover; the
  status page's button says what is chosen, e.g. "Owner: Me, Ana +2"). The shared filters keep
  lists (`templates`, `areas`, `groups`, `owners`, `tags`); one value from before (a saved view,
  a link from the Summary, the browser's stored filters: `template`, `area`, `group`, `owner`,
  `tag`) is read as a list of that one (`getFilters` / `setFilters`). The status page's **State**
  select is gone: the status tiles above the list choose the states (several, as before).
- **Data:** kind `batch` on item `page` (a number 1–999, or null), saved by the AOE team only
  (the backend refuses reviewers), several pages in one save, the newest wins (no rev check).
  Organisation data, not review activity (`threads.js` ORG_KINDS): it never changes a page's
  state, threads, latest activity or "new". The overview action returns each page's batch.

## Groups and representative pages

**Groups** are pages of exactly the same structure (called groups, not templates: "template"
means something else here), numbered, one group per page. Each group has one **representative
page**: the only page the customer reviews, to approve the whole group. Set by hand, like batches:

- **From a list** (both sides): "Select pages from a list" on the status page (above), then the
  selection bar's **Group** (an existing group or **New group**, with its description) or **Make
  representatives**. A page moved to another group (or out) is no representative any more; each
  page made a representative replaces its group's earlier one; pages in no group, or two pages of
  one group, are refused with the reason.
- **Filters:** Group (groups, and "In no group"; several since 15 Dec 2026) and **Representative pages only** on the status
  page and in the tool's Filter popover (kept with the batch and area filters). The status page's
  Batch / group column and the tool's badge show "Batch 2 · Group 5 ★" (★ = the representative).
- **Data:** kinds `group` (a number 1–999 or null) and `representative` (true / false) on item
  `page`, AOE only, newest wins; organisation data, no review activity. A page is only a
  representative while it is in a group. The overview action returns `group` and `representative`.
- **The representative is a suggestion** (user, 23 Nov 2026): chosen or changed any time, or
  none; a group without one has its **first published page** (path order) as representative,
  shown ☆ ("Group 5 ☆"; ★ = chosen) and counted by "Representative pages only".
- **Groups by template, with a description (30 Nov 2026):** a group's id is its template and its
  number within the template, `product-detail-g3` (the `g` keeps the number apart from the
  template's name; `threads.js` `GROUP_ID`, `nextGroupId`). Groups are chosen from a list (their id,
  description and page count) or made new ("New group": the next number for the selected pages'
  template, numbered after every group in use, `overview` `groupIds`). What a group consists of:
  its **description**, written by whoever defines it (`backend/lib/groups.mjs`, `groups.json`; the
  overview's `groups`, written with overview POST `group-info`; a reviewer for groups with a page of
  theirs). Pages of other templates in one group are allowed but said first. Older groups (numbers)
  read as `g<N>` until admin `groups-rename` gives them their template ids (dry run by default,
  `apply: true` to write; Stage done on 30 Nov 2026).
- **Who organises what (30 Nov 2026):** batches are the AOE team's (their plan); groups and
  representatives both sides', within their own pages (`threads.js` `ORG_BY_ROLE`, checked by the
  save action). On the status page both sides tick rows, edit a row's group and use the Groups box.
- **Bulk statuses (30 Nov 2026):** the selection bar sets one status for the ticked pages, each
  side its own (reviewers: In review, Send to the AOE team, Approve, Skip; the AOE team: Send back
  to the reviewer), asked first with their status now and what is left out. Sending back: only
  pages published with their newest version (a bulk status job of Adobe's admin service through
  the AOE team's Sidekick), the others left out and listed. Approving pages of groups says how many
  other pages count as approved with them. The save action takes up to 3,000 status changes, each
  with its own page, reads each page's status as stored and saves with the usual rev check.
- **Page statuses from a spreadsheet (30 Nov 2026, `import-statuses.mjs`):** the export's page
  column (the stryker.com address or the EDS path, matched through the migration scope table),
  status column (In review, Send to the AOE team / Waiting for the AOE team, Approved, Skip,
  Waiting for the reviewer, Not reviewed yet, …) and, if it has one, who set it (`--by` for rows
  without). Through admin `page-states`: each status written with the side that sets it, as the
  person named, with the usual rev check and tagged with the import's id. A dry run unless
  `--apply` (what changes, what is already so, rows not understood); `--target stage` by default,
  `--target production` for the live review. `--apply` saves the statuses before in
  `migration-work/status-imports/<id>.json` (git-ignored: names); `--undo <that file> --apply`
  puts them back exactly (pages without one: not reviewed yet again; pages changed since the
  import: left as they are). Tested on Stage on 30 Nov 2026.
- **Approving the representative approves its group** (since 3 Dec 2026 only the
  representative's approval: the client checks important pages of a group one by one, assigned
  to someone, then approves the representative last; any other page approved is approved alone).
  The representative: the chosen one (★), else the group's first published page (☆); the
  overview works it out over every page of the review (the published pages from the site's
  index), then answers with the viewer's. When it is approved, every other page
  of the group shows "Approved with its group" (status page, tool); those not reviewed yet or in
  review count as approved, the others keep their own state too (`withGroupApproval` in
  `threads.js`, used by the overview and the tool). Since 30 Nov 2026 a page set to **In review**
  by hand after the group's approval keeps In review (`approvedWithGroup`): someone chose to look
  at it again. Derived, nothing written: a page moved out of the group
  leaves the approval.

**Changing it** (status page, AOE team), besides the paste box:
- **A page's row:** **Edit** in its Batch / group cell: the batch, the group, "Representative
  of its group"; an empty number takes the page out. Save or Cancel.
- **Several pages:** tick them (the header's tick: every page shown); the selection bar moves
  them to a batch or a group, takes them out of their batch or group, makes them the
  representatives of their groups (one per group) or clears that.
- **Groups and their representatives:** every group with its pages; choose its representative
  from its pages, or **None chosen** (its first published page stands in, ☆); **Take out** a
  page of the group (its page list stays open while you work).
- Every change is saved at once and kept in the audit; the message under the selection bar
  says what was done once the page shows it.

## Colour tags (7 Dec 2026)

Eight fixed colours (`threads.js` `TAG_COLOURS`: light gray first, then red, orange, yellow,
green, blue, purple, pink), several per page, shared by both sides for whatever they want them to
mean (the customer's own internal logic, without a feature built for it). Each colour may have a
name; without one it is just its colour.

- **Stored:** each colour a page entry of its own, `tag-<colour>` on item `page`, `true` or
  `false`: organisation like batches and groups (`ORG_KINDS`), so tags never change a status, an
  approval or the latest activity, many pages are tagged in one save, and two people tagging one
  page never overwrite each other. Both sides may set them (`ORG_BY_ROLE`).
- **Names:** `<space>/tags.json` (`backend/lib/tags.mjs`), written by either side with
  overview `POST { op: 'tag-name', colour, name }` (up to 40 characters; empty: the colour
  without a name); the overview gives `tagNames` and each page's `tags` (palette order).
- **Status page:** a Tags column (a click on a row's dots opens the 8 colours to tick, saved at
  once), **Tag** in the selection bar (Add; Remove asked first), the **Tags** box (each colour's
  name and its pages, a click filters), the **Tag** filter (shared with the review tool's Filter
  popover: a colour or No tag).
- **Review page:** the page's tags under its owners in the status panel, to tick the same way.

## Status names and Provisionally Approved (18 Dec 2026)

The page statuses were renamed with the client (the stored values stay): **Assigned to Adobe**
(waiting-aoe), **Assigned to Stryker** (waiting-customer), In review, **Resolved & Approved**
(resolved), **Approved** (approved), **Not reviewed** (unreviewed), Skipped: not migrated, and
Not published yet. The names live in one place, `threads.js` `STATE_LABELS`, used by every page.
The teams keep their names elsewhere (AOE Team, Reviewers) for now.

**Provisionally Approved** is new: a page the client approves without reviewing it (a less
important one), so they can tell those apart from the pages reviewed and approved.
- Set by the reviewers only (`provisional` in `STATES_BY_ROLE.reviewer`), with the review page's
  **Provisionally approve** button or the Status page's selection bar; pressing it again clears it,
  and it can be changed to any other status later.
- It **counts as approved** everywhere (`APPROVED_STATES`, `isApprovedState`: Resolved & Approved,
  Approved, Provisionally Approved): the Summary's "approved" figures, the start page's tiles, the
  approved list. A group's representative provisionally approved approves its group the same way;
  the other pages count as provisionally approved (`groupApproved.provisional`).
- Colour: a faded sage green, with a dashed edge on chips and buttons, so it doesn't read as
  Approved's brighter green.
- The admin's bulk status import also takes the new names (Assigned to Adobe, Provisionally
  approved, …).

## The QA checklist (14 Dec 2026)

The customer's request: per page, which of the QA notes' categories the team has checked, so their
team keeps track of what was looked at already. The categories are the notes' own
(`threads.js` `NOTE_CATEGORIES`, one list for the notes, the checklist and the summaries):
Content, Images & Assets, Layout & Presentation, Responsive Behavior, Links, CTAs & Functionality.
Since 19 Dec 2026 **Accessibility and Other are no checklist categories** (the client won't use
them; `RETIRED_CHECKS`): they stay QA note categories. Their ticks saved before stay organisation
entries (`ORG_KINDS`: never activity), but nothing reads them (`CHECK_CATEGORIES`,
`checkCategory`) and the backend takes no new one (`REVIEW_KINDS`); saved filters drop them.

- **Stored:** each category a page entry of its own, `check-<category>` on item `page`, `true` or
  `false` (`CHECK_KINDS`): organisation like the tags (`ORG_KINDS`), so a check never changes a
  status, an approval or the latest activity. Both sides tick (`ORG_BY_ROLE`). The page's state
  and the overview give `checks: { <category>: { by, at } }` for the ticked ones.
- **Review page:** the **QA checklist** box between the page's status and its General page
  comments, closed at first (opened, it stays open from page to page in that tab): a tick per
  category, with who ticked it and when, saved at once (`checklist.js`).
- **Filter** (shared by the status page and the review tool's Filter popover, `batches.js`):
  categories, and **Not checked yet for one of** (the pages with at least one of them left) or
  **Checked for all of**; each category with how many pages are not checked yet.
- **Status page:** a **QA checklist** column (how many of the 7 are checked, a square per
  category; hovering says who checked which, when; sorted by how many are checked).

The status buttons under the page's status (14 Dec 2026) each show their status's colour (the
same as the status banner and the Status page's tiles); the one chosen has a ring and a tick.

## The Status page, redesigned (18 Dec 2026)

The client found the page confusing (filters, tools and settings mixed, the list below the first
screen). After three rounds of mockups (`tools/review-mockups/`, local only) the page is:

- **The status tiles on top**, in one row (the title, "Last read" and Refresh are gone: the page
  updates itself every 15 seconds). They are the status filter (one or several); Status is in no
  other place.
- **Views as tabs** (`viewtabs.js`): a set of filters with a name and a description (the line
  under the tabs, ✎ to edit it on your own views; it folds away while the list is scrolled). The
  built-in views can't be overwritten: My team's turn (the pages assigned to the viewer's team),
  Assigned to me, New for me (New since my last visit), All pages. Then your saved views, then
  views not saved yet (in italics; closed from their ▾, no × on the tab so none is closed by
  accident). **+ New view** opens one with no filters. The open
  tab's **▾**: Save changes, Save as a new view, Discard changes, Duplicate (a copy, not saved),
  Rename, Edit description, Delete (asked first); the names in the shared dialog (ask.js). A view
  changed since it was saved gets a yellow dot before its name. Every tab keeps its own filters, changes
  included, in this browser until saved, discarded or closed (a refresh keeps them). **Your views
  are yours only** (19 Dec 2026): kept in this browser under your name (two people on one browser
  each have their own), never sent to the backend, so they don't follow you to another browser;
  the built-in views are everyone's. The open
  tab's filters are the shared filters (`batches.js`): **the review tool lists the pages of the
  view open on the Status page**, and a change made in the tool is the open view's change. A
  first visit opens All pages; filters set before the views become an unsaved "My filters" view.
  The saved views of before (`views.js`, removed) become saved views here once.
- **What is shown, said once**: "37 of 2 563 pages", each filter that is on as a chip (× takes it
  off), **Clear all**.
- **The table**: every column at first, sideways scroll; its first column holds **⚙** (which
  columns show; Status and Page always) and **⇅** (the order: My team's turn first, Latest
  activity first, Page path A–Z; a column's heading still sorts by it). The table scrolls in its
  own box under the list's head (its place kept on refresh). "Threads" is now **Chats**.
- **The panel on the right** (like the review page's): vertical tabs **Filters** (with how many
  are on) and **Manage** (with how many scope items to look at), its own scroll, its width dragged
  at its left edge (double-click: 300 px), a click on the open tab folds it away; all kept in this
  browser (`status-panel`). Filters come in two styles to compare: **Lists** (each filter's
  choices with their pages, ticked in place; a search box and Show all in the long ones: like an
  online shop) and **Compact** (`multiselect.js` dropdowns grouped by question). Batch is a filter
  there too (the batch chips are gone). Manage holds the tools that are no filters: Select pages
  from a list, Tag names, Groups and their representatives, the Migration scope (AOE team).
- **The Actions bar** (was the selection bar): at the bottom of the window, only while pages are
  ticked; each action named for what it does (Set status…, Assign owner…, Add or remove a tag…,
  Move to a group…, Move to a batch… for the AOE team, Representatives…), its choices in a small
  panel above the bar; Clear the selection. What a change did is said in the bar.
- **No page scroll** (19 Dec 2026, from 900 px wide): the window holds the list and the panel,
  each scrolling on its own (overscroll contained: the end of one never scrolls the other); the
  list reaches the window's bottom edge (Show more at its end); the status tiles and the
  description fold away while the list is scrolled, back at its top. The list is the containing
  block of what is positioned inside it (each row's hidden tag labels made the page as tall as
  the list before). Narrower, the page scrolls as before, the panel under the list.
- **The panel's filters** (19 Dec 2026): Clear all filters on top (the same as the summary's),
  then **Search for page(s)** as the first filter; both styles list the filters in the order Batch,
  Tag, Group, Owner, QA checklist, Template, Area, then the switches (only representative pages, new
  since my last visit); FILTERS and MANAGE in capitals.
- **The review tool's Filter** (19 Dec 2026) in the same order and words: Clear all filters,
  Search for page(s), Status (its ticks stand for the Status page's tiles), Sort, then Batch (a
  dropdown now), Tag, Group, Owner, QA checklist, Template, Area, Only representative pages. Its
  line on top ("Filtered: n") follows every change. The sorts are named as on the Status page's ⇅
  (My team's turn first, Latest activity first, Page path, A–Z).
- **Search by address** (19 Dec 2026, `batches.js` `searchMatches`): the Search for page(s) box
  (here, in the review tool's Filter and its page box) takes whole addresses pasted in, besides
  words: the stryker.com address (matched with the scope table's source, so renamed pages are
  found too; `.html`, `/index`, letter case, the query and `#` don't matter), the migrated page's
  on any host (aem.page, aem.live, localhost: named as the importer names pages, `foot---ankle` →
  `foot-ankle`), a review tool link (`?page=`) or a Document Authoring one (`da.live/edit#/…`).
  Several addresses show each of their pages; words next to them must match too.
- **The QA checklist filter** (here and in the review tool's Filter) asks plainly: Still to check
  (at least one of the ticked categories not checked yet) or All checked. Both are greyed out until a
  category is ticked (they do nothing without one), and each tick adds to the ticked ones.
- Test: `status-views-tool.test.mjs`; the other Status page tests use the Compact style or open
  the action they need.

## The status page's table (7 Dec 2026)

Every page of the tool is as wide as the window. The status page's table has its own scroll box
(sideways when its columns are wider than the window, down within the window, so its header row
stays in view), fixed column widths dragged at a header's right edge (double-click: the default
width), and a click on a header orders the list by that column (again: the other way; Page
orders by the page path). Widths and order are kept in this browser (`status-columns`); choosing
an Order in the filters takes over again. The shared Order's "Title" is now **Page path (A–Z)**
(the review tool's list too).

## Edit in Document Authoring (AOE team)

The AOE team gets a link to the page's document in the DA editor: **DA ↗** in the tool's
toolbar (next to EDS ↗ and Source ↗, since 30 Nov 2026) and "Edit in DA" next to each page
on the status page. `editUrl(path)` (`pages.js`): `config.edit` + the base prefix + the path (a
folder's page: `…/index`). Reviewers don't see the links; editing needs DA rights anyway. A page
whose document is no longer in DA (it is still published) opens an empty document: don't save it
there by mistake.

## Invitations (until the switch-over)

Before the DA sign-in, everyone took part through an **invitation link**, made by the developers
(`backend/admin.mjs invite`) or by the AOE team on an Invitations page. The People page replaces
them; the Invitations page was removed on 1 Dec 2026. The backend still accepts the links made
before (the old tool on `client-review-v3`) until they are revoked on Production
(`SWITCHOVER.md`, step 11: admin op `revoke`). Its `invites` action and `admin.mjs invite |
invites | revoke | forget-test-invites` stay until then; `backend/test/invites-live.test.mjs`
tests them.

## The review backend and its spaces

One App Builder backend (project "Stryker std review", **Production** workspace `892544-strykerstdreview` (the live review, since 24 Nov 2026; Stage,
`892544-strykerstdreview-stage`, is the test workspace: backend/README.md, "Two workspaces")) serves both reviews. An invitation's scope names its **space**;
the actions read and write only that space's entries:

- `std` (no space named, the invitations of before): keys `p.…` / `g.…`, audit files `audit/…`.
- `main`: keys `main.p.…` / `main.g.…`, audit files `main/audit/…`.

The admin action takes `--space` on every op (default `std`). Invitations (the credential is the
workspace's, in Settings):

```
node tools/review/backend/admin.mjs invite --space main --name "Jane Doe" --paths /us/en --days 30 [--results] [--host client-review-v3--stryker-com--strykerenterprise.aem.page]
node tools/review/backend/admin.mjs invite --space main --name "AOE_name" --paths / --days 90 --role aoe
node tools/review/backend/admin.mjs invites --space main
node tools/review/backend/admin.mjs export --space main
```

`--host` points the link at another preview (a branch before its merge). Treat links like
passwords. Deploy after backend changes: `node tools/review/backend/deploy.mjs` (both reviews use
it: keep std's keys and behaviour unchanged).

## Source shots and their history

A **shot** is a snapshot of the source page (www.stryker.com) at one width (1440, 860, 375):
JPEG tiles (4000 px) and the text / image anchors of the live page (backend action `capture`; ALTCHA, the
cookie banner and trackers blocked). One capture of a page at every width is a **version** of
its shot history.

**The history is evidence: kept back to the first shot, never changed, never removed.**
- Every version is kept with the date and time each width was taken, the source URL, the HTTP
  status and final URL (from the second version on), who asked for it and when, when it was
  recorded, and the **SHA-256 of every tile**.
- It lives in the backend's file store (`backend/lib/shots.mjs`, `<space>/shots/<page>.json`),
  not in its entry store (entries there expire after a year at most). The backend refuses a
  version whose id is there already, and has no operation that removes a real page's shots
  (`purge-test` removes `/test/…` pages only).
- The tiles are in Document Authoring: the first shots at `<folder><page>/<width>/<n>.jpg`, later
  ones at `<folder><page>/<shot id>/<width>/<n>.jpg` (id `s-YYYYMMDD-HHMMSS`, UTC). Uploads never
  go over a file that is there already. **To check a tile**, compare the SHA-256 of the
  original in Document Authoring (`admin.da.live/source/…`) with the history: the preview serves
  a re-optimised copy, whose hash differs.
- The first shots (23 Nov 2026, 568 pages × 3 widths, 1,964 tiles) were taken by a local capture
  (its scripts since removed) and recorded after every tile was checked against its original in
  Document Authoring (all identical).

**In the tool** (Feedback panel, "Source shot"): the history, newest first (first shot and
newest marked), the shot's date and source URL; an earlier shot can be shown (the source tag
says so). The AOE team's **Refresh source shot** asks for a new shot (backend action `shots`,
one open request per page, kept in the backend's audit). The request shows in the box until the
new shot is there, or with the reason it failed (then **Ask again**). A page without a first shot
gets one from the backend's next scheduled run.

**Taking the shots:** the backend takes every first shot and every requested one (*Source shots
taken by the backend*, above). The local capture scripts of 23 Nov 2026 (capture, upload to DA,
recording, refresh, and the per-page facts committed with the tool as its fallback without the
backend) were removed on 1 Dec 2026; git history keeps them.

## Planned

- Port spaces, batches, groups and the edit links to `standardise-v3` (its backend code has no
  spaces yet: never deploy the backend from there before that).

## Storage and speed

The backend keeps the review in two App Builder stores:
- **App Builder Database** (Data Services: Amazon DocumentDB, every write kept on several
  storage nodes; `backend/lib/dbstate.mjs`, `backend/DATABASE.md`): **one document per page**
  of a review, its saved items as fields (a comment, a reply, a page status, a batch number…,
  each `{ v, by, at, rev }`); one document for the group choices, one per invitation. A page is
  read with one request from the primary (it always shows what was just saved), a save writes
  its items in place, and the rev check (someone else changed it meanwhile → a conflict) is done
  by the database inside the write. No end date. Since 24 Nov 2026 (the old State store held
  test data only: copied over, then emptied; its final copy is in Files,
  `backups/state-final/`).
- **Files** (blob storage): what must stay or is large: the audit, the shot history and its
  images, the capture's record, the Live copies, the signing key, the daily backups and the
  **review's summary**.

**The review's summary** (`backend/lib/summary.mjs`, `<space>/summary/overview.json`): every
page's state in one file, so the overview (status page, the tool's batches and groups) reads one
file (~0.1 s) instead of every entry (5 s and more, growing with the review). Saves keep it
current (organisation directly, other changes their page computed again); built again from every
entry when missing, after admin operations that change entries, on the status page's
**Refresh**, and every 15 minutes by the capture's schedule. Each page's part carries the time
it was computed; writers merge by keeping the newer part.

**Backups (the data must not be lost):** Adobe restores deleted database data only
best-effort, so every day at 02:15 UTC (schedule `review-backup`, admin `backup`, ~0.5 s) the
backend writes a full copy of every entry and invitation of both reviews to Files,
`backups/<YYYY-MM-DD>/state.json`, kept. `admin.mjs backups` lists them,
`restore-check --json '{"day":"…"}'` compares one with the store (missing, changed),
`restore --json '{"day":"…","only":["main.p."]}'` puts back the entries missing now (never over
an existing one; audited). The audit (every change with its value before) stays the second
record. `admin.mjs db-stats`: page documents per review, invitations.

**Saving:** changes are written 20 at a time (the changes to one item in their order), each
with its rev check; organisation changes (batches, groups, representatives: the newest wins) go
to the database in bulk, 500 a call, without reading first (their value before, for the audit,
comes from the summary), up to 3,000 a request. Measured 24 Nov 2026: 220 pages moved to a batch
in ~0.5 s (State: ~3 s, at first ~8.5 s), a single change ~0.15 s, the overview ~0.1 s; six
saves of one item at the same moment: one written, five conflicts.

### When Files fails (the outage of 2 Dec 2026)

On 2 Dec 2026 Adobe's token service for Files (TVM) refused calls, first in Europe, then in every
region (Adobe status incident 202612020014, App Builder). Every action failed with a 500 then.
What the backend does since (`backend/lib/core.mjs`), kept on purpose after the outage (3 Dec
2026: such outages may come again):
- Files is opened with two more tries; when it still fails, every use of it throws, so only what
  needs Files fails: sign-in, sessions, the overview, saving statuses, chats and QA notes keep
  working on the database.
- The **signing key** is copied into the database (collection `secrets`) whenever it is read, and
  read from there while Files can't be. With no copy yet, a **temporary key** is made there:
  everyone signs in again then, and once more when Files is back (its key replaces the
  temporary one).
- A save's **audit record** goes to the database (collection `audit-fallback`, with the file name
  it should have had) when Files can't take it; the People page's audit record is lost then. The
  summary is answered as built and kept the next time Files answers; the pages action answers
  without the capture's facts.
- Not working meanwhile: pictures in chats, the source screenshots and their refresh, the
  capture's details on the status page, the scope table.

**The outage record and notice** (3 Dec 2026): each such Files failure is recorded in the
database (collection `outages`, document `files`: `since`, `last`, `count`, `error`,
`temporaryKey`; a failure more than an hour after the last one starts a new record; written at
most once a minute per container). The overview and the People page give it to the AOE team
(`outage`, null when Files hasn't failed in the last 30 minutes), and `outage.js` shows a card in
the bottom-left corner of every page: since when it fails, what may not work, the temporary key,
and to check with the App Builder team (Adobe support); "was failing" once there is no failure
for 5 minutes; **Hide** hides it until another outage. Reviewers see nothing of it.
`admin.mjs outage` reads the record; `{"clear":true}` removes it; on Stage `{"simulate":true}`
records a pretend failure the way a real one is and `{"test":{"ongoing":true,"temporaryKey":true}}`
writes a pretend record (the notice's test).

After an outage: move the records in `audit-fallback` into Files (`audit/…`, their `name`) and
empty the collection.

### The request log (4 Dec 2026)

Every request to the backend leaves one line in the database, collection `requests`
(`backend/lib/log.mjs`): `t`, `action`, `op`, `method`, `space`, `page` (a path), `role`,
`testing`, `signIn` (session or invitation) or `refused` (the sign-in's error code), `status`
(the HTTP status; private actions: 200 or their error code), `error`, `ms`, and `files: failed`
when Files failed during the request. **Never** emails, names, tokens, message texts or other
content. Preflights (OPTIONS) aren't logged.

- **Read:** `admin.mjs requests` with `{"since":"<ISO>","until":"…","where":{"action":"save","role":"reviewer"},"errors":true,"limit":200}`
  (newest first; since defaults to the last 24 hours; `where` takes action, op, page, status,
  role, refused; `errors: true` for failures only; at most 1,000 lines).
- **Kept 30 days:** the daily backup (`review-backup`, admin `backup`) removes older lines.
- **How:** `deploy.mjs` bundles each action with its `main` wrapped (`logged`) and exported as
  `reviewMain`, the action's entry (the runtime calls a function named `main` first, which would
  be the unwrapped one). `checkInvite` notes the role or the refusal for the line. Writing the
  line costs ~20 ms, waits at most 1.5 s and never fails a request.
- **Why not App Builder's logs:** I/O Runtime keeps no log of an action that answers several
  requests at once (ours answer up to 200 per container), and no record at all of a successful
  web request. Its web console shows only failures (the last ones before this: the outage of
  2 Dec, Adobe's own messages). The line is printed to the log too, for log forwarding if it is
  ever set up.

## Tests

**The browser tests (`*-tool.test.mjs`, `status-view`)** sign in the DA way (30 Nov 2026): each adds
test people (`backend/test/test-person.mjs`: `zz-…@example.com`, with a review session in the
tool's address as `#session=`) and removes them and their entries after. Their `<dev server>` is
the review branch's code with stryker.com's pages: start it in the branch's folder with
`aem up --port 3223 --url https://main--stryker-com--strykerenterprise.aem.live`. A dev server
that serves another site's pages (e.g. the patients site's) shows the migrated pages as 404, and
the Scroll Sync checks fail.

```
node tools/review/backend/test/states.test.mjs        # the shared rules
node tools/review/backend/test/spaces.test.mjs        # the space keys (link backend/node_modules first, see the file)
node tools/review/backend/test/spaces-live.test.mjs   # deployed: a main invitation sees only main (test page, cleans up)
node tools/review/backend/test/backend.test.mjs       # the actions (std space, test page)
node tools/review/backend/test/shots-live.test.mjs    # deployed: shot history and requests (test page, cleans up)
node tools/review/backend/test/shots-tool.test.mjs <dev server>   # the tool's Source shot box, ▾ after Screenshot (read only on a real page; test page); the client review's dev server (its shots)
node tools/review/backend/test/invites-live.test.mjs  # deployed: the AOE team's invitations (test invitations, forgotten after)
node tools/review/backend/test/scope-live.test.mjs    # deployed: scope pages, a capture by the backend, tiles, group approval (test pages)
node tools/review/backend/test/scope-tool.test.mjs <dev server>   # the scope on the status page, a backend shot in the tool, ☆
node tools/review/backend/test/status-view.test.mjs <dev server>  # the customer's status page (no AOE parts), new tabs, state kept on refresh
node tools/review/backend/test/live-tool.test.mjs <dev server> [page] [space]   # the Live comparison: the copy, fonts, no scripts, sync, links, widths
node tools/review/backend/test/refresh-tool.test.mjs <dev server>   # live updates (15 s, typing kept), the summary for both roles, results.html forwards
node tools/review/backend/test/summary-dash-tool.test.mjs <dev server>   # the summary's dashboard: a reviewer's comment as news and waiting for AOE Team, the same counts as the status page, a tile opens it filtered, a new visit (test people)
node tools/review/backend/test/owners-tool.test.mjs <dev server>   # owners in the browser: selection bar, column, filter, saved views, review page, start page, summary (test people)
node tools/review/backend/test/owners-live.test.mjs   # the owners' rules on the deployed backend: who assigns whom, pages, names not emails (test people)
node tools/review/backend/test/pages-of.test.mjs   # pasted pages: spreadsheet quotes, line breaks, brackets; only real non-pages reported (no backend)
node tools/review/backend/test/paste-select-tool.test.mjs <dev server>   # pages selected from a pasted list: both sides' box, the selection, a new group with its description from the bar (test people)
node tools/review/backend/test/tags-live.test.mjs   # colour tags on the deployed backend: both sides, several per page, many pages per save, no status change, names, bad values (test people)
node tools/review/backend/test/notes-live-tool.test.mjs <dev server whose pages come from the preview>   # notes on what is on screen: a note over an open modal (its picture shows it), the outlines hidden while adding and the toggle, a note on Render and on Live (extension 0.5.0: the window's capture)
node tools/review/backend/test/checklist-tool.test.mjs <dev server>   # the QA checklist in the browser: the review page's box (closed, between the status and the page comments; ticks saved with who and when; open from page to page), the status buttons' colours, the Status page's column and filter (not checked yet / checked for all), the same filter in the tool
node tools/review/backend/test/filters-model.test.mjs   # the shared filters' model: several templates, areas, groups, owners, tags (any one of them; "none"), one value from before read as a list (no backend, no browser)
node tools/review/backend/test/status-views-tool.test.mjs <dev server>   # the Status page's layout (18 Dec 2026): views as tabs (built-in, changed, new, saved, duplicated, deleted), the description folding, the panel (Lists / Compact, Manage, folding, width), ⚙ and ⇅, the summary's chips, the review tool following the open view (a test person)
node tools/review/backend/test/tags-tool.test.mjs <dev server>   # tags in the browser (row menu, Tags box names, filter, selection bar) and the table (order by Page path both ways, a dragged width kept, sideways scroll); the review page's tags
node tools/review/backend/test/notes-area-tool.test.mjs <dev server> [page]   # QA notes as areas: drags, across both sides, a click; pictures, outlines (a test person)
node tools/review/backend/test/view-switch-tool.test.mjs <dev server>   # the AOE team's name menu: view as a reviewer (test) on the same page and back; reviewers get no menu, the backend refuses them (test people)
node tools/review/backend/test/outage-notice-tool.test.mjs <dev server>   # Files failing: recorded, the AOE team's card on the status, review and start pages, Hide, over, cleared; reviewers see nothing (Stage, a pretend record, removed after)
node tools/review/backend/test/request-log-live.test.mjs   # the request log: refused, signed-in, page and admin lines, errors-only and where filters, no email, name or token (Stage, a test person)
node tools/review/backend/test/source-check-tool.test.mjs <dev server>   # the source check in the background: silent, the card only while a note waits, pages flipped past (a test person)
node tools/review/backend/test/sync-ends-tool.test.mjs <dev server> [page]   # Scroll Sync reaches both ends, whichever side is scrolled (default: cr-hub, the sides 1,300 px apart)
node tools/review/backend/test/org-edit.test.mjs <dev server> [space] [prefix of 3 pages]   # changing batches, groups, representatives (pages nobody used; purged after)
```

The standard-pages review's browser and summary tests live on `standardise-v3` (they use its
`/std` sample pages).
