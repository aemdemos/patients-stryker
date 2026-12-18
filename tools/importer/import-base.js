/*
 * Import script of the `base` template (www.stryker.com): legal, patents, webinar, people,
 * Interventional Spine footnotes and event pages. Each group has its own page builder in base/;
 * the group is picked from the source URL (see base/shared.js).
 */
import { groupOf, hasBanners } from './base/shared.js';
import legal from './base/legal.js';
import patents from './base/patents.js';
import webinar from './base/webinar.js';
import people from './base/people.js';
import footnotes from './base/footnotes.js';
import events from './base/events.js';
import forms from './base/forms.js';
import landing from './base/landing.js';
import normalizeBase from './base/normalize.js';

const BUILDERS = {
  legal, patents, webinar, people, footnotes, events, forms, landing,
};

// the landing, form and event pages are titled by their hero; the others keep the source's H1 as is
const PROMOTE = new Set(['landing', 'forms', 'events']);

// shared transformers read this to tell a base page from another template's (baseImportPage)
const markBase = (document) => document.body?.setAttribute('data-import-template', 'base');

export default {
  preprocess: (payload) => {
    markBase(payload.document);
    return BUILDERS[groupOf(payload.url)].preprocess?.(payload);
  },
  transform: (payload) => {
    markBase(payload.document);
    const sourceH1 = [...payload.document.querySelectorAll('h1')]
      .map((h) => h.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const group = groupOf(payload.url);
    const result = BUILDERS[group].transform(payload);
    result.forEach((r) => {
      r.report.h1 = normalizeBase(
        r.element,
        payload.document,
        sourceH1,
        PROMOTE.has(group),
        hasBanners(payload.url),
      );
    });
    return result;
  },
};
