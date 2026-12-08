# Switch-over to the DA sign-in (planned 2 Dec 2026; the merge after the client's first feedback)

From invitation links to the DA sign-in (`DA-APP.md`) for the client review of stryker.com.

**Where things stand (4 Dec 2026):** the merge is next (step 6). Everything before it is done:
- **Production** runs `da-app-v3`'s whole backend as of 3 Dec 2026 (the outage notice, commit
  5daa2eb; nothing in `backend/` changed after it). The AOE team has worked on it through the
  branch (`?ref=da-app-v3`) since 2 Dec: 599 entries (their batches), the six AOE members as
  people, no test entries, test writes closed, no outage on record.
- **The client hasn't started:** no reviewers on the People page yet (step 4). The demo to the
  client was on 2 Dec 2026; the merge waited for their first feedback (only the representative's
  approval approves its group, 3 Dec) and the AOE team's (the review page's layout, the view
  switch, the outage notice).
- **The tool is not on `main` yet:** PR #573 (`da-app-v3` → `main`, replaces #559), reviewers
  requested. It merges without conflicts (4 Dec: `main` 12 commits ahead, none in
  `tools/review/`). Outside `tools/review/` it changes only `.gitignore` and `.eslintignore`.
- **Checks on the PR:** `build` passes; `a11y` and `aem-psi-check` fail, as on every PR merged
  lately (#572, #574, #576): the PSI check gets the branch preview's login answer for a tool page
  (not HTML), and the a11y check needs an `- After: <url>` line in the description.
- Old invitation links: 8 still active on Production, revoked after the merge (step 11).

**Why it is safe to prepare ahead:** the new backend still accepts invitation links, and the live
tool's requests: since 30 Nov it also turns the live tool's older withdrawal (`{ withdrawn: true }`
alone) into the new form, so withdrawing keeps working there until the merge. Until
the links are revoked (the last step), the live review keeps working as it does, and going back is
redeploying `client-review-v3`'s backend. Deploy `da-app-v3`'s backend **whole** (step 1), never
single actions of it before the switch-over.

## Changed since the checklist was first written (30 Nov 2026)

All on `da-app-v3` and Stage; they reach Production with step 1 (backend) and step 6 (the tool).

| Change | What it needs on the day |
|---|---|
| **A check before a QA note on the source screenshot:** "Add QA note" first checks the live stryker.com page against the newest screenshot and takes a new one if it changed (backend actions `capture`, `check`, `shots`) | step 1 deploys them; step 7 checks the line over the screenshot |
| **Withdrawn messages and withdrawn QA notes fold away, kept** (anyone can open them with Show); a withdrawn note counts as done | step 3c (the summary rebuilt) |
| **Group approval:** a page set to In review after its group's approval keeps In review | already on Production; nothing more |
| **The review extension for everyone** (⬇ Extension at the top right, the start page's box); Render with a "!" (may not always be 1:1), gone with the extension | the section below; step 8 |
| **The review page:** the page box shows the whole path (selectable, Copy) with a wider page list; no "Open in a new tab" section (**DA ↗** for the AOE team and **As-is ↗** join EDS ↗ / Source ↗); the Source shot box opens from the **▾** on Screenshot; the group line under the status readable on every colour | step 7 |
| **The browser tests sign in the DA way** (test people with review sessions) | step 0 |
| **Bulk statuses on the status page** (each side its own statuses; sending back only for pages published with their newest version) and **groups for both sides** (batches stay the AOE team's) | step 7 |
| **Groups named by template** (`product-detail-g3`) with a description of what each consists of; Production's one test group is still a number | step 3d |
| **Page statuses imported from a spreadsheet** (`import-statuses.mjs`, dry run first, undo) | step 4b, if needed |
| **QA notes as areas:** a drag (or a click) marks the area, across both sides if needed; the first message carries a picture of it; the note on the screenshot waits for the live check and goes on the newest screenshot; the tile action's redirect carries CORS headers (for the picture) | deployed with the backend (the tile action, 30 Nov evening: redeploy it on Production, `deploy.mjs --production --only tile`); step 7 |
| **Owners (2 Dec 2026):** one owner per page and team, set on the status page (row, selection bar), the review page (Assign to me) and shown on the start page and the summary; the Owner filter and saved views. The backend checks who may own a page | on Production since 2 Dec (step 5b); nothing more |
| **The summary as a dashboard** (since your last visit, where the work is, waiting longest, by batch and template; the sections' bar), Resolved on every chat's tick, pasted addresses in quotes found | front end only (the merge) |
| **Only the representative's approval approves its group** (3 Dec 2026, the client's first feedback): the chosen ★ page, else the first published page of the group; another member's approval approves only itself | on Production since 3 Dec; nothing more |
| **The review page's layout** (3 Dec 2026): one bar less; the widths and EDS/DA over the migrated page, the comparisons and Source over the other one; the status dot and the batch/group in the page box; Flip, Overlay, Side by side and Scroll Sync after Filter; "All changes saved" in the middle of the top bar; + Add QA note on the notes' heading. Switching modes, the buttons and the pages glide to their places (0.3 s) | front end only (the merge); step 7 |
| **Switch view from the name** (3 Dec 2026): an AOE member's name opens View as a reviewer (test) on the same page, Back to my AOE team view, Sign in again (backend `signin ?as=`) | on Production since 3 Dec; step 8 |
| **Adobe's file storage failing** (2–3 Dec 2026): the backend keeps sign-in, statuses, chats and notes working on its database (kept on purpose, README → "When Files fails"); each failure is recorded and the AOE team sees a card saying what may not work | on Production since 3 Dec; nothing more |

## Decisions (the team)

- [x] **Where reviewers land:** the published site (`main--stryker-com--strykerenterprise.aem.live`,
  no Sidekick; the tool's browser code is public there, the review's data is not); the AOE team on
  the branch preview with Sidekick (`start.js` `hostFor`).
- [x] **The pull request:** #573 `da-app-v3` → `main`, replacing #559 (closed with a note at the
  merge). **Still open: an approval** from a requested reviewer (amarghioali, InasPlayground);
  GitHub blocks the merge until then.
- [x] **Test entries on Production:** all discarded (the user, 30 Nov 2026): 833 by `AOE_iustinp`
  (batches, a test group) and 5 by `test_reviewer1`, removed with `purge-invite` after the day's
  backup; the review starts empty.
- [ ] **Names:** people show with the name given on the People page. The five AOE colleagues are
  listed by their email for now (their invitations' names): give them their real names on the
  People page.

## From the AOE team / the client (before the reviewers start)

- [x] The **AOE members**: added on 30 Nov 2026 from their invitations (all pages, role aoe).
  If one of them signs in with another Adobe account, add that email on the People page.
- [ ] The **client's reviewers**: name, the email of their Adobe account (a free one on their own
  email works), the pages each reviews (default: all).
- [ ] The **welcome message** to reviewers (draft below), sent by the AOE team after the merge.
- [ ] **The spreadsheet's statuses:** either the customer sets them on the status page (ticking
  pages, Status), or the AOE team imports the sheet's export (step 4b): which one, and the export
  (CSV) if imported.

## Prepare Production (nothing changes for anyone yet; done 30 Nov – 3 Dec 2026)

0. [x] **Tests on Stage, `da-app-v3`'s last commit** (README → Tests): `states`, `backend`,
   `people-sessions`, `da-signin-tool`, `scope-live`, `spaces-live`, and the browser tests
   (`*-tool`, `status-view`, `org-edit`) on a dev
   server of the branch with stryker.com's pages
   (`aem up --port 3223 --url https://main--stryker-com--strykerenterprise.aem.live`). All passed
   on 30 Nov 2026; one Render run timed out once (a slow render) and passed again. Full run 30 Nov
   afternoon: 23 of 24 (scope-live passed again on its own: it met the scheduled capture);
   `invites-tool` tested the Invitations page with invitation links (removed with the page on
   1 Dec 2026, with the other files that were no longer used: README → Files).
1. [x] **Backend:** deploy `da-app-v3`'s backend to Production, every action, browser ones included:
   `node tools/review/backend/deploy.mjs --production`. Invitations keep working (the live review
   on `client-review-v3` is unchanged, withdrawing included). It replaces the `overview` action
   deployed on 30 Nov with the same fix.
2. [—] **Smoke test:** (not needed after the data was discarded; the old tool's invitations still
   reach the new backend) an invitation still opens the live review, and a message sent and
   withdrawn there folds away as "Message withdrawn" (a test invitation, its entries and the
   invitation removed after).
3. [x] **First screenshots into Production's storage:** (30 Nov: 568 versions copied, 0 failed; a
   tile checked from the tile action)
   `node tools/review/backend/tiles-to-files.mjs production - <scope table JSON> --from-da
   strykerenterprise/stryker-com/review-snapshots-main` (moved to `review/snapshots-main` on 8 Dec 2026). The tiles come from Document Authoring,
   each SHA-256 checked against the history; checked in full on 29 Nov 2026 with `--verify-only`.
   The live review then shows them from the backend too, the same pictures.
