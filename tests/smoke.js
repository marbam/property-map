// Drives the built site (dist/) in installed Chrome. Scenarios are independent and run side by side.
// One scenario: node tests/smoke.js mobile. Against the live site: set SITE_URL.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { preview } from 'vite';

const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find((p) => p && existsSync(p));
const shots = fileURLToPath(new URL('./shots/', import.meta.url));
mkdirSync(shots, { recursive: true });

const server = process.env.SITE_URL ? null : await preview({ logLevel: 'error' });
const url = process.env.SITE_URL ?? server.resolvedUrls.local[0];
const data = await (await fetch(new URL('listings.json', url))).json();
const browser = await puppeteer.launch({ executablePath: chrome, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });

async function page({ width = 1280, height = 800, mobile = false, reduced = false, setup } = {}) {
  const context = await browser.createBrowserContext();
  const p = await context.newPage();
  p.setDefaultTimeout(15000);
  p.problems = [];
  p.on('pageerror', (e) => p.problems.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && p.problems.push(`${m.text()} ${m.location()?.url ?? ''}`));
  await p.setViewport({ width, height, isMobile: mobile, hasTouch: mobile });
  if (reduced) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await setup?.(p);
  await p.goto(url);
  await p.waitForSelector('#results li');
  p.shot = (name) => p.screenshot({ path: `${shots}${name}.png` });
  return p;
}
const text = (p, sel) => p.$eval(sel, (n) => n.textContent);
const settle = (ms) => new Promise((r) => setTimeout(r, ms));
const closed = (p) => p.waitForFunction(() => !document.querySelector('#modal').open);

