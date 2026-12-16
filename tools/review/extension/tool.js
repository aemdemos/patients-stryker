/*
 * On the review tool's pages: says the extension is there (the tool then offers Compare with:
 * Live, the real stryker.com page) and, since 0.5.0, that it can capture the window for a QA
 * note's picture of Live: the page asks (window message reviewCapture: 'request', with an id),
 * the extension captures (capture.js) and answers the page with the picture or why not.
 */
document.documentElement.dataset.reviewLive = window.chrome?.runtime?.getManifest?.()?.version || '1';
document.documentElement.dataset.reviewCapture = '1';
window.addEventListener('message', async (e) => {
  if (e.source !== window || e.origin !== window.location.origin) return;
  if (e.data?.reviewCapture !== 'request') return;
  const { id } = e.data;
  let answer;
  try {
    answer = await window.chrome.runtime.sendMessage({ type: 'review-capture' });
  } catch (err) {
    answer = { error: String(err?.message || err) };
  }
  const reply = { reviewCapture: 'result', id, ...(answer || { error: 'no answer' }) };
  window.postMessage(reply, window.location.origin);
});