3b. [x] **Publish times into Production** (30 Nov: 739 published pages) (the migrated side's label, "Migrated (published …)"):
   `node tools/review/backend/publish-times.mjs production <scope table JSON>` (a bulk status job
   of Adobe's admin service, this machine's credentials). Afterwards the AOE team's Status page
   keeps them current (every 10 minutes while it is open), and so do the review page and the
   "send back to the reviewer" check. (Later: the backend reads them itself with its own Admin
   API key, so nobody needs the tool open. Waiting on a colleague with the site's admin role.)
3c. [x] **Summary rebuilt** (30 Nov, after the entries were removed: 0 pages) (since 30 Nov 2026 a deleted QA note counts as done): admin
   `rebuild-summary` on Production, space main, so the Status page counts the pages with deleted
   notes the new way.
3d. [—] **Groups renamed:** (not needed: no groups left after the data was discarded) admin `groups-rename` on Production, space main: first without
   `apply` (it lists each numbered group and the id it gets), then with `apply: true`. Production
   had one test group on 30 Nov 2026 (2 pages, one news-detail and one long-page-detail: the dry
   run says which id it gets); remove it instead if it is no longer wanted (both pages out of it on
   the status page, after step 6).
   **Until step 6 (the merge), don't change groups:** the live status page still sends group
   numbers, which the new backend refuses (batches keep working).
4. [ ] **People:** the AOE members (role `aoe`, all pages) and the client's reviewers (role
   `reviewer`, their pages), with the admin op `person-put` on Production (or the People page).
   Adding people sends nothing to anyone. **30 Nov: the six AOE members added; the client's
   reviewers to come.**
4b. [ ] **Statuses from the spreadsheet, if the AOE team imports them** (rather than the customer
   setting them on the status page): the sheet exported as CSV, then
   `node tools/review/import-statuses.mjs <export.csv> --by "<name for rows without one>" --target production`
   (a dry run: check what changes and the rows not understood), then the same with `--apply`. Keep
   the file it saves (`migration-work/status-imports/`): `--undo` with it puts the statuses back.
4c. [x] **After the AOE team's own tests on Production (30 Nov):** (done 30 Nov 18:48 UTC: 13 test
   entries and 6 pictures removed, test writes closed, the summary rebuilt: 0 entries, 6 people) test writes closed (admin
   `test-writes { off: true }`; opened 30 Nov 18:26 UTC for 8 hours, it closes by itself at 02:26
   UTC) and the test entries removed (admin `purge-invite` with `p:<email>` and
   `p:<email>#reviewer` for each tester, then `rebuild-summary`), so the client starts on an empty
   review.
