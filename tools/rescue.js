// Plays the three Rescue Town scenes in headless Chrome, finishing each build the way a child's last brick would.
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const path = require('path');
const out = process.env.OUT || path.join(__dirname, 'shots');
const base = process.env.BASE || 'http://localhost:4173';
const size = (process.env.SIZE || '1180x820').split('x').map(Number);
const tag = process.env.TAG || '';
const B = (id, x, y, z, w, d, color) => ({ id, x, y, z: z * 3, w, d, color });
const builds = {
  fire: [B('a', 3, 9, 1, 2, 2, 'yellow')],
  truck: [B('a', 6, 5, 1, 4, 2, 'red'), B('b', 6, 5, 2, 2, 2, 'white'), B('c', 8, 5, 2, 2, 2, 'red'), B('d', 6, 5, 3, 1, 2, 'blue')],
  crossing: [B('a', 9, 1, 1, 2, 4, 'red')],
};
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const shot = async (name) => { await page.screenshot({ path: path.join(out, `${tag}rescue-${name}.png`) }); };
  await page.goto(base);
  await page.waitForSelector('[data-testid="map-adventures"]', { timeout: 20000 }); await page.locator('[data-testid="map-adventures"]:visible').first().click(); await page.waitForSelector('[data-testid="story-fire"]', { timeout: 20000 });
  await page.waitForTimeout(600); await shot('00-map');
  await page.locator('[data-testid="story-fire"]:visible').first().click();
  for (const id of ['fire', 'truck', 'crossing']) {
    await page.waitForSelector('[data-testid="b3d-canvas"]');
    await page.waitForTimeout(1500);
    await page.locator('[data-testid="b3d-canvas"]').scrollIntoViewIfNeeded();
    await shot(`${id}-1-start`);
    if (id === 'truck') { await page.evaluate((b) => globalThis.__torkiBuild(b), builds.truck.slice(0, 3)); await page.waitForTimeout(300); await shot('truck-1b-partial'); }
    await page.evaluate((b) => globalThis.__torkiBuild(b), builds[id]);
    await page.waitForTimeout(1500); await shot(`${id}-2-helper`);
    await page.waitForTimeout(2200); await shot(`${id}-3-cleared`);
    await page.waitForSelector('[data-testid="story-done"]:visible', { timeout: 20000 });
    await page.waitForTimeout(400); await shot(`${id}-4-done`);
    if (id !== 'crossing') await page.locator('[data-testid="story-next"]:visible').first().click();
  }
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
