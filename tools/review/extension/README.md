# Review extension: live stryker.com

Shows the real, interactive stryker.com page inside the review tool: **Compare with: Live**, next
to Screenshot and Render, with Scroll Sync. Without the extension the tool works as before (no
Live).

## Install (Chrome or Edge)

1. Download `review-live-extension.zip` (the **⬇ Extension** button at the top right of the review tool, and the start page, link it) and unzip it.
2. Open `chrome://extensions` (Edge: `edge://extensions`), turn on **Developer mode**.
3. **Load unpacked**, choose the unzipped folder.
4. Reload the review tool: **Live** appears under Compare with.

Update: unzip the new version over the old folder, then **Reload** on the extension's card. (0.5.0
asks for more access, see below: Chrome may ask to confirm it.)

## What it does, and only that

- **Framing headers**: stryker.com tells browsers not to show it inside other sites
  (`X-Frame-Options`, CSP `frame-ancestors`). A fixed rule (`rules.json`) removes those two
  headers only for www.stryker.com shown in a frame of a review page (aem.page, aem.live,
  localhost); stryker.com opened normally is untouched. The CSP header is removed whole (a rule
  can't remove only `frame-ancestors`), for that framed page only.
- **The bridge** (`bridge.js`): inside the framed stryker.com page, only when its parent is a review
  page, it sends the tool where the page's texts and images are and where it is scrolled to (the
  same anchors as the tool's `sync.js`), and scrolls when the tool asks. It reads nothing else and
  sends nothing anywhere else.
- **The marker** (`tool.js`): on the review tool's pages it sets `data-review-live` on `<html>`, so
  the tool knows it can offer Live (and, since 0.5.0, `data-review-capture`).
- **The window's picture for a QA note** (0.5.0, `capture.js`): when a note is drawn on Live, the
  review page asks (through `tool.js`) and the extension captures the visible part of that tab, as
  it is on screen, and hands it back to that page only; it is cut to the note's area and sent with
  the note's first message, like every note picture. Only review pages can ask, only the tab shown
  is captured, nothing is kept. Chrome allows this only to an extension with access to every site,
  so 0.5.0 asks for it (Chrome lists it as able to read and change data on all sites); nothing but
  this capture uses it.

Snap (0.2.0, a picture of the Live page into a chat) was removed in 0.3.0: it took no more than a
screenshot of one's own, pasted into the chat.

## Limits

- The tool can't look inside the live page (another site): no block list. QA notes go on it since
  0.5.0: their picture is a capture of the window (below).
- It is the page as it is now, for the person looking: cookies, consent banners and A/B tests
  included. Links inside it open other stryker.com pages in the same frame (the tag says so).
- For everyone (30 Nov 2026: mostly for the reviewers). Loading it needs Developer mode, which a company's browser policy may block.
