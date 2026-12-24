// Plays the three Jungle scenes in headless Chrome, finishing each build the way a child's last brick would.
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const path = require('path');
const out = process.env.OUT || path.join(__dirname, 'shots');
const base = process.env.BASE || 'http://localhost:4173';
const size = (process.env.SIZE || '1180x820').split('x').map(Number);
const tag = process.env.TAG || '';
const B = (id, x, y, z, w, d, color) => ({ id, x, y, z: z * 3, w, d, color });
const builds = {
  boulder: [B('a', 9, 1, 1, 2, 4, 'red')],
  vine: [B('a', 5, 6, 0, 2, 2, 'yellow')],
  falls: [B('a', 5, 6, 1, 4, 2, 'red')],
};
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const shot = async (name) => { await page.screenshot({ path: path.join(out, `${tag}jungle-${name}.png`) }); };
  await page.goto(base);
  await page.waitForSelector('[data-testid="map-adventures"]', { timeout: 20000 }); await page.locator('[data-testid="map-adventures"]:visible').first().click(); await page.waitForSelector('[data-testid="story-boulder"]', { timeout: 20000 });
  await page.waitForTimeout(600); await shot('00-map');
  await page.locator('[data-testid="story-boulder"]:visible').first().click();
  for (const id of ['boulder', 'vine', 'falls']) {
    await page.waitForSelector('[data-testid="b3d-canvas"]');
    await page.waitForTimeout(1500);
    await page.locator('[data-testid="b3d-canvas"]').scrollIntoViewIfNeeded();
    await shot(`${id}-1-start`);
    await page.evaluate((b) => globalThis.__torkiBuild(b), builds[id]);
    await page.waitForTimeout(1500); await shot(`${id}-2-helper`);
    await page.waitForTimeout(2200); await shot(`${id}-3-cleared`);
    await page.waitForSelector('[data-testid="story-done"]:visible', { timeout: 20000 });
    await page.waitForTimeout(400); await shot(`${id}-4-done`);
    if (id !== 'falls') await page.locator('[data-testid="story-next"]:visible').first().click();
  }
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
