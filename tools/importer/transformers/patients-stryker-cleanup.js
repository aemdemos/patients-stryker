/* eslint-disable */

import CORP_LINK_REDIRECTS from '../corp-link-redirects.js';
/* global WebImporter */

/**
 * Transformer: patients-stryker site-wide cleanup.
 *
 * Strips non-authorable site chrome so the import contains only the
 * authorable rich-text reading column that lives inside #aem-specific-data.
 *
 * All selectors below were verified against migration-work/cleaned.html:
 *   - <header id="header" class="g-header"> ............. line 6  (incl. utility nav + #c-country-switch-modal)
 *   - <div id="onetrust-consent-sdk"> .................... line 307 (OneTrust cookie consent SDK)
 *   - <footer id="footer" class="footer"> ............... line 253
 *   - <div class="c-back-to-top ..."> ................... line 246 (back-to-top button)
 *   - <div class="container c-disclaimer page-section"> . line 242 (auto-generated "Last Updated December/2025" doc-id line)
 *   - <p id="publishedDate"> ............................ line 243 (auto-generated document id, NOT the authored "Last Updated: February 2025")
 *   - hidden AEM inputs #businessUnitTag / #hiddenPublishedDate lines 240-241, #indexUrl / #hdnRunMode / #hdnShow* etc. inside header
 */

const TransformHook = { beforeTransform: 'beforeTransform', afterTransform: 'afterTransform' };

