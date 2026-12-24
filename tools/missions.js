// Plays every rescue mission in the browser: first lets one go wrong (a bump), then wins each with a known answer.
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const path = require('path');
const out = process.env.OUT || path.join(__dirname, 'shots');
const base = process.env.BASE || 'http://localhost:4173';
const lang = process.env.APP_LANG || 'en';
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const size = (process.env.SIZE || '900x1000').split('x').map(Number);
const b = (id, x, y, z, w, d, color = 'red') => ({ id, x, y, z: z * 3, w, d, color });
const SOLUTIONS = {
  duckling: [b('a', 5, 6, 0, 2, 2)],
  boulder: [b('a', 4, 5, 0, 2, 2)],
  gems: [b('a', 9, 3, 1, 2, 2, 'blue'), b('b', 3, 2, 0, 2, 2, 'blue')],
  crates: [b('crate1', 5, 3, 0, 2, 2, 'orange'), b('crate2', 3, 5, 1, 2, 2, 'yellow')],
  road: [b('a', 5, 4, 1, 2, 4)],
  twins: [b('a', 8, 1, 0, 2, 2), b('b', 4, 1, 0, 2, 2)],
  rapids: [b('a', 8, 5, 0, 2, 2), b('b', 3, 5, 0, 2, 2)],
};
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const vis = (id) => page.locator(`[data-testid="${id}"]:visible`).first();
  const shot = (name) => page.screenshot({ path: path.join(out, `mission-${lang}-${name}.png`) });
  await page.goto(base);
  await page.waitForSelector('[data-testid="map-adventures"]', { timeout: 20000 });
  if (lang === 'ar') await vis('map-language').click();
  await vis('map-adventures').click(); await vis('mission-duckling').waitFor();
  await vis('mission-duckling').scrollIntoViewIfNeeded(); await page.waitForTimeout(400); await shot('map');

  // A mission left alone: the rocks catch the monkey, the game says so kindly, and trying again works.
  if (!only.length) {
    await page.goto(`${base}/mission/boulder`);
    await page.waitForSelector('[data-testid="b3d-canvas"]'); await page.waitForTimeout(5500); await shot('boulder-running');
    await page.waitForSelector('[data-testid="mission-retry"]:visible', { timeout: 20000 }); await shot('boulder-bump');
    await page.evaluate((bricks) => globalThis.__torkiBuild(bricks), SOLUTIONS.boulder);
    await vis('mission-retry').click();
    await page.waitForSelector('[data-testid="mission-done"]:visible', { timeout: 40000 }); await shot('boulder-won-after-bump');
  }
  for (const [id, bricks] of Object.entries(SOLUTIONS)) {
    if (only.length && !only.includes(id)) continue;
    await page.goto(`${base}/mission/${id}`);
    await page.waitForSelector('[data-testid="b3d-canvas"]'); await page.waitForTimeout(1200);
    await shot(`${id}-start`);
    await page.evaluate((list) => globalThis.__torkiBuild(list), bricks);
    if (await vis('mission-go').count()) await vis('mission-go').click();
    await page.waitForTimeout(4200); await shot(`${id}-mid`);
    await page.waitForSelector('[data-testid="mission-done"]:visible', { timeout: 60000 });
    await page.waitForTimeout(300); await shot(`${id}-won`);
    console.log(id, 'won');
  }
  await page.goto(base); await page.waitForSelector('[data-testid="map-adventures"]');
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
