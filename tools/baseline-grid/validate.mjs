#!/usr/bin/env node
/*
 * Baseline-grid validator: measures pages against the baseline-grid formula (line heights,
 * margins, padding, gaps and baselines) and writes the measurements for report.mjs.
 * Usage: node tools/baseline-grid/validate.mjs --config tools/baseline-grid/configs/<name>.json
 *        [--out <folder>] (default migration-work/baseline-grid/<name>)
 * See README.md for the config and the formula.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { chromium } from '@playwright/test';
import measure from './measure.mjs';
import {
  DEFAULT_LARGE_BLOCKS, DEFAULT_LARGE_TEXT, DEFAULT_SKIP, resultName, slugOf, summarise,
} from './rules.mjs';

const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};

const configPath = arg('config');
if (!configPath) {
  console.error('usage: node tools/baseline-grid/validate.mjs --config <config.json> [--out <folder>]');
  process.exit(1);
}
const config = JSON.parse(readFileSync(configPath, 'utf8'));
const name = config.name || basename(configPath, '.json');
const out = arg('out') || join('migration-work', 'baseline-grid', name);
const unit = config.unit || 4;
const widths = config.widths || [1440, 390];
const options = {
  unit,
  skip: [DEFAULT_SKIP, ...(config.skip || [])].join(', '),
  largeText: config.largeText || DEFAULT_LARGE_TEXT,
  largeBlocks: config.largeBlocks || DEFAULT_LARGE_BLOCKS,
};
mkdirSync(out, { recursive: true });

/**
 * Opens a page at one width, waits until it has loaded completely (lazy images included) and
 * measures it. One page at a time, closed straight after, to keep memory low.
 * @param {object} browser The Playwright browser
 * @param {string} url The page
 * @param {number} width The viewport width
 * @returns {Promise<object>} The measurements
 */
async function measurePage(browser, url, width) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  const page = await context.newPage();
  try {
    await page.goto(url, { waitUntil: 'load', timeout: 90000 });
    await page.evaluate(async () => {
      const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
      // scroll down to the real bottom (fragments and lazy sections make the page grow)
      const scrollDown = async (y) => {
        window.scrollTo(0, y);
        await wait(150);
        if (y < document.documentElement.scrollHeight) await scrollDown(y + 600);
      };
      await scrollDown(0);
      document.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = 'eager'; });
      const until = Date.now() + 15000;
      const pending = () => [...document.images].some((img) => !img.complete);
      const settle = async () => {
        if (Date.now() < until && pending()) {
          await wait(250);
          await settle();
        }
      };
      await settle();
      window.scrollTo(0, 0);
    });
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    // then until the page stops changing height (late embeds, posters, fonts)
    const stable = async (tries, last) => {
      await page.waitForTimeout(1000);
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      if (h !== last && tries > 0) await stable(tries - 1, h);
    };
    await stable(10, -1);
    const data = await page.evaluate(measure, options);
    return { ...data, unit };
  } finally {
    await context.close();
  }
}

const browser = await chromium.launch();
const summary = [];
try {
  const jobs = config.pages.flatMap((page) => widths.flatMap((width) => [
    {
      page, version: 'after', url: page.url, width,
    },
    ...(page.before ? [{
      page, version: 'before', url: page.before, width,
    }] : []),
  ]));
  await jobs.reduce(async (prev, job) => {
    await prev;
    const data = await measurePage(browser, job.url, job.width);
    writeFileSync(join(out, resultName(job.page, job.version, job.width)), JSON.stringify(data));
    const s = summarise(data, unit);
    summary.push({
      slug: slugOf(job.page), version: job.version, width: job.width, ...s,
    });
    const pct = ([a, b]) => `${a}/${b}`;
    console.log(`${slugOf(job.page)} ${job.version === 'before' ? '(before) ' : ''}@${job.width}: line heights ${pct(s.lineHeights)}, spaces ${pct(s.spaces)}, line spacing ${pct(s.lineSpacing)}, on the step ${s.onStep}%`);
  }, Promise.resolve());
} finally {
  await browser.close();
}
writeFileSync(join(out, 'summary.json'), JSON.stringify({
  config: configPath, unit, widths, summary,
}, null, 2));
console.log(`\nwritten: ${out}/ (then: node tools/baseline-grid/report.mjs --config ${configPath} --out ${out})`);
