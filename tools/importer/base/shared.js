/*
 * Shared by the `base` template importers (legal, patents, webinar, people, footnotes):
 * the group of a page, its page metadata and the bracket-tag cleanup of the builder's text.
 */
import PAGE_TAGS from '../page-tags.json';
import { STD_PAGES_IMPORT, bracketsToMarkers, keepMarkersReadable } from '../transformers/corp-text-markers.js';

export const GROUPS = ['legal', 'patents', 'webinar', 'people', 'footnotes', 'events', 'forms', 'landing'];

// The empty news-archive and global-events pages and the 2018/2019 event and LINNC pages (#527),
// scattered over the site, so listed one by one (lower case: the EDS path)
const EVENT_PAGES = new Set([
  ...['2011', '2012', '2013', '2014', '2015', '2016', '2017', 'features', 'press-kit'].map((n) => `/us/en/about/news/${n}`),
  ...['2018/acfas', '2018/aofas2018', '2019/acfas',
    '2019/asbrs-2019', '2019/global-power-tools', '2019/iahcsmm-2019'].map((n) => `/us/en/c/${n}`),
  '/us/en/global-events',
  '/us/en/global-events/sports-medicine',
  '/us/en/global-events/sports-medicine/association-meetings',
  '/us/en/global-events/sports-medicine/training',
  '/us/en/global-events/trauma-and-extremities/association-meetings/2018/ota-2018',
  '/us/en/neurovascular/c/linnc-paris',
  '/us/en/neurovascular/c/linnc-paris/index',
  '/us/en/training-and-education/orthopaedics/trauma-extremities',
]);

// The gated-content, event and form pages (#520, #521) built around a Marketo form or an embedded
// tool, scattered over the site, so listed one by one (lower case: the EDS path)
const FORM_PAGES = new Set([
  '/us/en/acute-care/c/empowered-to-care-safe-patient-handling-and-nurse-protection',
  '/us/en/acute-care/c/hands-free-communication-nursing-care-eguide',
  '/us/en/acute-care/c/leading-the-digital-shift-nurse-executives-driving-future-care',
  '/us/en/acute-care/c/smart-communication-to-enhance-school-safety',
  '/us/en/acute-care/c/smart-emergency-communication-that-goes-beyond-the-panic-button',
  '/us/en/care-settings/asc/events',
  '/us/en/care-settings/asc/events/aahks-2025',
  '/us/en/emergency-care/c/mini-pro-pediatric-restraints',
  '/us/en/emergency-care/webinars/empowering-nurses-and-rapid-response-teams',
  '/us/en/emergency-care/webinars/improving-cognitive-offloading-for-nurses',
  '/us/en/services-and-solutions/hospital-supply-chain-solutions/events/ahrmm',
  '/us/en/services-and-solutions/hospital-supply-chain-solutions/events/enterprise-product-showcase-cleveland',
  '/us/en/services-and-solutions/hospital-supply-chain-solutions/events/enterprise-product-showcase-orlando',
  '/us/en/services-and-solutions/hospital-supply-chain-solutions/events/enterprise-product-showcase',
  '/us/en/services-and-solutions/hospital-supply-chain-solutions/events/healthtrust-university',
  '/us/en/services-and-solutions/hospital-supply-chain-solutions/events/premier-breakthroughs',
  '/us/en/services-and-solutions/hospital-supply-chain-solutions/events/vizient-connections',
  '/us/en/smart-care/c/reclaiming-time-for-care-human-centered-workflows-in-healthcare',
  '/us/en/sustainability/events',
  '/us/en/about/governance/product-security',
  '/us/en/acute-care/medical-information-request',
  '/us/en/acute-care/tools/falls-reduction-tool-calculator',
  '/us/en/acute-care/tools/pressure-injury-tool-calculator',
  '/us/en/c/2019/global-power-tools/contact-us',
  '/us/en/care-settings/asc/contact',
  '/us/en/emergency-care/device-registration',
  '/us/en/emergency-care/device-registration/lifepak-form',
  '/us/en/emergency-care/medical-information-request',
  '/us/en/endoscopy/recalls/1688-ccu',
  '/us/en/endoscopy/recalls/1688-ccu/customer',
  '/us/en/endoscopy/recalls/1688-ccu/sales-representative',
  '/us/en/endoscopy/recalls/fiber-optic-light-cables',
  '/us/en/sage/clinical-research-support',
  '/us/en/sage/medical-information-request',
  '/us/en/services-and-solutions/procare/medical',
  '/us/en/training-and-education/calendar',
]);

