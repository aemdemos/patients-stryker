/*
 * Review tool: the help on every page (25 Nov 2026). At the right end of the page's top bar a
 * an ⓘ button (the brand opens the start page); the button opens a dialog about the page: what
 * is on it and how to use it, for the viewer's side (the reviewers, or the AOE team:
 * theirs first, the reviewers' part folded below). DOM only (no innerHTML).
 * mountHelp(page, bar) → { setRole(role) };
 * page: launch | review | status | summary | people
 * Since 19 Dec 2026 (the client asked for step-by-step guides): a dialog as large as the window
 * allows, a table of contents on its left; on the status, summary and review pages first The
 * statuses (a diagram of a page's way through them, then what each means, who sets it, what comes
 * next), then Step by step (that page's tasks), then the page's parts; on the start page the
 * end-to-end guides (a new reviewer's first review, a page's way between the teams, groups, the
 * AOE team's side), then The statuses.
 */
import { REVIEW } from './config.js';
import { STATE_LABELS } from './threads.js';

const css = document.createElement('link');
css.rel = 'stylesheet';
css.href = './help.css';
document.head.append(css);

const el = (tag, attrs = {}, ...children) => {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? '' : v);
  });
  children.flat().filter((c) => c !== null && c !== undefined && c !== false)
    .forEach((c) => e.append(c));
  return e;
};

// a section of help: [title, [paragraph or [bullets]]]
const P = (...lines) => lines;
const sourceWords = REVIEW.compare.includes('rs')
  ? 'the as-is copy of the page, a screenshot of the stryker.com page (Screenshot) or the stryker.com page rendered now (Render)'
  : 'a screenshot of the stryker.com page (Screenshot) or the stryker.com page rendered now (Render)';

const widthWords = REVIEW.widths.map((w) => w.label.toLowerCase()).join(', ').replace(/, ([^,]+)$/, ' or $1');
const widthButtons = REVIEW.widths.map((w) => w.label).join(' / ');

