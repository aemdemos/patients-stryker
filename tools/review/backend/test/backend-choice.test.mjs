#!/usr/bin/env node
/*
 * Which backend the tool uses (config.js, 11 Dec 2026): Production on every site address (any
 * branch's preview, published site and DA preview: a customer sent to a feature branch's page
 * is on the live review), Stage on the local preview; ?backend= chooses and is kept in the
 * browser for that host until the host's own choice clears it. config.js is loaded with a
 * stand-in browser for each address (no network, nothing written).
 * usage: node tools/review/backend/test/backend-choice.test.mjs
 */
let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok ? '' : ` ${detail}`}`);
  if (!ok) failed += 1;
};
let n = 0;
const storage = new Map();
const backendAt = async (host, search = '') => {
  globalThis.window = {
    location: { hostname: host, search },
    localStorage: { getItem: (k) => storage.get(`${host}|${k}`) ?? null, setItem: (k, v) => storage.set(`${host}|${k}`, v), removeItem: (k) => storage.delete(`${host}|${k}`) },
  };
  n += 1;
  const { REVIEW } = await import(new URL(`../../config.js?case=${n}`, import.meta.url));
  return REVIEW.backendEnv;
};
const SITE = '--stryker-com--strykerenterprise';
for (const [host, want] of [
  [`main${SITE}.aem.page`, 'production'],
  [`main${SITE}.aem.live`, 'production'],
  [`standardisation-next${SITE}.aem.live`, 'production'],
  [`standardisation-next${SITE}.preview.da.live`, 'production'],
  [`some-feature-v3${SITE}.aem.page`, 'production'],
  ['localhost', 'stage'],
  ['preview-aemcoder.adobe.io', 'stage'],
]) {
  const got = await backendAt(host);
  check(`${host}: ${want}`, got === want, got);
}
const branch = `standardisation-next${SITE}.aem.page`;
check('?backend=stage on a branch address: Stage', await backendAt(branch, '?backend=stage') === 'stage');
check('… kept in that browser for that host', await backendAt(branch) === 'stage');
check('… until ?backend=production (the host\'s own) clears it', await backendAt(branch, '?backend=production') === 'production' && await backendAt(branch) === 'production');
check('a Stage invitation link (backend=stage) on the site: Stage', await backendAt(`main${SITE}.aem.page`, '?invite=x&backend=stage') === 'stage');
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