// The campaign and product landing, clinical evidence, resources, corporate and news-list pages
// (#522-#526), scattered over the site, so listed one by one (lower case: the EDS path)
const LANDING_PAGES = new Set([
  '/us/en/about/annual-review/2024',
  '/us/en/about/annual-review/2025',
  '/us/en/about/corporate-responsibility/i/stryker-womens-network',
  '/us/en/about/corporate-responsibility/i/strykers-allies-for-equality-safe',
  '/us/en/about/corporate-responsibility/i/sva',
  '/us/en/about/corporate-responsibility/i/wise-women-in-strykers-engineering',
  '/us/en/about/corporate-responsibility/us-fall-2020-update-landing-page',
  '/us/en/about/governance/code-of-conduct',
  '/us/en/about/governance/security',
  '/us/en/about/news',
  '/us/en/about/news/index',
  '/us/en/acute-care/resources',
  '/us/en/acute-care/services/proassure',
  '/us/en/care-settings',
  '/us/en/craniomaxillofacial/c/1000shapes',
  '/us/en/craniomaxillofacial/grants-and-donations',
  '/us/en/emergency-care/product-notices/end-of-life-notice',
  '/us/en/emergency-care/products/lucas-3/resources',
  '/us/en/endoscopy/c/procare-customer-return-instructions',
  '/us/en/ent/c/building-blocks',
  '/us/en/ent/products/hydro-irrigation-system',
  '/us/en/interventional-spine/grants-and-donations',
  '/us/en/interventional-spine/reimbursement/reimbursement-guides',
  '/us/en/joint-replacement/sps-blog',
  '/us/en/legal/it',
  '/us/en/neurovascular/c/driven-by-evidence',
  '/us/en/neurovascular/c/driven-by-evidence/assist-registry',
  '/us/en/neurovascular/c/driven-by-evidence/atlas-ide-study',
  '/us/en/neurovascular/c/driven-by-evidence/atlas-y-stenting-subset',
  '/us/en/neurovascular/c/driven-by-evidence/target-registry',
  '/us/en/neurovascular/c/driven-by-evidence/target-tetra',
  '/us/en/neurovascular/c/driven-by-evidence/ultra-registry',
  '/us/en/neurovascular/c/innovating-through-generations',
  '/us/en/neurovascular/products/target-tetra-detachable-coil-landing',
  '/us/en/peripheral-vascular/c/upgrade-your-solutions',
  '/us/en/portfolios/medical-surgical-equipment/advanced-digital-healthcare',
  '/us/en/portfolios/medical-surgical-equipment/advanced-digital-healthcare/ibed-wireless',
  '/us/en/portfolios/medical-surgical-equipment/advanced-digital-healthcare/isuite',
  '/us/en/portfolios/medical-surgical-equipment/advanced-digital-healthcare/rise',
  '/us/en/portfolios/medical-surgical-equipment/advanced-digital-healthcare/the-lifenet-system',
  '/us/en/portfolios/medical-surgical-equipment/integration-and-connectivity/or-integration/rise',
  '/us/en/sage/c/hygh-tec-fecal-management',
  '/us/en/sage/news-and-updates',
  '/us/en/sage/urine-management/stop-urinary-incontinence-device-leaks',
  '/us/en/select-your-location',
  '/us/en/smart-care/c/care-ai-human-centered-care',
  '/us/en/sports-medicine/c/aossm',
  '/us/en/sports-medicine/c/biocomposite-rcr-anchors',
  '/us/en/sports-medicine/c/icses',
  '/us/en/sports-medicine/c/isha',
  '/us/en/sports-medicine/c/isha-2025',
  '/us/en/surgical-technologies/news',
  '/us/en/training-and-education/medical-and-surgical-equipment--/ent/medical-education',
]);

// The pages whose large-headline banners become headings (#637), scattered over the site, so listed
// one by one (lower case: the EDS path)
const BANNER_PAGES = new Set([
  '/us/en/about/governance/code-of-conduct',
  '/us/en/acute-care/tools/falls-reduction-tool-calculator',
  '/us/en/acute-care/tools/pressure-injury-tool-calculator',
  '/us/en/c/2018/acfas',
  '/us/en/c/2018/aofas2018',
  '/us/en/c/2019/acfas',
  '/us/en/c/2019/global-power-tools',
  '/us/en/care-settings/asc/events',
  '/us/en/care-settings/asc/events/aahks-2025',
  '/us/en/craniomaxillofacial/c/1000shapes',
  '/us/en/ent/c/building-blocks',
  '/us/en/ent/products/hydro-irrigation-system',
  '/us/en/neurovascular/c/driven-by-evidence',
  '/us/en/neurovascular/c/driven-by-evidence/atlas-ide-study',
  '/us/en/neurovascular/c/linnc-paris',
  '/us/en/neurovascular/products/target-tetra-detachable-coil-landing',
  '/us/en/peripheral-vascular/c/upgrade-your-solutions',
  '/us/en/portfolios/medical-surgical-equipment/advanced-digital-healthcare',
  '/us/en/portfolios/medical-surgical-equipment/integration-and-connectivity/or-integration/rise',
  '/us/en/services-and-solutions/hospital-supply-chain-solutions/events/ahrmm',
  '/us/en/services-and-solutions/hospital-supply-chain-solutions/events/healthtrust-university',
  '/us/en/services-and-solutions/hospital-supply-chain-solutions/events/premier-breakthroughs',
  '/us/en/services-and-solutions/hospital-supply-chain-solutions/events/vizient-connections',
  '/us/en/sports-medicine/c/biocomposite-rcr-anchors',
  '/us/en/surgical-technologies/news',
  '/us/en/sustainability/events',
]);