5. [x] **Try the sign-in against Production before the merge:** (done: the AOE team has worked on
   Production this way since 2 Dec 2026) the AOE member opens
   `https://da.live/app/strykerenterprise/stryker-com/tools/review/start?ref=da-app-v3&backend=production`.
   They should be greeted with the AOE role and land on the branch preview, Production's data
   showing. The reviewer's side: **Open as a reviewer (test, view only)** on the same sign-in page
   (an AOE member sees what a reviewer sees; on Production nothing is saved in that mode).

5b. [x] **Owners on Production (2 Dec 2026):** (done 2 Dec, ~11:45 UTC, with the Files retry; checked read only: 599 entries, Files, schedules, every web action answering) redeploy the backend:
   `node tools/review/backend/deploy.mjs --production` (the `owner-aoe` / `owner-reviewer`
   entries, the overview's people names and `me`). Before that, Production's backend refuses an
   owner; the front end on `main` needs it. Check: `owners-live` passed on Stage.

## Go live (the merge, after the approval)

0b. [x] **Tests on Stage of the last commit, again** (4 Dec 2026, every test in
   `backend/test/`, one after another): **31 of 32 passed.**
   - `spaces-live` passed after the admin action got 1 GB: with 256 MB it ran out of memory
     removing a test invitation's entries in Stage's main review (every page in a batch). The same
     limit applied on Production, where the review will grow: `admin` deployed there with 1 GB
     too (4 Dec 2026, `deploy.mjs --production --only admin`; checked: 1024 MB, data unchanged).
   - `spaces` needs the backend's libraries installed locally (`npm install --prefix
     tools/review/backend`); it passed then.
   - `org-edit` didn't run: it needs three published Stage pages nobody has used, and every Stage
     page has been in a batch since 2 Dec. Its parts (batches, groups, representatives) are covered
     by `owners-tool`, `status-select-tool` and `rep-tool`.
   - Accessibility: the repo's a11y rules (axe, WCAG 2.0–2.2 A/AA) pass on the sign-in, start,
     Status, review, Summary and People pages (three fixes, 5f6929b).

6. [ ] **Merge** the PR `da-app-v3` → `main` (the team's reviewer); close #559.
7. [ ] **Check on main:** `https://da.live/app/strykerenterprise/stryker-com/tools/review/start`
   (no `ref`): sign-in, Production, the AOE member's start page, Status page (all pages), People
   page, a review page with its source screenshot. On that review page: the whole path in the page
   box (Copy), **DA ↗** next to EDS ↗ and Source ↗, the **▾** on Screenshot (the shots' dates,
   Refresh), and **+ Add QA note** with the Screenshot shown: a line over it says it is checking
   the live page, then that the screenshot matches (or that a new one was taken); then a box drawn
   over the page gives the new note a picture of the area (Cancel: nothing saved). On the status
   page: tick a row, the selection bar's **Status** (the AOE team: Send back to the reviewer) and
   **Group** (the groups listed with their descriptions; New group gives the next id of the page's
   template). Since 3 Dec also: switching Side by side / Flip / Overlay (the buttons and the pages
   glide), and the name's menu (View as a reviewer (test) on the same page, then back). **Look
   only, don't save:** these are the live review's pages (Stage was tested in full on 4 Dec).
8. [ ] **Reviewer check on main:** an AOE member's **Open as a reviewer (test, view only)** (or a
   real reviewer): the published site, only published pages, the screenshot shows, and the
   **⬇ Extension** button at the top right (its box: the download, the install steps). On the
   status page: ticking rows shows the selection bar with the reviewer's four statuses and Group,
   no Batch (in this test mode nothing saves).
