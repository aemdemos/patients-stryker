/*
 * The Experience Fragments (XFs) that pages of other templates place, for a review run of
 * those pages (esbuild --define:STD_REVIEW_PAGES=true, corp-text-markers.js STD_REVIEW_IMPORT),
 * in page order, from the customer's AEM export (xf-mapping/<page>.json, 2026-11). Same shape
 * as product-detail-xf.js; read only in a review run, so no other build changes.
 */
export default {
  '/us/en/joint-replacement/systems/Mako_SmartRobotics_Overview.html': [
    '/content/experience-fragments/stryker/joint-replacement/en/systems/mako_smartrobotics_o/global-statistics/master',
    '/content/experience-fragments/stryker/joint-replacement/en/training_and_educati/stryker_training_aca/sta-callout-and-signup-invite/master',
  ],
  '/us/en/communications/systems/-isuite-experience/connected-or-operating-system.html': [],
  '/us/en/sports-medicine/procedures/complex-instability.html': [
    '/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master',
    '/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master',
  ],
  '/us/en/portfolios/medical-surgical-equipment/integration-and-connectivity/or-integration/rise.html': [
    '/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master',
    '/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master',
  ],
  // stryker.com news features (template news-detail), reviewed as the standard pages are
  '/us/en/about/news/features/a-humbling-exchange.html': [],
  '/us/en/about/news/2022/features/sparking-curiosity-at-stryker-s-second-annual-de-i-summit.html': [],
  '/us/en/about/news/features/a-winning-spirit.html': [
    '/content/experience-fragments/stryker/corporate/en/about/news/features/a_winning_spirit/a-winning-spirit/master',
  ],
  '/us/en/about/news/features/innovation-inspired-by-insights--the-next-generation--first-comp.html': [
    '/content/experience-fragments/stryker/corporate/en/about/news/features/innovation_inspired_/text/body-copy-2/master',
    '/content/experience-fragments/stryker/corporate/en/about/news/features/innovation_inspired_/text/body-copy-1/master',
  ],
  '/us/en/about/news/features/stryker-donates-22-500-emergency-relief-bed-kits-to-project-c-u-.html': [
    '/content/experience-fragments/stryker/corporate/en/about/news/features/stryker_donates_22_5/text/text/master',
  ],
};