const pathOf = (url) => new URL(url, 'https://www.stryker.com').pathname
  .replace(/\/$/, '').replace(/\.html?$/, '');

/**
 * Whether the large-headline banners of a source URL become headings (see base/banners.js).
 * @param {string} url source URL
 * @returns {boolean} true for the pages of BANNER_PAGES
 */
export const hasBanners = (url) => BANNER_PAGES.has(pathOf(url).toLowerCase());

/**
 * The group of a source URL, which picks the importer and the theme.
 * @param {string} url source URL
 * @returns {string} one of GROUPS, legal being every page the others do not claim
 */
export function groupOf(url) {
  const path = pathOf(url);
  if (/^\/us\/en\/about\/(patents|trademarks)(\/|$)/.test(path)) return 'patents';
  if (FORM_PAGES.has(path.toLowerCase())) return 'forms';
  if (/^\/us\/en\/(sage\/webinars|emergency-care\/webinars|sage\/videos\/sage-mp-mats-2-demo)/.test(path)) return 'webinar';
  if (/^\/us\/en\/about\/(our-management\/leaders|our-board-of-directors\/directors)/.test(path)) return 'people';
  if (path.startsWith('/us/en/interventional-spine/footnotes')) return 'footnotes';
  if (EVENT_PAGES.has(path.toLowerCase())) return 'events';
  if (LANDING_PAGES.has(path.toLowerCase())) return 'landing';
  return 'legal';
}

// Pages whose theme the bulk metadata sheet does not assign (see the PR): legal pages and one video
const PAGE_THEME = {
  legal: 'legal', footnotes: '', events: '', forms: '', landing: '',
};

/** Page metadata of every `base` page: template, theme (when the sheet has none) and tags. */
export function applyBaseMeta(meta, url, group) {
  meta.template = 'base';
  // standardised pages build: the page switches on the standardised look (scripts/corp.js)
  if (STD_PAGES_IMPORT) meta.standardised = 'true';
  const path = pathOf(url);
  const theme = group === 'webinar' && path === '/us/en/sage/videos/sage-mp-mats-2-demo'
    ? 'webinar' : PAGE_THEME[group];
  if (theme) meta.theme = theme;
  const tags = PAGE_TAGS[path];
  if (tags?.length) meta.tags = tags.join(', ');
}

// Bracket tags (`[[tag]text]`, the span-tags.js runtime #542 removes) the builder emits become
// semantic content or a section style: gold → Bold + Italic, `body-font` → `bold-body`, the
// Large Headline sizes → their `headline-*vw` section style, the other size tags are dropped.
export const TAG_SECTION_STYLES = {
  'body-font': 'bold-body',
  'headline-2': 'headline-2vw',
  'headline-2-5': 'headline-2-5vw',
  serif: 'serif',
};
const BRACKET = /\[\[([a-z0-9,-]+)\]|\]/g;

function sectionIndex(main, node) {
  let top = node;
  while (top.parentElement && top.parentElement !== main) top = top.parentElement;
  let count = 0;
  for (let n = top.previousElementSibling; n; n = n.previousElementSibling) {
    if (n.tagName === 'HR') count += 1;
  }
  return count;
}

// splits the text nodes of one element into text, open and close tokens next to its elements
function bracketTokens(parent) {
  const tokens = [];
  [...parent.childNodes].forEach((node) => {
    if (node.nodeType !== 3) {
      tokens.push({ node });
      return;
    }
    const value = node.nodeValue;
    let last = 0;
    [...value.matchAll(BRACKET)].forEach((m) => {
      if (m.index > last) tokens.push({ text: value.slice(last, m.index) });
      tokens.push(m[1] ? { open: m[1].split(',') } : { close: true });
      last = m.index + m[0].length;
    });
    if (last < value.length) tokens.push({ text: value.slice(last) });
  });
  return tokens;
}