9. [ ] **Optional, the card in DA:** a row in the site's apps sheet (`da.live/config#/strykerenterprise/stryker-com/`,
   sheet `apps`: title, description, image, path
   `https://da.live/app/strykerenterprise/stryker-com/tools/review/start`).
10. [ ] **Welcome message** to the reviewers (below).
11. [ ] **Revoke the invitation links** on Production (admin op `revoke`, each active invitation of
    space main), only once every AOE member has signed in the new way. Then old links lead nowhere
    and the old addresses send people to the sign-in.
12. [ ] **First day:** someone signed in "not part of this review" (often another email): the AOE
    team adds that email on the People page.

## The review extension (30 Nov 2026)

Reviewers get the review extension too (mostly for them): **⬇ Extension** at the top right of the
review tool, for every role, and the start page's box. With it, **Live** shows the real, clickable
stryker.com page instead of **Render** (which is then gone); without it, Render carries a "!"
saying it may not always be 1:1 with the live site.

- [ ] **Before the reviewers start (the team):** loading it needs the browser's Developer mode, which a
  company's browser policy can block. Ask the client whether their reviewers can load an unpacked
  extension in Chrome or Edge. If not, they review with Screenshot and Render, as before.
- [ ] **AOE members on 0.4.0:** the button shows an update (0.4.1 only changes the extension's
  description); unzip the new version over the old folder, then Reload on its card.
- [ ] **Welcome message:** the paragraph below on the extension goes with it.

## Testing as a reviewer (29 Nov 2026)

An AOE member's sign-in page has a second button, **Open as a reviewer (test)**: a session with a
reviewer's rights on the reviewers' host, marked "Test" in the top bar. On Stage it can do
everything a reviewer can; what it writes carries the name "<name> (testing as reviewer)", which
the Summary hides with test entries, and is removed with admin `purge-invite` id
`p:<email>#reviewer`. On Production it is **view only** (saves and pictures refused): the live
review's statuses can't be changed by a test. (Leaving such entries out of every status, so they
could be written on Production too, needs the status rules changed in the backend and the tool:
after the go-live, if wanted.)

Since 3 Dec 2026 the same switch is in the top bar: an AOE member's name opens a menu with **View
as a reviewer (test)** (the page they are on, opened on the reviewers' host with the test session:
backend `signin?as=reviewer`), **Back to my AOE team view** while testing (`signin?as=aoe`, the
branch preview again) and **Sign in again**. Reviewers' names open no menu, and the backend
refuses the switch to anyone but the AOE team.

## Going back (if the sign-in fails after the merge)