export const HELP = {
  launch: {
    title: 'The start page',
    intro: 'Where the review starts: the pages you use, where the review stands, and how the reviewers and the AOE team work through it together.',
    reviewer: [
      ['What you see', P('Your name and role, from your sign-in (your Adobe account, through Document Authoring).', 'The review in numbers, kept up to date while the page is open: the pages in the review, the pages assigned to AOE Team (red) and to the reviewer (blue), in review and approved.', 'A card for each tool of the review (Summary, Status page, Review tool), and the way of working, step by step, with the colours of each status.')],
      ['Where to begin', P(['The **Summary** gathers everything said and decided so far.', 'The **Status page** lists the pages that are yours to review (your batch, if the AOE team gave you one).', 'Open a page in the **Review tool**, compare it with the original, comment and approve.', 'You sign in with your Adobe account through Document Authoring; the sign-in lasts 12 hours, then the review asks again (one click while you are signed in to Adobe).'])],
    ],
    aoe: [
      ['For the AOE team', P('The same page and the same numbers the reviewers see.', ['The **People** card: add reviewers and AOE members by the email of their Adobe account, change their role or pages, remove them.', 'The way of working is the same for everyone: point new reviewers to this page.', '**Your name** (top right) opens a menu: **View as a reviewer (test)** shows the page you are on as a reviewer sees it (on the published site, marked Test), **Back to my AOE team view** returns, **Sign in again** opens the sign-in page.', 'A card at the bottom left says when Adobe\'s file storage is failing: the review keeps saving statuses, chats and notes, but pictures and screenshots may not work; check with the App Builder team. **Hide** hides it.'])],
    ],
  },
  review: {
    title: 'The review tool',
    intro: `One page at a time: the migrated page next to ${sourceWords}, at ${widthWords} width, with everything said about it in the panel on the right.`,
    reviewer: [
      ['Looking at a page', P(['**The page box** at the top left shows the page\'s status (the coloured dot), its title, its path and, on the right, its batch and group (★ the chosen representative, ☆ the first page standing in). Click it (or press /) for the list of pages, right below it: type words of the title or the path, or paste the page\'s whole address (stryker.com or migrated), ↑ ↓ and Enter open one, Esc closes. ‹ › (Alt+← / Alt+→) step through the list.', '**Filter**: the same filters and order as on the status page (a change on one shows on the other; template, area, group, owner and tag take one or several choices, each with a search box), **Clear all filters**; the button is dark, with a number, while a filter is set. **12 / 647**: where the page is in that list.', '**Flip**, **Overlay** and **Side by side** (after Filter): how the two pages are shown; **Scroll Sync** scrolls them together.', `Above the migrated page: **${widthButtons}**, the width both pages are shown at, and **EDS ↗** to open it in a new tab (the AOE team also has **DA ↗**: the page's document in Document Authoring).`, `Above the other page: what it is compared with, ${sourceWords}, and **Source ↗** to open the stryker.com page in a new tab; **Representative**: the migrated page of the group's representative (the page reviewed for the whole group); greyed out while the page has none (in no group, or not migrated yet). The pages' labels (Migrated, Screenshot…) fade out under the pointer, so you can see what is behind them. Screenshot shows the screenshot taken when the page was published; **▾** next to it shows its date, the earlier screenshots to choose from and what the daily change check found; Render shows the stryker.com page as it is now, drawn by the review: it may not always be 1:1 with the live site (the ! on the button says so; menus and carousels don't move). **⬇ Extension** (top right): the review extension; once installed, **Live** shows the real, clickable stryker.com page instead of Render, with Scroll Sync (notes go on the migrated page or the Screenshot).`, '**Side by side**, **Flip** (Space switches) or **Overlay**; **Scroll Sync** keeps both pages at the same place while you scroll.'])],
      ['Saying something', P(['**This page** chat (right panel): a message about the page as a whole. Send (or Ctrl+Enter) saves it at once.', '**+ Add QA note** (or N), then drag a box around what the note is about (a click makes a small one around the spot); it can reach across both sides to show a difference. The note\'s first message gets a **picture of the box**, as it looks now, so the note keeps it whatever the pages do later. The box goes on the side where you start: on the migrated page, or on the source (**Screenshot**, **Render** or **Live**) for something the source has and the migrated page hasn\'t. On Live you can first open a menu, a tab or a modal, then add the note: its picture shows the page as it is on screen (Live needs the review extension 0.5 or newer). While you add a note the other notes\' outlines are hidden; **Hide outlines** / **Show outlines** next to + Add QA note does it any time. A click on a note (in the list or on its number) selects it; a second click takes the selection off. (On the Screenshot: the page is checked against the live page by itself a few seconds after it opens, and if that is still running the screenshot waits, dimmed, until it is done; a changed page gets a new screenshot at once; a pin on a screenshot stays on that dated screenshot). A numbered pin, and its own chat: its first message says what is wrong. Refer to it as "note 4 on page X".', '**Pictures**: for what only shows after a click on the real page (the migrated or the stryker.com one), take a screenshot and paste it into the message box (Ctrl+V / ⌘V), drop it onto it, or use the paper clip; up to 6 per message, sent with it. A click on a picture shows it large: zoom with − + (or Ctrl+wheel), **Fit** (all of it), **Fill** (the whole window), **100%**, drag it around, ‹ › for the others.', 'A message sent by mistake: **Withdraw** it. It is folded away for everyone as "Message withdrawn" and no longer counts; anyone can still open it with **Show** (on their side only). **Withdraw QA note** (a QA note\'s Edit) works the same way: the note folds away, counts as done, and **Show** opens it with its chat.', 'Something written and not sent stays in your browser until you send it.', '**Resolved**: tick a QA note or a comment when it is dealt with (either side can).'])],
      ['Deciding', P(['The status at the top of the right panel says whose turn it is.', '**Approve** when the page is right; **Provisionally approve** for a page you approve without reviewing it (a less important one): it counts as approved, and you can still review it and change its status later; **Send to the AOE team** when something must change; **Skip: don\'t migrate** for a page that should not be migrated; **In review** while you are at it. Pressing the current status clears it.', 'Everything is saved at once, and the page updates itself when someone else writes.', '**Tags** (under the owners): click the dots to tick the page\'s colour tags; their names are set in the Tags box on the status page.'])],
      ['Keeping track', P(['**QA checklist** (under the status, click to open): tick each QA note category your team has checked on this page; each tick shows who checked it and when, for everyone. It changes no status.', 'The **QA checklist** filter (Filter, top left) lists the pages not checked yet for a category, or the ones checked for all of those you pick.'])],
    ],
    aoe: [
      ['For the AOE team', P(['Answer in the chats; a message may carry a status (**in progress**, **done**, **won\'t do**, **open again**).', 'When the page is fixed: **Send back to the reviewer** (Assigned to Stryker).', '**DA ↗** (next to EDS ↗ and Source ↗) opens the page\'s document in Document Authoring.', '**Refresh source shot** (▾ next to Screenshot) takes a new snapshot of the stryker.com page; every earlier one is kept, with its date.', 'Where the source is checked every day for changes, the same box says since when, and what the last check found.', '**Your name** (top right) opens a menu: **View as a reviewer (test)** shows the page you are on as a reviewer sees it (on the published site, marked Test), **Back to my AOE team view** returns, **Sign in again** opens the sign-in page.'])],
    ],
  },
  status: {
    title: 'The status page',
    intro: 'Every page of the review in one list: its status, who did what last, and how the pages are organised.',
    reviewer: [
      ['The page', P(['**On top**, the statuses with their pages: click one or several to show only those pages (again: all of them).', '**Views** (the tabs): a set of filters with a name and what it is for (the line under the tabs). The built-in ones: **My team\'s turn**, **Assigned to me**, **New for me**, **All pages**. **+ New view** opens one with no filters; the **▾** of the open tab saves it (with a name and a description), duplicates it, renames it or deletes it. A view you changed shows a yellow dot before its name until you save or discard the changes (a view not saved yet is in italics, and closes from its **▾**); each tab keeps its own filters, also after a refresh. The review tool lists the pages of the view open here.', 'Under the tabs: how many pages are shown, each filter that is on (**×** takes it off) and **Clear all**.', 'Each row: the page (opens in the review tool, in a new tab), its status, its tags, QA checklist, batch / group, owners, chats, when it was approved, the latest activity. **⚙** (top left of the table): which columns show; **⇅**: the order (or click a column\'s heading; again: the other way). The table scrolls sideways; drag a heading\'s right edge to make a column wider.'])],
      ['The panel on the right', P(['**Filters**: each filter as a list with its pages (a search box in the long ones, **Show all**), or **Compact**: a dropdown each, grouped by question. Try both and tell us which you prefer.', '**Manage**: the tools that are no filters: select pages from a list, the tags\' names, the groups and their representatives (and, for the AOE team, the migration scope).', 'Click the open tab to fold the panel away; drag its left edge to make it wider or narrower (double-click: back to its usual width).'])],
      ['Colour tags', P(['Eight colours to tag pages with, for whatever you want them to mean: both teams see and set them, and they change nothing else (no status, group or approval).', 'In a row\'s **Tags** cell, click the dots (a light-gray ring when the page has none) and tick the colours; or tick rows and use **Add or remove a tag…** in the Actions bar (**Add**, or **Remove**, asked first).', 'The **Tags** box: give a colour a name so everyone knows what it stands for (either team can change it); the number next to it shows those pages. The **Tag** filter does the same, here and in the review tool.'])],
      ['Batches and groups', P(['The AOE team splits the pages into **batches** (what to review next). **Groups** are pages built exactly the same way, named by their template and a number (e.g. **product-detail-g3**); both sides make and change them.', 'A group\'s **representative** (★, or ☆ when chosen automatically) is the page to review for the whole group: approving it approves the group. Approving any other page of the group approves that page only, so important pages can be checked one by one (assign them to someone), then the representative approved last.'])],
      ['Owners', P(['Each page has one **owner** per team, or none: who on that team works on it. The status says whose team\'s turn it is, the owner who on that team.', '**Owner** filter: **Assigned to me**, the pages with no owner for your team yet, or anyone by name. **Assign** in a row, or tick rows and use **Assign owner…** in the Actions bar (only people whose pages include them are offered). Reviewers choose the reviewers\' owner, the AOE team both.', '**Views**: set the filters, then **Save as a new view…** from the open tab\'s **▾** (kept in this browser). **Assigned to me** is always there.'])],
      ['Many pages at once', P(['Tick rows (or the box at the top of the list for every page the filters show): the **Actions** bar at the bottom of the window (only while pages are ticked) sets one **status** for all of them (yours: In review, Send to the AOE team, Approve, Skip: don\'t migrate; asked first, with what changes), moves them to a **group** or a **new group** (its next number for their template, with a short description of what it consists of), or chooses representatives.', '**Select pages from a list**: paste the pages you already have in a list (stryker.com addresses, one per line, straight from a spreadsheet; paths work too), then **Select these pages**: they are ticked, and the Actions bar groups them (or makes a new group), sets their status, owner or representative. Lines that are no page of the review are listed back.', '**Edit** on a row: its group and representative.', 'The **Groups** box: each group with its description (what it consists of: anyone can write or change it), its pages and its representative. Pages of other templates in one group, or pages moved into an approved group (they count as approved with it), are said first.'])],
    ],
    aoe: [
      ['For the AOE team', P(['**Edit** on a row: its batch too; the Actions bar moves pages to a batch, and sets **Send back to the reviewer** for many pages at once (only those published with their newest version: the others are left out and listed).', 'The **Groups** box: each group with its description, its pages and its representative.', 'The **Migration scope** box: pages published but not in the scope table, rows of the table to correct, pages waiting for their first source shot, sources that redirect or are not reachable.', '**Refresh** builds the review\'s numbers again from every entry.'])],
    ],
  },
  summary: {
    title: 'The summary',
    intro: 'Everything said and decided in the review, in one place, kept up to date while the page is open.',
    reviewer: [
      ['What is on it', P(['**Since your last visit**: what the others did since you last opened this page (or in the last 24 hours, or 7 days): new QA notes and comments, messages, statuses, chats marked done, by page.', '**Where the work is**: how many pages have each status, counted as on the Status page (pages approved with their group included); a tile opens the Status page on those pages. Also who reviewed what and every page approved.', '**Waiting longest**: the pages assigned to each team, oldest first, with how long they have waited. Your side is first.', '**Progress by batch and template**: pages approved and each status per batch and per template; a name opens the Status page on it.', '**General page comments** and **QA notes** by category, each with the AOE team\'s answer and status; a note\'s link opens the review tool at its pin.', '**Download** the comments and the QA notes as CSV files for a spreadsheet.', 'You see the pages of your review only.'])],
    ],
    aoe: [
      ['For the AOE team', P(['**Hide test entries** (yours only): leave it on to see the review as the reviewers do.', 'The same page the reviewers see: use it to agree on what is left.'])],
    ],
  },
  people: {
    title: 'People',
    intro: 'Who takes part in the review: added here by the AOE team, by the email of their Adobe account. They sign in through Document Authoring.',
    reviewer: [],
    aoe: [
      ['Adding someone', P(['The **email** of the Adobe account they sign in with (a free one on their own email is enough), their **name**, **role** (reviewer or AOE team) and **pages** (one path per line; / for everything).', 'Send them the review\'s address (shown above the form). Reviewers see the published pages; AOE members also the pages not published yet, with Sidekick signed in to the site.'])],
      ['The list', P(['**Change** a role or the pages; **Remove** ends someone\'s access at once (asked first); what they wrote stays.', 'Someone signed in with an email that isn\'t on the list is told so: add that email, or ask them to use the account you added.'])],
    ],
  },
};