// Rebuilds the children of `parent` from its tokens: a matched pair is unwrapped, gold text
// is wrapped in <em><strong>; an unmatched `]` stays text. Returns the tags removed.
function stripBracketTokens(parent, document) {
  const tokens = bracketTokens(parent);
  const removed = [];
  const isHeading = /^H[1-6]$/.test(parent.tagName);
  const build = (from, closes) => {
    const nodes = [];
    let i = from;
    while (i < tokens.length) {
      const t = tokens[i];
      if (t.open) {
        const inner = build(i + 1, true);
        i = inner.next;
        let content = inner.nodes;
        // a serif run inside a heading is italic text (<em>), not a serif section
        const asEm = isHeading && t.open.includes('serif') && !t.open.includes('color-gold');
        removed.push(...t.open.filter((tag) => !(asEm && tag === 'serif')));
        if (asEm) {
          // only the plain runs: a nested gold (<em><strong>) run keeps its own markup
          const wrapped = [];
          let run = null;
          content.forEach((n) => {
            if (n.nodeType === 1) {
              run = null;
              wrapped.push(n);
              return;
            }
            if (!run) {
              run = document.createElement('em');
              wrapped.push(run);
            }
            run.append(n);
          });
          content = wrapped;
        }
        if (t.open.includes('color-gold')) {
          const tail = [];
          const isBlank = (n) => n.nodeName === 'BR'
            || (n.nodeType === 3 && !n.nodeValue.trim());
          while (content.length && isBlank(content[content.length - 1])) {
            tail.unshift(content.pop());
          }
          if (content.some((n) => n.nodeType === 3 && n.nodeValue.trim())) {
            const strong = document.createElement('strong');
            strong.append(...content);
            content = [strong];
          }
          const em = document.createElement('em');
          em.append(...content);
          content = [em, ...tail];
        }
        nodes.push(...content);
      } else if (t.close) {
        if (closes) return { nodes, next: i + 1 };
        nodes.push(document.createTextNode(']'));
        i += 1;
      } else {
        nodes.push(t.node || document.createTextNode(t.text));
        i += 1;
      }
    }
    return { nodes, next: i };
  };
  const { nodes } = build(0, false);
  parent.replaceChildren(...nodes);
  return removed;
}

// Every bracket tag of the page → semantic markup (Text style markers in the standardised build); returns { sectionIndex → styles }.
export function stripBrackets(main, document) {
  const styles = new Map();
  // standardised pages build: the tags become Text style markers, no section styles
  if (STD_PAGES_IMPORT) {
    bracketsToMarkers(main);
    keepMarkersReadable(main);
    return styles;
  }
  const parents = [...main.querySelectorAll('*')].filter((el) => [...el.childNodes]
    .some((n) => n.nodeType === 3 && /\[\[[a-z0-9,-]+\]/.test(n.nodeValue)));
  parents.forEach((parent) => {
    if (!parent.isConnected) return;
    const index = sectionIndex(main, parent);
    stripBracketTokens(parent, document).forEach((tag) => {
      const style = TAG_SECTION_STYLES[tag];
      if (!style) return;
      if (!styles.has(index)) styles.set(index, new Set());
      styles.get(index).add(style);
    });
  });
  return styles;
}

/** Adds a variant to the name of a block table: `Columns (a)` → `Columns (a, b)`. */
export function addVariant(table, variant) {
  const head = table.querySelector('th') || table.querySelector('tr > *');
  if (!head) return;
  const [, name, variants] = head.textContent.trim().match(/^([^(]*?)\s*(?:\((.*)\))?$/);
  const list = (variants || '').split(',').map((v) => v.trim()).filter(Boolean);
  if (!list.includes(variant)) list.push(variant);
  head.textContent = `${name} (${list.join(', ')})`;
}

/** The blocks of a page whose name starts with `name` (e.g. 'Columns'). */
export function blockTables(main, name) {
  return [...main.querySelectorAll('table')]
    .filter((t) => (t.querySelector('th') || t.querySelector('tr > *'))?.textContent.trim().startsWith(name));
}

/** Removes a variant from a block's name (the divided Accordion is the standard look). */
export function dropVariant(table, variant) {
  const head = table.querySelector('th') || table.querySelector('tr > *');
  if (!head) return;
  const [, name, variants] = head.textContent.trim().match(/^([^(]*?)\s*(?:\((.*)\))?$/);
  const list = (variants || '').split(',').map((v) => v.trim()).filter((v) => v && v !== variant);
  head.textContent = list.length ? `${name} (${list.join(', ')})` : name;
}