- Until step 11 the invitation links work: the live review goes on with them.
- The tool on `main`: revert the merge.
- The backend: `client-review-v3`'s backend redeployed to Production (`deploy.mjs --production`
  from that branch; it has the group-approval fix too). The screenshots in Files stay (the old
  backend shows them too). Messages withdrawn meanwhile keep their text, which the old tool shows
  as "Message withdrawn".
- Groups renamed in step 3d (and groups made since) don't show in the old tool: it knows groups
  as numbers only. Nothing is lost: they show again with the new backend. Statuses set in bulk or
  imported meanwhile stay (they are ordinary page statuses).

## Welcome message (draft)

Sent by the AOE team once the PR is merged (step 10). Placeholders in [brackets].

> **Subject: The stryker.com migration review is open: how to sign in and get started**
>
> Hello [name],
>
> The review of the migrated stryker.com pages is ready for you. You compare each migrated page
> with the current stryker.com page, tell us what needs changing, and approve the pages that are
> right.
>
> **Signing in**
>
> 1. Open **https://da.live/app/strykerenterprise/stryker-com/tools/review/start** and sign in
>    with your Adobe account. Your work email works; a free Adobe account is enough.
> 2. The first time, Document Authoring asks whether you trust the app: choose **Continue**.
>    Signing in doesn't give you any way to change the website.
> 3. Click **Open the review**.
>    - Your browser may ask whether you meant stryker.com: the review's address contains the
>      site's name, so continue to it.
> 4. You stay signed in for 12 hours. After that the review asks again, which is one click while
>    you're signed in to Adobe.
> 5. If it says your email isn't part of the review, reply to this message with the email you
>    signed in with, and we'll add it.
>
> **Finding your way**
>
> - **The start page** shows where the review stands and has a short step-by-step guide.
> - **The Status page** lists every page with its status. Open a page from there in the
>   **Review tool**.
> - **The Summary page** is the place to start your day: what others did since your last visit,
>   where the work stands, which pages have waited longest, and the progress by batch.
> - **Help:** the **ⓘ** at the top right of every page explains that page.
>
> **Reviewing a page**
>
> - **Comparing:** the migrated page is on the left. On the right is the current stryker.com
>   page, as a **Screenshot** (its date is shown) or a **Render** of the live page.
> - **To point something out,** click **+ Add QA note** and drag a box around it. The box can
>   reach across both sides to show a difference.
>   - A picture of the box is saved with your note, so we always see what you saw.
>   - When you open a page, the review checks that the screenshot still matches the live
>     stryker.com page. If the page has changed, a new screenshot is taken, so your notes go on the
>     current one.
> - **For the page as a whole,** write in **General page comments**.
> - **When you're done, set the page's status:**
>   - **In review:** you're working on it.
>   - **Send to the AOE team:** there's something for us to fix. The page then shows **Assigned to
>     AOE Team**.
>   - **Approve:** the page is right.
>   - **Skip: don't migrate:** the page shouldn't be migrated.
> - **We'll answer** in the same notes and comments. When a page shows **Assigned to
>   Reviewers**, we've fixed it or answered, and it's back with you.
> - **Tick Resolved** on a note or comment once it's dealt with. A message or note added by
>   mistake can be withdrawn: it folds away, and anyone can still open it.
>
> **Many pages at once**
>
> - **Groups:** pages built exactly the same way are put in a group, named after their template
>   (for example *product-detail-g3*), with a short description.
>   - You review the group's **representative** page (★), and approving it approves the whole
>     group.
>   - You can create and change groups yourself on the Status page.
> - **Many pages in one go:** on the Status page, tick pages, or tick the box at the top for
>   every page the filters show. Then set their status, or put them in a group, all at once.
>
> **Your own pages**
>
> - Each page can have an **owner** in your team (and one in the AOE team). Assign a page to
>   yourself with **Assign to me** on the review page, or many pages at once on the Status page.
> - On the Status page, the **Owner** filter's **Assigned to me** shows just your pages. The start
>   page says how many are assigned to you and waiting for you.
> - **Save these filters** keeps a set of filters under a name, to pick again later.
>
> **Optional: the live stryker.com page inside the review**
>
> Click **⬇ Extension** at the top right and follow its steps (Chrome or Edge, about a minute).
> **Live** then shows the real, clickable stryker.com page next to the migrated one.
>
> - It needs the browser's *Developer mode*; some company browser policies don't allow that.
> - If yours doesn't, you can review fully without it, using the Screenshot and Render.
>
> **Questions?** Reply to this message, or contact [AOE contact name, email].
>
> Thank you,
> [name], for the AOE team