/** "**bold** text" → nodes */
const rich = (text) => text.split(/(\*\*[^*]+\*\*)/).filter(Boolean)
  .map((t) => (t.startsWith('**') ? el('strong', {}, t.slice(2, -2)) : document.createTextNode(t)));

/*
 * The statuses (19 Dec 2026): what each means, who sets it, what comes next; the first part of
 * the help on the status, summary and review pages, and on the start page after the guides.
 */
const STATUS_ROWS = [
  ['unreviewed', 'Nobody has reviewed the page yet.', 'Nobody: where every page starts.', 'A reviewer opens it and reviews it.'],
  ['in-review', 'A reviewer is working on it: set by hand, or as soon as anyone writes about the page.', 'Reviewers (**In review**).', 'Approve it, provisionally approve it, send it to the AOE team, or skip it.'],
  ['waiting-aoe', 'The reviewers found something to change and sent the page to the AOE team.', 'Reviewers (**Send to the AOE team**).', 'The AOE team answers the QA notes and comments, fixes the page and sends it back.'],
  ['waiting-customer', 'The AOE team fixed the page (or answered) and sent it back to the reviewers to check.', 'The AOE team (**Send back to the reviewer**).', 'The reviewers check the fixes: approve, or send it to the AOE team again.'],
  ['resolved', 'Approved after feedback: the page had comments or QA notes, and the reviewers approved it.', 'Reviewers (**Approve**, on a page with feedback).', 'Done. It can still be changed if needed.'],
  ['approved', 'Approved as it was, with no feedback at all.', 'Reviewers (**Approve**).', 'Done. It can still be changed if needed.'],
  ['provisional', 'Approved without a review (a less important page). It counts as approved.', 'Reviewers (**Provisionally approve**).', 'Nothing more is needed; it can be reviewed and changed later.'],
  ['skipped', 'The reviewers decided the page will not be migrated.', 'Reviewers (**Skip: don\'t migrate**).', 'Nothing: it is left out of the migration.'],
];
const STATUS_AOE_ROW = ['unpublished', 'In the migration scope but not published yet: reviewers can\'t see it until it is.', 'Nobody: it changes when the page is published.', 'The AOE team publishes it; it then shows as Not reviewed.'];

