/*
 * While the standardisation is reviewed, the new looks (Block options, Text style) render only
 * on pages with `standardised: true` in their metadata and on the review pages: the review
 * folder /us/en/drafts/standardisation/, five product pages next to it, their fragments
 * (/us/en/drafts/fragments/) and the panels' previews (/tools/) (body.standardised,
 * scripts/corp.js STANDARDISED_PATHS: keep both lists the same). Both authoring panels say so on
 * any other page, so an author doesn't wonder why nothing changes.
 */
export const REVIEW_NOTE = 'These choices show on the standardisation review pages and on pages with “standardised: true” in their metadata only, until the standardisation is approved. On this page they are saved but may not change the look yet.';

const REVIEW_PATHS = /^\/(tools\/|us\/en\/drafts\/(standardisation\/|fragments\/|(mako-smartrobotics-overview|connected-or-operating-system|tpx-hd|pangea|lifepak-35)$))/;

/**
 * The path of the document the panel edits, from the editor's SDK ('' when unknown).
 * @param {object} sdk The DA SDK
 * @returns {string} The path, e.g. /us/en/drafts/standardisation/molli
 */
export function documentPath(sdk) {
  const ctx = sdk?.context || sdk?.project || {};
  return typeof ctx.path === 'string' ? ctx.path : '';
}

/**
 * Whether the note applies: a known path outside the review pages.
 * @param {string} path The document path
 * @returns {boolean} True when the note should show
 */
export const outsideReview = (path) => !!path && !REVIEW_PATHS.test(path.replace(/\.html$/, ''));
