/*
 * The picture of the window for a QA note made on Live (0.5.0, 16 Dec 2026): the review tool's
 * page asks (tool.js), the visible part of its tab is captured as it is on screen (the framed
 * stryker.com page with its open menus and modals included) and handed back to that page only.
 * Only for the review tool's pages (aem.page, aem.live, localhost /tools/review/), only when asked,
 * kept nowhere. Chrome allows this capture only to an extension with access to every site, hence
 * the manifest's <all_urls>; nothing else uses it.
 */
const REVIEW_PAGE = new RegExp([
  '^https://[a-z0-9-]+(--[a-z0-9-]+)*\\.aem\\.(page|live)/tools/review/',
  '^http://localhost(:\\d+)?/tools/review/',
].join('|'));

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type !== 'review-capture') return false;
  (async () => {
    try {
      if (!sender.tab || !REVIEW_PAGE.test(sender.url || '')) {
        throw new Error('only for the review tool');
      }
      // (the tab must be the one shown: what is captured is the window's visible tab)
      if (!sender.tab.active) throw new Error('the review tab is not the one shown');
      const url = await chrome.tabs.captureVisibleTab(sender.tab.windowId, { format: 'png' });
      sendResponse({ url });
    } catch (e) {
      sendResponse({ error: String(e?.message || e) });
    }
  })();
  return true;
});