/** a status as its coloured chip */
const chip = (state) => el('span', { class: `hp-chip st-${state}` }, STATE_LABELS[state] || state);
const arrow = (caption = '') => el('span', { class: 'hp-arrow', 'aria-hidden': 'true' }, caption ? el('small', {}, caption) : null, el('b', {}, '→'));

/** a page's way through the statuses, drawn */
function statusDiagram() {
  return el(
    'div',
    { class: 'hp-flow', role: 'img', 'aria-label': 'A page goes from Not reviewed to In review, then is approved, provisionally approved, skipped or assigned to Adobe; Adobe fixes it and assigns it to Stryker; Stryker checks it and gives it Resolved & Approved, or assigns it to Adobe again.' },
    el(
      'div',
      { class: 'hp-flow-row' },
      chip('unreviewed'),
      arrow('a reviewer opens it'),
      chip('in-review'),
      arrow('the reviewer decides'),
      el('div', { class: 'hp-flow-branch' }, chip('approved'), chip('provisional'), chip('skipped'), chip('waiting-aoe')),
    ),
    el(
      'div',
      { class: 'hp-flow-row' },
      chip('waiting-aoe'),
      arrow('the AOE team fixes it'),
      chip('waiting-customer'),
      arrow('the reviewer checks'),
      el('div', { class: 'hp-flow-branch' }, chip('resolved'), el('span', { class: 'hp-flow-again' }, chip('waiting-aoe'), el('small', {}, 'again, if something is left'))),
    ),
  );
}

