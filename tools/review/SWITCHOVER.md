# Switch-over to the DA sign-in (Wednesday 2 Dec 2026)

From invitation links to the DA sign-in (`DA-APP.md`) for the client review of stryker.com. Today:
Production runs the backend of `client-review-v3` (invitations; the live review), the tool is not
on `main` yet (PR #559, `client-review-v3` → `main`, open), and `da-app-v3` (the DA sign-in) runs on
Stage. `da-app-v3` differs from `main` only in `tools/review/` and one line of `.gitignore`.

**Why it is safe to prepare ahead:** the new backend still accepts invitation links. Until the
links are revoked (the last step), the live review keeps working as it does, and going back is
redeploying `client-review-v3`'s backend.

## Decisions before Tuesday (the team)

- [ ] **Where reviewers land:** the published site (`main--stryker-com--strykerenterprise.aem.live`,
  no Sidekick; the tool's browser code is public there, the review's data is not) or the branch
  preview with Sidekick, like the AOE team. A small change in `start.js` (`hostFor`).
- [ ] **The pull request:** a new PR `da-app-v3` → `main` replacing #559 (closed with a note), and
  who reviews and merges it on Wednesday.
- [ ] **Test entries on Production:** the 838 entries are the AOE team's organising (batches,
  groups, by `AOE_iustinp`) and test reviews (`test_reviewer1`). Keep the organising; remove the
  test reviews before the client starts (admin `purge-invite` with the test invitation's id)?
- [ ] **Names:** people show with the name given on the People page; earlier entries keep the
  invitation's name (e.g. `AOE_iustinp`). The same name again, or the real names from now on?

## From the AOE team / the client (before Tuesday)

- [ ] The **AOE members**: the Adobe account (email) each signs in with. Production has 6 AOE
  invitations today (list: admin op `invites`, space main).
- [ ] The **client's reviewers**: name, the email of their Adobe account (a free one on their own
  email works), the pages each reviews (default: all).
- [ ] The **welcome message** to reviewers (draft below), sent by the AOE team on Wednesday.

## Tuesday: prepare Production (nothing changes for anyone yet)

1. [ ] **Backend:** deploy `da-app-v3`'s backend to Production, every action, browser ones included:
   `node tools/review/backend/deploy.mjs --production`. Invitations keep working (the live review
   on `client-review-v3` is unchanged).
2. [ ] **Smoke test:** an invitation still opens the live review (a test invitation, removed after).
3. [ ] **First screenshots into Production's storage:**
   `node tools/review/backend/tiles-to-files.mjs production - <scope table JSON> --from-da
   strykerenterprise/stryker-com/review-snapshots-main`. The tiles come from Document Authoring,
   each SHA-256 checked against the history; checked in full on 29 Nov 2026 with `--verify-only`.
   The live review then shows them from the backend too, the same pictures.
4. [ ] **People:** the AOE members (role `aoe`, all pages) and the client's reviewers (role
   `reviewer`, their pages), with the admin op `person-put` on Production. Adding people sends
   nothing to anyone.
5. [ ] **Try the sign-in against Production before the merge:** the AOE member opens
   `https://da.live/app/strykerenterprise/stryker-com/tools/review/start?ref=da-app-v3&backend=production`.
   They should be greeted with the AOE role and land on the branch preview, Production's data
   showing. A reviewer: the same address, a person switched to `reviewer` for the test, then back
   (as on 27 Nov 2026).

## Wednesday: go live

6. [ ] **Merge** the PR `da-app-v3` → `main` (the team's reviewer); close #559.
7. [ ] **Check on main:** `https://da.live/app/strykerenterprise/stryker-com/tools/review/start`
   (no `ref`): sign-in, Production, the AOE member's start page, Status page (all pages), People
   page, a review page with its source screenshot.
8. [ ] **Reviewer check on main:** one reviewer (or the role switch): the published site, only
   published pages, the screenshot shows.
9. [ ] **Optional, the card in DA:** a row in the site's apps sheet (`da.live/config#/strykerenterprise/stryker-com/`,
   sheet `apps`: title, description, image, path
   `https://da.live/app/strykerenterprise/stryker-com/tools/review/start`).
10. [ ] **Welcome message** to the reviewers (below).
11. [ ] **Revoke the invitation links** on Production (admin op `revoke`, each active invitation of
    space main), only once every AOE member has signed in the new way. Then old links lead nowhere
    and the old addresses send people to the sign-in.
12. [ ] **First day:** someone signed in "not part of this review" (often another email): the AOE
    team adds that email on the People page.

## Going back (if the sign-in fails on Wednesday)

- Until step 11 the invitation links work: the live review goes on with them.
- The tool on `main`: revert the merge.
- The backend: `client-review-v3`'s backend redeployed to Production (`deploy.mjs --production`
  from that branch). The screenshots in Files stay (the old backend shows them too).

## Welcome message (draft)

> **The stryker.com migration review: how to sign in**
>
> Open https://da.live/app/strykerenterprise/stryker-com/tools/review/start and sign in with your
> Adobe account (your work email; a free Adobe account is enough). The first time, Document
> Authoring asks whether you trust the app: choose Continue (your sign-in can't change the site).
> Then click **Open the review**. Your browser may ask whether you meant stryker.com: the review's
> address contains the site's name; continue to it.
> You stay signed in for 12 hours; after that the review asks again (one click while you are
> signed in to Adobe). If it says your email isn't part of the review, reply with the email you
> signed in with.
