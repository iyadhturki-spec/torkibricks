// Plays the three story scenes by hand in headless Chrome.
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const path = require('path');
const out = process.env.OUT || path.join(__dirname, 'shots');
const base = process.env.BASE || 'http://localhost:4173';
const size = (process.env.SIZE || '1180x820').split('x').map(Number);
const tag = process.env.TAG || '';

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const shot = async (name) => { await page.waitForTimeout(500); await page.screenshot({ path: path.join(out, `${tag}story-${name}.png`) }); };
  const tap = async (id) => { await page.locator(`[data-testid="${id}"]:visible`).first().click(); };
  const place = async (x, y, layer) => {
    await page.locator('[data-testid="b3d-canvas"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(100);
    const p = await page.evaluate(([x, y, l]) => globalThis.__torkiScene.toScreen(x, y, l * 3), [x, y, layer]);
    await page.mouse.click(p.x, p.y); await page.waitForTimeout(200);
  };
  const scenes = [
    ['river', [['2x4', 6, 6, 1]]],
    ['cliff', [['2x4', 7, 6, 0], ['2x2', 6, 6, 1]]],
    ['hill', [['2x4', 7, 6, 1], ['2x2', 4, 6, 1]]],
  ];
  await page.goto(base);
  await page.waitForSelector('[data-testid="map-adventures"]', { timeout: 20000 }); await page.locator('[data-testid="map-adventures"]:visible').first().click(); await page.waitForSelector('[data-testid="story-river"]', { timeout: 20000 });
  await shot('00-map');
  await tap('story-river');
  for (const [id, steps] of scenes) {
    await page.waitForSelector('[data-testid="b3d-canvas"]');
    await page.waitForTimeout(1200);
    await shot(`${id}-1-start`);
    for (const [s, x, y, l] of steps) { await tap(`b3d-size-${s}`); await place(x, y, l); }
    await shot(`${id}-2-built`);
    await page.waitForSelector('[data-testid="story-done"]:visible', { timeout: 15000 });
    await shot(`${id}-3-done`);
    if (id !== 'hill') await tap('story-next');
  }
  console.log(errors.length ? errors.join('\n') : 'no console errors');
  await browser.close();
})().catch((e) => { console.error(String(e).slice(0, 600)); process.exit(1); });