function statusesPart(role) {
  const rows = role === 'aoe' ? [...STATUS_ROWS, STATUS_AOE_ROW] : STATUS_ROWS;
  return el(
    'section',
    { class: 'hp-part hp-statuses', id: 'hp-statuses' },
    el('h3', {}, 'The statuses'),
    el('p', {}, ...rich('Every page has one status: it says where the page stands and **whose turn it is**. The same colours are used everywhere in the review.')),
    statusDiagram(),
    el(
      'table',
      { class: 'hp-table' },
      el('thead', {}, el('tr', {}, el('th', {}, 'Status'), el('th', {}, 'What it means'), el('th', {}, 'Who sets it'), el('th', {}, 'What comes next'))),
      el('tbody', {}, ...rows.map(([state, meaning, who, next]) => el(
        'tr',
        {},
        el('td', {}, chip(state)),
        el('td', {}, ...rich(meaning)),
        el('td', {}, ...rich(who)),
        el('td', {}, ...rich(next)),
      ))),
    ),
    el('ul', {}, ...[
      '**Approving a group\'s representative** approves the other pages of its group (they show "with its group"), unless they are in another status already.',
      '**Pressing the current status again** clears it.',
      '**Assigned to Adobe** is the AOE team\'s turn (red), **Assigned to Stryker** the reviewers\' (blue).',
    ].map((t) => el('li', {}, ...rich(t)))),
  );
}

/*
 * Step by step (19 Dec 2026): each page's tasks as numbered steps, for each side; and the start
 * page's end-to-end guides. [title, [steps]]
 */