// Customer (source) site hosts: patients.stryker.com, and www.stryker.com for the corp
// templates. Absolute links on the host of the page being imported are rewritten to
// root-relative EDS paths; links to any other host are left untouched.
const PATIENTS_HOST_RE = /^https?:\/\/patients\.stryker\.com(?=[/?#]|$)/i;
const CORP_HOST_RE = /^https?:\/\/www\.stryker\.com(?=[/?#]|$)/i;

/**
 * The source-host pattern for the page being imported.
 * @param {Object} payload transformer payload ({ params: { originalURL } })
 * @returns {RegExp}
 */
function sourceHostFor(payload) {
  try {
    const { hostname } = new URL(payload.params.originalURL);
    if (hostname === 'www.stryker.com') return CORP_HOST_RE;
  } catch { /* fall back to the patients host */ }
  return PATIENTS_HOST_RE;
}

/**
 * Rewrite a link to a customer page into its EDS path (AGENTS.md → "Link
 * rewriting in import scripts"). EDS serves pages without the extension:
 *   /us/en/ivs/treatments/mild.html          → /us/en/ivs/treatments/mild
 *   https://patients.stryker.com/us/en/ivs/index.html → /us/en/ivs/   (index pages keep the trailing slash; /index 404s)
 *   /index.html                              → /
 *   .../back-pain.html#disclaimer            → .../back-pain#disclaimer (query + hash kept)
 *   https://www.stryker.com/content/stryker/us/en/x.html → /us/en/x (the AEM repository path
 *     of a www.stryker.com page, which redirects to /us/en/x.html, e.g. the SPS blog BACK link)
 * Returns null for anything that must stay as-is: other hosts, protocol-relative
 * URLs, mailto:/tel:, in-page #anchors, and non-page links such as assets and
 * downloads (/content/dam/..., .pdf, images) — only .html/.htm page links change.
 * @param {string} href raw href attribute value
 * @param {RegExp} hostRe the source host of the imported page (sourceHostFor)
 * @returns {string|null} rewritten href, or null to leave the link unchanged
 */
function rewriteSourceLink(href, hostRe = PATIENTS_HOST_RE) {
  if (!href) return null;
  const value = href.trim();
  let rest;
  if (value.startsWith('/') && !value.startsWith('//')) rest = value;
  else if (hostRe.test(value)) rest = value.replace(hostRe, '') || '/';
  else return null;
  // a path typed with a doubled slash after the host (https://www.stryker.com//us/en/…, e.g.
  // the CD NXT release) is the same page: one slash, not a protocol-relative //us/en/… link
  rest = rest.replace(/^\/{2,}/, '/');

  const [, path, suffix = ''] = rest.match(/^([^?#]*)([?#].*)?$/);
  if (!/\.html?$/i.test(path) || path.startsWith('/content/dam/')) return null;

  let edsPath = path.replace(/\.html?$/i, '');
  if (hostRe === CORP_HOST_RE) {
    edsPath = edsPath.replace(/^\/content\/stryker(?=\/)/, '');
    // a www.stryker.com page is imported at its sanitised path (each folder and name
    // lowercased, other characters and runs of them one `-`, none at the ends), and EDS
    // serves only that path: link to it, e.g. .../2023/SEA-holds-3rd-annual-tree-planting-event
    // → .../2023/sea-holds-3rd-annual-tree-planting-event, .../articles-/x → .../articles/x
    edsPath = edsPath.split('/').map((seg) => seg.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')).join('/');
  }
  if (/(^|\/)index$/i.test(edsPath)) edsPath = edsPath.replace(/index$/i, '');
  // a www.stryker.com page that redirects: its final target (corp-link-redirects.js)
  if (hostRe === CORP_HOST_RE && CORP_LINK_REDIRECTS[edsPath.replace(/\/$/, '')]) {
    return `${CORP_LINK_REDIRECTS[edsPath.replace(/\/$/, '')]}${suffix}`;
  }
  return `${edsPath || '/'}${suffix}`;
}

export default function transform(hookName, element, payload) {
  // The sa-resources template shares this site-wide cleanup, but a handful of the
  // behaviours below are specific to the /legal/ long-form text pages and would
  // corrupt sa-resources: (a) the ".c-disclaimer" removal (on legal it strips the
  // auto "Last Updated" chrome, but on sa-resources ".c-disclaimer" holds the
  // AUTHORABLE disclaimer paragraphs — lines 880-887 of that page's cleaned.html),
  // and (b) the h1->h2 title demotion (sa-resources authors its hero title as an
  // <h1>, matching the migrated index.plain.html hero). The gold-label / paragraph-
  // merge / standalone-link rewrites are likewise legal-copy formatting. Guard all of
  // them so ONLY the truly universal chrome removal runs on sa-resources; legal-page
  // behaviour is unchanged (isSaResources is false whenever the template isn't
  // sa-resources, including the current legal import).
  const isSaResources = !!(payload && payload.template && payload.template.name === 'sa-resources');
  // The ivs-treatment template (mild® procedure and siblings) is treated like
  // sa-resources for cleanup: it authors its own hero <h1> (kept, not demoted) and
  // its ".c-disclaimer" holds the AUTHORABLE educational disclaimer + footnotes ol,
  // which must survive. Its blocks encode gold text / CTAs directly in their parsers
  // (hero, panel, panel-cta), so the legal-copy gold-span / paragraph-merge /
  // standalone-link rewrites must NOT run here. Only the universal chrome removal
  // (header/footer/onetrust/back-to-top/hidden inputs/tracking) applies.
  // ivs-get-the-facts, ivs-contact share the same source skin and parsers, so it gets the
  // same treatment.
  const isIvsTreatment = !!(payload && payload.template
    && ['ivs-treatment', 'ivs-get-the-facts', 'ivs-contact'].includes(payload.template.name));
  // The corp news-detail template (www.stryker.com news articles) rebuilds its own
  // content (news-detail-sections.js): it keeps its <h1> and its authorable
  // ".c-disclaimer" document code, and none of the legal-copy formatting applies.
  // (news-detail-xf, the XF-bodied articles of import-news-xf.js, is the same template;
  // the corp event-detail pages of import-event-detail.js rebuild their body the same way)
  // The corp long-page-detail-corp pages (and their shared fragments) are rebuilt the
  // same way (long-page-detail-corp-sections.js), so they get the same treatment, as do
  // the corp division contact pages (contact-division-sections.js), the corp People
  // pages with their Back link fragments (import-people.js) and the corp Interventional
  // Spine footnotes with their Back link fragment (import-ivs-footnotes.js), and the corp
  // news landing pages (import-news-landing.js: page title + Tabs Corp list).
  const isNewsDetail = !!(payload && payload.template && [
    'news-detail', 'news-detail-xf', 'text-only', 'long-page-detail-corp', 'long-page-detail-corp-fragments',
    'event-detail', 'contact-division',
    'people', 'people-fragments',
    'ivs-footnotes', 'ivs-footnotes-fragments',
    'news-landing',
  ].includes(payload.template.name));
  const isSkinnedContent = isSaResources || isIvsTreatment || isNewsDetail;

  if (hookName === TransformHook.beforeTransform) {
    // Cookie consent SDK / preference center - third-party chrome (cleaned.html line 307).
    WebImporter.DOMUtils.remove(element, ['#onetrust-consent-sdk']);
    if (isNewsDetail) return;

    if (isIvsTreatment) {
      // ivs-treatment: its block parsers handle their own gold/CTA/heading encoding,
      // but DEFAULT-CONTENT headings (outside any block) still need the gold marker.
      // Strip two page-specific non-authorable chunks up front:
      //  1. The hidden SEO duplicate title `<h1>` ("mild procedure | Interventional
      //     Spine") in the ".fullWidthImageHero" hero-space wrapper — distinct from
      //     the authored hero title in ".c-largeheadline"; it would otherwise leak
      //     in as a stray page-top heading.
      //  2. The Resources tabs chrome: the ".tabs-nav" is an empty tab-strip
      //     (a single hidden "#a11b52ab__0" anchor) that would otherwise import as a
      //     stray empty list above the brochure cards.
      // NOTE: the Marketo physician-contact form (`.marketoform`, between the gold
      // CTA band and Resources) is NO LONGER stripped — it is now migrated via the
      // marketo-form parser into the project's marketo-form block, matching the
      // other IVS treatment siblings.
      WebImporter.DOMUtils.remove(element, ['.fullWidthImageHero .hero-space', '.tabs-nav']);

      // Gold heading text (e.g. "with mild®" in "Get back on your feet with mild®")
      // is authored on the source as <span style="color:#ffb500">. DA/EDS default
      // content has no colour control, so gold is encoded as the BOLD + ITALIC
      // marker: <em><strong>text</strong></em>. The global `h3 em strong` rule
      // (styles.css) then paints it gold in the Futura display face. We ONLY act on
      // gold spans that sit inside a default-content heading (h1–h6) so block
      // parsers keep full control of their own headings. Match by the source colour.
      element.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((heading) => {
        heading.querySelectorAll('[style*="ffb500" i]').forEach((span) => {
          const text = span.textContent.replace(/ /g, ' ').trim();
          if (!text) return;
          const em = element.ownerDocument.createElement('em');
          const strong = element.ownerDocument.createElement('strong');
          // Preserve inline markup (e.g. the <sup>®</sup>) rather than flattening.
          while (span.firstChild) strong.appendChild(span.firstChild);
          em.appendChild(strong);
          span.replaceWith(em);
        });
      });

      // Default-content gold buttons (e.g. get-the-facts "LEARN MORE" in a
      // ".buttonset" outside any block) are <a class="btn btn-gold">. Encode them
      // as <strong><em><a> so decorateButtons() promotes them to the gold
      // .button.accent — same encoding as the sa-resources branch below. Block
      // parsers (hero, panel) rebuild their own CTAs from href + text, so this
      // wrap is harmless for anchors they consume.
      element.querySelectorAll('.buttonset a.btn-gold').forEach((a) => {
        if (a.closest('em') && a.closest('strong')) return; // idempotent
        a.removeAttribute('class');
        a.removeAttribute('style');
        const strong = element.ownerDocument.createElement('strong');
        const em = element.ownerDocument.createElement('em');
        a.replaceWith(strong);
        strong.appendChild(em);
        em.appendChild(a);
      });

      // (Footnote-superscript unwrap runs in afterTransform — see below — because
      // the "#disclaimer" jump-links are normalized by WebImporter rules after the
      // block parsers run, so beforeTransform is too early to catch every shape.)
      return;
    }

    if (isSaResources) {
      // sa-resources gold CTA: the source renders "Download the full kit" as a filled
      // gold button — <a class="btn btn-gold" href=".../Stroke-Awareness-Full-Kit.zip">
      // (cleaned.html line 244). The project has no color/button control in default
      // content, so gold CTAs are encoded as a BOLD + ITALIC link: decorateButtons()
      // (scripts.js) promotes a `p a` whose anchor is wrapped in BOTH <strong> and <em>
      // to `.button.accent` (the gold button). Wrap the ANCHOR ITSELF (strong>em>a) so
      // a.closest('strong') and a.closest('em') are both truthy — the opposite of the
      // legal standalone-link case, which wraps the anchor's CONTENTS to AVOID buttonizing.
      // Drop the source btn* classes so no stale styling hooks survive the round-trip.
      element.querySelectorAll('a.btn-gold').forEach((a) => {
        if (a.closest('em') && a.closest('strong')) return; // idempotent
        a.removeAttribute('class');
        const strong = element.ownerDocument.createElement('strong');
        const em = element.ownerDocument.createElement('em');
        a.replaceWith(strong);
        strong.appendChild(em);
        em.appendChild(a);
      });

      // New-tab links: the source opens the PDF/PNG downloads, the regional
      // stroke-organisation links and the ww "LEARN MORE" (labeling.stryker.com)
      // with target="_blank". Carry that over as the author `#_blank` marker
      // (scripts.js decorateLinkTargets turns it into target="_blank"). Runs before
      // the parsers, which copy/move these anchors with their href intact.
      element.querySelectorAll('a[target="_blank" i][href]').forEach((a) => {
        const href = a.getAttribute('href').trim();
        if (!href || href.endsWith('#_blank') || /^(mailto|tel):/i.test(href)) return;
        a.setAttribute('href', `${href.replace(/#$/, '')}#_blank`);
      });
      return; // remaining beforeTransform work is legal-copy formatting only
    }

    // Gold section labels ("Introduction", "Scope", ...) render as bold + gold #ffb500
    // (source: <span style="color:#ffb500"> nested in a bold/futura-bold wrapper).
    // DA/EDS default content has no color control, so we encode gold as BOLD + ITALIC:
    // rewrite each gold span to <strong><em>text</em></strong> and drop the color style,
    // stray <br>, and &nbsp; so WebImporter emits a clean ***label*** markdown token.
    // Black bold labels have no #ffb500 span and are left untouched (stay **bold**).
    element.querySelectorAll('[style*="ffb500" i]').forEach((span) => {
      const text = span.textContent.replace(/ /g, ' ').trim();
      if (!text) return;
      const strong = element.ownerDocument.createElement('strong');
      const em = element.ownerDocument.createElement('em');
      em.textContent = text;
      strong.appendChild(em);
      // Replace the highest bold/futura-bold wrapper around this span to avoid nested/duplicate emphasis.
      let target = span;
      let parent = span.parentElement;
      while (parent
        && (parent.tagName === 'B' || parent.tagName === 'STRONG'
          || (parent.classList && parent.classList.contains('futura-bold')))
        && parent.textContent.replace(/ /g, ' ').trim() === text) {
        target = parent;
        parent = parent.parentElement;
      }
      // Source puts each gold label on its own line — the line break appears either
      // nested INSIDE the gold span (stripped above via textContent) or as a <br>
      // SIBLING right after the wrapper. Ensure exactly ONE <br> follows the label:
      // only add one when the next sibling isn't already a <br> (otherwise Scope-type
      // labels, which keep their sibling <br>, would get a doubled empty line).
      let next = target.nextSibling;
      while (next && next.nodeType === 3 && !next.textContent.trim()) next = next.nextSibling;
      const alreadyHasBr = next && next.nodeType === 1 && next.tagName === 'BR';
      if (alreadyHasBr) {
        target.replaceWith(strong);
      } else {
        target.replaceWith(strong, element.ownerDocument.createElement('br'));
      }
    });

    // Some labels ("Updates to Privacy Statement", "Contact") sit in their OWN
    // paragraph in the source (`<p>label<br></p>` followed by a separate `<p>body</p>`),
    // unlike the inline labels (`<p>label<br>body</p>`). Left as-is these import as two
    // paragraphs with a full paragraph gap (an empty line). Merge a label-only paragraph
    // into the following paragraph so it renders like the other labels: label + <br> + body.
    [...element.querySelectorAll('p')].forEach((p) => {
      // meaningful children = elements + non-empty text nodes, ignoring <br>
      const kids = [...p.childNodes].filter((n) => {
        if (n.nodeType === 3) return n.textContent.trim() !== '';
        if (n.nodeType === 1 && n.tagName === 'BR') return false;
        return n.nodeType === 1;
      });
      if (kids.length !== 1) return;
      const only = kids[0];
      const isLabel = only.nodeType === 1
        && (only.tagName === 'B' || only.tagName === 'STRONG'
          || (only.classList && only.classList.contains('futura-bold')));
      if (!isLabel) return;
      const nextP = p.nextElementSibling;
      if (!nextP || nextP.tagName !== 'P') return;
      // move the label to the front of the next paragraph, followed by a <br>
      nextP.insertBefore(element.ownerDocument.createElement('br'), nextP.firstChild);
      nextP.insertBefore(only, nextP.firstChild);
      p.remove();
    });

    // Standalone callout links (span.standalone-link > a — the all-caps
    // "FOR ADDITIONAL INFORMATION ABOUT OUR USE OF COOKIES…" and California notice)
    // render BOLD teal text in the source (NOT a filled button).
    // Wrap the anchor's CONTENTS in <strong> ( <a><strong>text</strong></a> ), not the
    // anchor itself: EDS decorateButtons checks a.closest('strong'), which is null when
    // strong is a child, so the link is NOT auto-converted into a button — it stays a
    // bold (Futura 700) teal link, matching the source.
    element.querySelectorAll('.standalone-link a').forEach((a) => {
      if (a.querySelector('strong')) return;
      const strong = element.ownerDocument.createElement('strong');
      while (a.firstChild) strong.appendChild(a.firstChild);
      a.appendChild(strong);
    });
  }

  if (hookName === TransformHook.afterTransform) {
    // Site header, navigation, country-switch modal (cleaned.html lines 6-94),
    // footer (line 253), back-to-top control (line 246).
    WebImporter.DOMUtils.remove(element, [
      '#header',
      'footer#footer',
      '.c-back-to-top',
    ]);

    if (isSkinnedContent) {
      // sa-resources and ivs-treatment author their legal/educational disclaimer
      // paragraphs (and, for ivs-treatment, the footnotes <ol>) inside
      // ".c-disclaimer" — that is AUTHORABLE content and must survive (it becomes
      // the trailing "compact" disclaimer section). The auto-generated document
      // chrome is stripped separately: the "Last Updated …" line lives in a
      // ".container.c-disclaimer.page-section" wrapper and the document id in
      // `p#publishedDate`. For ivs-treatment the standalone doc-code line
      // (e.g. "IVS-MILD-OTHW-1695882_REV-0") and the "Last Updated May/2026" line
      // are auto chrome too, so drop those specific wrappers while keeping the
      // authorable first ".c-disclaimer".
      WebImporter.DOMUtils.remove(element, ['#publishedDate', '.container.c-disclaimer.page-section']);

      // ivs-treatment footnote superscripts: the live source links each citation
      // marker to the disclaimer section — the final DOM shape is
      // <a href="#disclaimer"><sup>N</sup></a>. As an anchor it renders underlined,
      // and next to bold text (e.g. the "Incision size 5.1mm" list item) EDS
      // decorateButtons() promotes the nested-anchor shape to a button. The migrated
      // IVS siblings author these as PLAIN <sup>N</sup>, which renders cleanly.
      // Unwrap in afterTransform (DOM is final here, after the block parsers ran):
      // replace each #disclaimer anchor with its inner <sup> (or its contents).
      if (isIvsTreatment) {
        element.querySelectorAll('a[href="#disclaimer"]').forEach((a) => {
          const sup = a.querySelector('sup');
          if (sup) a.replaceWith(sup);
          else a.replaceWith(...a.childNodes);
        });

        // "How it works" section heading: the reference renders it as a Futura
        // BOLD (weight 700, black — not gold) <h3>, whereas the source authors it
        // as a plain heading. Wrap its text in a <strong> so the authored DA
        // document carries the bold, and the `h3 :is(strong,b)` rule paints it in
        // the Futura display face. A plain <strong> (no <em>) stays black — the
        // gold marker requires the <em><strong> combo, which we deliberately omit.
        const hiw = [...element.querySelectorAll('h3')]
          .find((h) => h.textContent.replace(/ /g, ' ').trim() === 'How it works'
            && !h.querySelector('strong, b'));
        if (hiw) {
          const strong = element.ownerDocument.createElement('strong');
          while (hiw.firstChild) strong.appendChild(hiw.firstChild);
          hiw.appendChild(strong);
        }
      }
    } else {
      // Legal pages: ".c-disclaimer" only ever holds the auto-generated document-id /
      // "Last Updated December/2025" chrome (lines 242-244), distinct from the authored
      // "Last Updated: February 2025" paragraph inside the rich-text region. Strip it all.
      WebImporter.DOMUtils.remove(element, [
        '.c-disclaimer',
        '#publishedDate',
      ]);
    }

    // Hidden AEM helper inputs that carry no authorable content (lines 240-241).
    WebImporter.DOMUtils.remove(element, [
      '#businessUnitTag',
      '#hiddenPublishedDate',
    ]);

    // Empty leftover disclaimer wrapper (lines 235-238) plus any stray inputs/links/noscript.
    WebImporter.DOMUtils.remove(element, ['input', 'link', 'noscript']);

    // Runtime-injected marketing tracking markup (Marketo Munchkin pixels, Adobe
    // demdex / Adobe ID syncing iframes). These are NOT present in the static
    // cleaned.html — they are added by martech scripts during a live headless
    // import — so they must be matched by their tracking domains at import time.
    // Remove images/anchors pointing at known tracking hosts, then drop any
    // now-empty wrapper paragraphs they leave behind.
    // Match iframes too: WebImporter's built-in rules convert tracking <iframe>
    // elements into anchors AFTER this transformer runs, so at afterTransform
    // time the Adobe ID / demdex sync beacon is still an <iframe src="...">.
    // Two signals identify these beacons:
    //  1. Known tracking hosts (Adobe demdex/omtrdc, Marketo Munchkin, ad-tech pixels).
    //  2. Unresolved marketing template placeholders in the URL ({{Page_URL}},
    //     ${GPP_STRING}) — real content images never contain these.
    // Three signals identify these beacons (any one triggers removal):
    //  1. Known tracking hosts (Adobe demdex/omtrdc, Marketo, ad-tech pixels).
    //  2. Unresolved marketing template placeholders ({{Page_URL}}, ${GPP_STRING}).
    //  3. An off-domain <img> with empty alt — the generic tracking-pixel shape.
    //     (Legitimate content images on these legal pages are on-domain / aem.page
    //     and carry alt text; there are no decorative inline images to protect.)
    const TRACKING_HOST_RE = /(demdex\.net|munchkin|marketo|omtrdc\.net|everesttech\.net|adobedtm|contextweb\.com|thrtle\.com|doubleclick|scorecardresearch|bidswitch|adnxs)/i;
    const PLACEHOLDER_RE = /(\{\{|\}\}|\$\{|%7B%7B|%24%7B)/;
    const isOffDomain = (ref) => /^https?:\/\//i.test(ref) && !/(^|\.)(stryker\.com|aem\.page|aem\.live|hlx\.(page|live))/i.test(ref);
    element.querySelectorAll('img[src], a[href], iframe[src], iframe[data-src]').forEach((node) => {
      const ref = node.getAttribute('src') || node.getAttribute('href') || node.getAttribute('data-src') || '';
      // an in-page link is never a beacon (Vocera's "Connect with an expert" → #marketo-form)
      if (ref.startsWith('#')) return;
      const isPixel = node.tagName === 'IMG' && !node.getAttribute('alt') && isOffDomain(ref);
      if (TRACKING_HOST_RE.test(ref) || PLACEHOLDER_RE.test(ref) || isPixel) {
        const wrapper = node.closest('p, picture, div') || node;
        wrapper.remove();
      }
    });
    element.querySelectorAll('p').forEach((p) => {
      if (!p.textContent.trim() && !p.querySelector('img, picture, a')) p.remove();
    });

    // Customer page links → EDS paths (drop .html; index.html → trailing slash).
    // Runs for every template, after the block parsers, so block cells are covered.
    const hostRe = sourceHostFor(payload);
    element.querySelectorAll('a[href]').forEach((a) => {
      const rewritten = rewriteSourceLink(a.getAttribute('href'), hostRe);
      if (rewritten !== null) a.setAttribute('href', rewritten);
    });

    // Normalise the page title to <h2>. Most legal pages author the title as an
    // <h2> already, but a few use a native <h1>. Demote any <h1> to <h2> so every
    // legal page title is consistently an <h2>.
    // sa-resources and ivs-treatment are exempt: they author their hero title as an
    // <h1> (matching the migrated stroke-awareness index / IVS treatment siblings),
    // so their <h1> must be preserved.
    if (isSkinnedContent) return;
    element.querySelectorAll('h1').forEach((h1) => {
      const h2 = element.ownerDocument.createElement('h2');
      [...h1.attributes].forEach((attr) => h2.setAttribute(attr.name, attr.value));
      while (h1.firstChild) h2.appendChild(h1.firstChild);
      h1.replaceWith(h2);
    });
  }
}