const scenarios = {
  async desktop() {
    const p = await page();
    await p.waitForSelector('.pill');
    await p.waitForSelector('.cluster');
    assert.equal(await text(p, '#count'), `${data.listings.length} homes`);
    assert.ok(await p.$eval('#demo', (n) => n.checkVisibility()), 'demo label');
    assert.match(await text(p, '#updated'), /Last updated \d+ \w+ \d{4}/);
    await p.waitForFunction(() => /OpenStreetMap/.test(document.querySelector('.maplibregl-ctrl-attrib')?.textContent));
    await settle(2500);
    await p.shot('desktop');

    // Keyboard: a marker opens details, focus stays inside, Escape closes and focus goes back.
    const id = await p.$eval('.pill', (n) => (n.focus(), n.dataset.id));
    await p.keyboard.press('Enter');
    await p.waitForSelector('#modal[open]');
    assert.equal(await text(p, '#modal-title'), data.listings.find((l) => l.id === id).displayAddress);
    assert.ok(await p.evaluate(() => document.querySelector('#modal').contains(document.activeElement)), 'focus in modal');
    await settle(2500);
    await p.shot('desktop-modal');
    await p.keyboard.press('Escape');
    await closed(p);
    assert.equal(await p.evaluate(() => document.activeElement?.dataset.id), id, 'focus returns to the marker');
    await settle(1500);
    await p.shot('desktop-close-up');
    return p;
  },

  async filters() {
    const p = await page();
    await p.waitForSelector('.pill');
    await p.select('[name=type]', 'Flat');
    await p.select('[name=minBeds]', '2');
    await p.select('[name=maxPrice]', '300000');
    const want = data.listings.filter((l) => l.type === 'Flat' && l.beds >= 2 && l.price !== null && l.price <= 300000).length;
    assert.ok(want > 0);
    assert.equal((await p.$$('#results li')).length, want);
    // Pills plus the numbers in clusters should add up to the filtered total.
    await p.waitForFunction((n) => {
      const grouped = [...document.querySelectorAll('.cluster')].reduce((sum, c) => sum + Number(c.textContent), 0);
      return document.querySelectorAll('.pill').length + grouped === n;
    }, {}, want);
    await p.select('[name=minPrice]', '500000');
    assert.equal(await p.$eval('[name=maxPrice]', (n) => n.value), '', 'crossed range is corrected');
    assert.match(await text(p, '#count'), /No homes match/);
    await p.waitForFunction(() => !document.querySelector('.pill, .cluster'));
    await p.click('#reset');
    assert.equal((await p.$$('#results li')).length, data.listings.length);
    return p;
  },

  async sharedPointAndGaps() {
    const p = await page({ reduced: true });
    await p.waitForSelector('.pill');
    const openFromList = (words) => p.evaluate((w) => [...document.querySelectorAll('#results button')].find((b) => b.textContent.includes(w)).click(), words);
    // Moving to one flat in a shared building leaves a cluster that opens a chooser.
    await openFromList('Weir House');
    await p.waitForSelector('#modal[open]');
    await p.keyboard.press('Escape');
    await closed(p);
    // The markers from before the move linger for a frame or two, so wait for the one in view.
    await p.waitForFunction(() => {
      const inView = [...document.querySelectorAll('.cluster')].filter((c) => {
        const r = c.getBoundingClientRect();
        return r.left > 364 && r.right < innerWidth && r.top > 0 && r.bottom < innerHeight;
      });
      if (inView.length !== 1 || inView[0].textContent !== '3') return false;
      inView[0].click();
      return true;
    });
    await p.waitForSelector('.chooser');
    assert.equal((await p.$$('.chooser li')).length, 3);
    await p.shot('chooser');
    await p.click('.chooser button');
    await p.waitForSelector('#modal .price');
    await p.keyboard.press('Escape');
    await closed(p);
    // A home with almost nothing filled in, and one with no location.
    for (const [words, expected] of [['Aviation Way', /No room details given/], ['Address on request', /isn’t on the map/]]) {
      await openFromList(words);
      await p.waitForFunction((w) => document.querySelector('#modal').open && document.querySelector('#modal-title').textContent.includes(w), {}, words);
      assert.match(await text(p, '#modal'), expected);
      assert.doesNotMatch(await text(p, '#modal'), /null|undefined|NaN/);
      await p.keyboard.press('Escape');
      await closed(p);
    }
    return p;
  },

  async mobile() {
    const p = await page({ width: 390, height: 844, mobile: true });
    await p.waitForSelector('.marker');
    await settle(2500);
    await p.shot('mobile');
    await p.click('#toggle');
    assert.ok(await p.$eval('#filters', (n) => n.checkVisibility()));
    await settle(200);
    await p.shot('mobile-list');
    await p.click('#results button');
    await p.waitForSelector('#modal[open]');
    await settle(1500);
    const box = await p.$eval('#modal', (n) => {
      const r = n.getBoundingClientRect();
      return [r.left, r.right, r.bottom].map(Math.round);
    });
    assert.deepEqual(box, [0, 390, 844], 'bottom sheet fills the width at the bottom');
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
    await p.shot('mobile-modal');
    return p;
  },

  async untrustedText() {
    const nasty = {
      ...data.listings[0], id: 'x', displayAddress: '<img src=x onerror="window.hacked=1">',
      summary: '<script>window.hacked=1</script>', sourceUrl: 'javascript:window.hacked=1',
    };
    const p = await page({
      reduced: true,
      setup: async (pg) => {
        await pg.setRequestInterception(true);
        pg.on('request', (r) => (r.url().endsWith('/listings.json')
          ? r.respond({ contentType: 'application/json', body: JSON.stringify({ ...data, listings: [nasty] }) })
          : r.continue()));
      },
    });
    await p.click('#results button');
    await p.waitForSelector('#modal[open]');
    assert.equal(await text(p, '#modal-title'), nasty.displayAddress);
    assert.equal(await p.$('#modal .cta'), null);
    assert.equal(await p.evaluate(() => window.hacked), undefined);
    return p;
  },

  async noWebGL() {
    const p = await page({ setup: (pg) => pg.evaluateOnNewDocument(() => { HTMLCanvasElement.prototype.getContext = () => null; }) });
    await p.waitForSelector('.map-error');
    await p.click('#results button');
    await p.waitForSelector('#modal[open]');
    p.problems = []; // The map failing is the point here.
    return p;
  },
};

let failed = 0;
const only = process.argv[2];
await Promise.all(Object.entries(scenarios).filter(([name]) => !only || name === only).map(async ([name, run]) => {
  const began = Date.now();
  try {
    const p = await run();
    assert.deepEqual(p.problems, [], 'console errors');
    console.log(`ok    ${name} (${((Date.now() - began) / 1000).toFixed(1)}s)`);
  } catch (error) {
    failed++;
    console.log(`FAIL  ${name}: ${error.stack}`);
  }
}));
await browser.close();
await server?.close();
process.exit(failed ? 1 : 0);