const TASKS = {
  status: {
    all: [
      ['Find the pages waiting for you', ['Click the **My team\'s turn** tab, above the list: the pages assigned to your team.', 'Or **Assigned to me**: the pages you are the owner of.', 'Click a page\'s title: it opens in the review tool, in a new tab.']],
      ['Show only some pages', ['Click a **status** on top (one or several): only those pages are listed.', 'Or use **FILTERS** on the right: tick what you want (Batch, Tag, Group, Owner, QA checklist, Template, Area), or type words of a title or path in **Search for page(s)**.', 'Have a page\'s address? Paste the whole of it into **Search for page(s)**: the stryker.com address or the migrated page\'s both work (several addresses: each of them is shown).', 'Under the tabs, each filter that is on is shown: **×** takes one off, **Clear all** takes them all off.']],
      ['Keep a set of filters as a view', ['Set the filters you want.', 'Click **▾** on the open tab, then **Save as a new view…**', 'Give it a name and, if you like, a description of what it is for, then **Save**: it becomes a tab of its own.', 'Change its filters later: a yellow dot shows it changed; **▾** then **Save changes** or **Discard changes**.', 'Your views are yours only: nobody else sees them.']],
      ['Do the same to many pages at once', ['Tick the pages in the list (the box at the top ticks every page shown).', 'The **Actions** bar appears at the bottom of the window.', 'Choose what to do: **Set status…**, **Assign owner…**, **Add or remove a tag…**, **Move to a group…** or **Representatives…**', 'Choose in the small panel above the bar and confirm; you are asked first when it replaces something.', '**Clear the selection** when you are done.']],
      ['Select pages from a list you already have', ['Open **MANAGE** on the right, then **Select pages from a list**.', 'Paste the pages\' addresses, one per line (straight from a spreadsheet is fine), then **Select these pages**.', 'They are ticked: use the **Actions** bar as above.']],
      ['Choose the columns and the order', ['**⚙** (top left of the list): which columns show.', '**⇅**: the order (my team\'s turn first, latest activity first, page path); or click a column\'s heading (again: the other way).', 'Drag a heading\'s right edge to make a column wider.']],
    ],
    reviewer: [],
    aoe: [
      ['Plan the review in batches', ['Tick the pages, then **Move to a batch…** in the Actions bar, and give the batch number.', 'Reviewers then find their batch with the **Batch** filter.']],
      ['Send fixed pages back to the reviewers', ['Tick the pages, then **Set status…** → **Send back to the reviewer**.', 'Only pages whose newest version is published are sent; the others are listed and left as they are.']],
      ['Look after the migration scope', ['Open **MANAGE**, then **Migration scope**: the rows of the scope table to correct, pages waiting for their first screenshot, sources that redirect.', 'The number on the MANAGE tab says how many things there are to look at.']],
    ],
  },
  review: {
    reviewer: [
      ['Review a page', ['Open the page from the Status page (or type its name in the page box, top left, or press **/**).', 'Compare the migrated page (left) with the original (right: **Screenshot**, **Render** or **Live**).', 'Do it at each width: **Desktop**, **Tablet** and **Mobile**, above the page; **Scroll Sync** keeps both pages at the same place.', 'Use **Side by side**, **Flip** (Space switches) or **Overlay** to spot differences.']],
      ['Report something to change (a QA note)', ['Click **+ Add QA note** (or press N).', 'Drag a box around what is wrong (on either page); a picture of it is kept with the note.', 'Choose its category, write what is wrong and what you expected, then **Send**.', 'The note gets a number and its own chat; refer to it as "note 4 on page X".']],
      ['Say something about the whole page', ['Write in the **This page** chat (right panel), then **Send** (or Ctrl+Enter).', 'Add pictures by pasting a screenshot (Ctrl+V), dropping it, or with the paper clip.']],
      ['Decide', ['When the page is right: **Approve**.', 'When something must change: add QA notes, then **Send to the AOE team** (Assigned to Adobe).', 'A less important page you approve without reviewing it: **Provisionally approve**.', 'A page that should not be migrated: **Skip: don\'t migrate**.', 'Approving a group\'s representative approves the whole group: you are asked first, with the pages it touches.']],
      ['Check a page the AOE team sent back', ['Open the page (it is **Assigned to Stryker**).', 'Read the AOE team\'s answers in each chat and check the fixes on the page, at each width.', 'Tick **Resolved** on each chat that is done.', 'All good: **Approve** (Resolved & Approved). Something left: say what in its chat, then **Send to the AOE team** again.']],
      ['Keep track of what you checked', ['Open the **QA checklist** under the status and tick each category your team has checked on this page.', 'It changes no status; the Status page shows it, and filters by it.']],
    ],
    all: [
      ['Go to the next page', ['**‹ ›** (or Alt+← / Alt+→) step through the pages of the view open on the Status page.', 'The page box (top left) lists them: type words of a title to find one.']],
    ],
    aoe: [
      ['Answer a page sent to the AOE team', ['Open the page (it is **Assigned to Adobe**).', 'Answer each QA note and comment in its chat; give it a status: **in progress**, **done**, **won\'t do** or **open again**.', 'Fix the page: **DA ↗** opens its document in Document Authoring.', 'When it is fixed and published: **Send back to the reviewer** (Assigned to Stryker).']],
    ],
  },
  summary: {
    all: [
      ['See what changed since your last visit', ['Look at **Since your last visit**: new QA notes, comments, messages and statuses, by page.', 'Choose **the last 24 hours** or **the last 7 days** to look further back.']],
      ['See where the review stands', ['**Where the work is**: how many pages have each status.', 'Click a status to open the Status page on those pages.', '**Progress by batch and template**: how far each batch and template has got; click a name to open the Status page on it.']],
      ['Find what has waited longest', ['**Waiting longest**: the pages assigned to each team, oldest first; yours come first.']],
      ['Take the comments and QA notes with you', ['**Download** the comments or the QA notes as CSV files, to open in a spreadsheet.']],
    ],
  },
  launch: {
    reviewer: [
      ['Your first review, from start to finish', [
        '**Sign in**: open the review\'s link and sign in with your Adobe account (through Document Authoring). It lasts 12 hours, then asks again.',
        'On the **start page**, open the **Status page**.',
        'Click the **My team\'s turn** tab, or filter on your **Batch** if the AOE team gave you one.',
        'Click the first page: it opens in the **review tool**.',
        'Compare the migrated page with the original at each width: **Desktop**, **Tablet**, **Mobile**.',
        'For each thing to change, add a **QA note**: **+ Add QA note**, drag a box around it, say what is wrong.',
        'Decide: **Approve** (right as it is), **Send to the AOE team** (something to change), **Provisionally approve** (approved without a review) or **Skip: don\'t migrate**.',
        'Go to the next page with **›**, and do the same.',
        'Later, pages come back **Assigned to Stryker**: check the fixes, tick the chats **Resolved**, then **Approve** or send them to the AOE team again.',
        'Follow the progress on the **Summary**.',
      ]],
      ['Reviewing a group of pages', [
        'Pages built exactly the same way are put in a **group**, with one **representative** page (★, or ☆ when none is chosen).',
        'Review the important pages of the group one by one first, if there are any.',
        'Then review the **representative**: approving it approves every other page of the group that is not reviewed yet or in review.',
        'Pages of the group in another status (sent to the AOE team, skipped…) keep it, and show the group\'s approval next to it.',
      ]],
      ['Working with your team', [
        'Give pages an **owner** (Assign owner… in the Actions bar, or Assign on a row) so everyone knows who looks after which.',
        'Use the **colour tags** for whatever your team agrees on; give each colour a name in **MANAGE** → Tag names.',
        'Save the views you use often (the **▾** of the open tab), and tick the **QA checklist** as you go.',
      ]],
    ],
    aoe: [
      ['The AOE team\'s side, from start to finish', [
        'Add the reviewers on the **People** page (the email of their Adobe account, their pages), and send them the review\'s link.',
        'Plan the work: put the pages in **batches** and **groups** on the Status page (the Actions bar).',
        'Each day, open **My team\'s turn**: the pages **Assigned to Adobe**.',
        'On each page, answer every QA note and comment, fix the page in Document Authoring (**DA ↗**), publish it.',
        'Then **Send back to the reviewer**: the page is **Assigned to Stryker**.',
        'Keep an eye on the **Summary** (waiting longest) and on **MANAGE** → Migration scope.',
      ]],
    ],
  },
};

const LANES = { reviewer: 'Stryker (reviewers)', aoe: 'Adobe (AOE team)' };
/** a page's way between the two teams, drawn: who does what, in turn */
function teamsDiagram() {
  const steps = [
    ['reviewer', 'Review the page', 'in-review'],
    ['reviewer', 'Add QA notes, send it to the AOE team', 'waiting-aoe'],
    ['aoe', 'Answer the notes, fix the page', null],
    ['aoe', 'Send it back to the reviewer', 'waiting-customer'],
    ['reviewer', 'Check the fixes, tick the chats Resolved', null],
    ['reviewer', 'Approve', 'resolved'],
  ];
  return el(
    'div',
    { class: 'hp-lanes', role: 'img', 'aria-label': 'Stryker reviews the page and sends it to Adobe with QA notes; Adobe answers, fixes and sends it back; Stryker checks and approves.' },
    el('span', { class: 'hp-lane-name hp-lane-reviewer' }, LANES.reviewer),
    el('span', { class: 'hp-lane-name hp-lane-aoe' }, LANES.aoe),
    ...steps.map(([who, text, state], i) => el(
      'div',
      { class: `hp-lane-step hp-lane-${who}`, style: `grid-column: ${i + 2}` },
      el('span', { class: 'hp-lane-who' }, LANES[who]),
      el('b', { class: 'hp-lane-n' }, String(i + 1)),
      el('span', {}, text),
      state ? chip(state) : null,
    )),
  );
}

/** a task: its title and numbered steps */
const task = ([title, steps]) => el(
  'div',
  { class: 'hp-task' },
  el('h4', {}, title),
  el('ol', { class: 'hp-steps' }, ...steps.map((t) => el('li', {}, ...rich(t)))),
);
/** the page's tasks for a side: its own first, then everyone's */
const tasksFor = (page, role) => [...(TASKS[page]?.[role] || []), ...(TASKS[page]?.all || [])];
const tasksPart = (title, tasks, ...before) => (tasks.length ? el(
  'section',
  { class: 'hp-part hp-guide' },
  el('h3', {}, title),
  ...before,
  el('div', { class: 'hp-tasks' }, ...tasks.map(task)),
) : null);

const part = ([title, lines]) => el(
  'section',
  { class: 'hp-part' },
  el('h3', {}, title),
  ...lines.map((l) => (Array.isArray(l) ? el('ul', {}, ...l.map((x) => el('li', {}, ...rich(x)))) : el('p', {}, ...rich(l)))),
);

/** a page's help for a side: [mine, theirs] (theirs: the reviewers' part, for the AOE team) */
function partsFor(page, role) {
  const h = HELP[page];
  const aoe = role === 'aoe';
  const mine = (aoe ? h.aoe : h.reviewer).map(part);
  const theirs = aoe ? [tasksPart('Step by step', TASKS[page]?.reviewer || []), ...h.reviewer.map(part)] : [];
  if (page === 'launch') {
    return [[
      tasksPart(
        'From start to finish',
        tasksFor(page, role),
        el('p', {}, ...rich('How a page goes through the review, **from the first look to its approval**: whose turn it is at each step.')),
        teamsDiagram(),
      ),
      statusesPart(role),
      ...mine,
    ], theirs];
  }
  if (TASKS[page]) return [[statusesPart(role), tasksPart('Step by step', tasksFor(page, role)), ...mine], theirs];
  return [mine, theirs];
}

export function mountHelp(page, bar) {
  const h = HELP[page];
  let role = 'reviewer';
  const dialog = el('dialog', { class: 'hp-dialog', 'aria-labelledby': 'hp-title' });
  const draw = () => {
    const [mine, theirs] = partsFor(page, role).map((list) => list.filter(Boolean));
    const content = el(
      'div',
      { class: 'hp-content', tabindex: '-1' },
      el('p', { class: 'hp-intro' }, h.intro),
      el('span', { class: `hp-for hp-for-${role}` }, role === 'aoe' ? 'For the AOE team' : 'For reviewers'),
      ...mine,
      theirs.length ? el('details', { class: 'hp-theirs' }, el('summary', {}, 'What reviewers see and do'), ...theirs) : null,
      el('p', { class: 'hp-foot' }, el('a', { href: './launch.html' }, 'The start page'), ': every page of the review, and the review from start to finish.'),
    );
    // the table of contents: a button per part (and the reviewers' part, opened on the way)
    const goTo = (target) => {
      if (target.tagName === 'DETAILS') target.open = true;
      target.scrollIntoView({ block: 'start', behavior: 'smooth' });
    };
    const entries = [...content.children].filter((c) => c.matches('.hp-part, .hp-theirs'));
    const toc = el(
      'nav',
      { class: 'hp-toc', 'aria-label': 'On this help' },
      el('span', { class: 'hp-toc-head' }, 'On this page'),
      ...entries.map((target) => el('button', {
        type: 'button', class: 'hp-toc-item', onclick: () => goTo(target),
      }, target.querySelector('h3, summary').textContent)),
    );
    dialog.replaceChildren(
      el(
        'div',
        { class: 'hp-head' },
        el('div', {}, el('span', { class: 'hp-kicker' }, REVIEW.title), el('h2', { id: 'hp-title' }, h.title)),
        el('button', {
          type: 'button', class: 'hp-close', 'aria-label': 'Close', onclick: () => dialog.close(),
        }, '×'),
      ),
      el('div', { class: 'hp-body' }, toc, content),
    );
  };
  draw();
  document.body.append(dialog);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  const tools = el(
    'div',
    { class: 'hp-tools' },
    // (no Start link since 3 Dec 2026: the brand at the left of the bar opens the start page)
    el('button', {
      type: 'button',
      class: 'hp-info',
      'aria-label': 'About this page',
      title: 'About this page: what is on it, how to use it, step by step',
      onclick: () => dialog.showModal(),
    }, 'i'),
  );
  (bar || document.body).append(tools);
  if (!bar) tools.classList.add('hp-fixed');
  return {
    setRole(r) {
      const next = r === 'aoe' ? 'aoe' : 'reviewer';
      if (next === role) return;
      role = next;
      draw();
    },
  };
}
