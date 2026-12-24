// Plays the Brick Islands game in headless Chrome and takes screenshots.
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const path = require('path');
const gate = require('./gate');
const out = process.env.OUT || path.join(__dirname, 'shots');
const base = process.env.BASE || 'http://localhost:4173';
const lang = process.env.APP_LANG || 'en';
const size = (process.env.SIZE || '1180x820').split('x').map(Number);
const tag = process.env.TAG || '';
const levels = Number(process.env.LEVELS || 12);
const island = process.env.ISLAND || 'space';

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const shot = async (name) => { await page.waitForTimeout(400); await page.screenshot({ path: path.join(out, `${tag}${island}-${lang}-${name}.png`) }); };
  const vis = (id) => page.locator(`[data-testid="${id}"]:visible`).first();
  const tap = async (id) => { await vis(id).click(); };

  await page.goto(base);
  await page.waitForSelector('[data-testid="map-islands"]', { timeout: 20000 });
  if (lang === 'ar') { await tap('map-language'); }
  await shot('00-map');
  await tap('map-islands'); await tap(`island-${island}`);
  await page.waitForSelector('[data-testid="level-1"]:visible');
  await shot('01-island');
  await tap('level-1');
  for (let n = 1; n <= levels; n++) {
    await page.waitForTimeout(500);
    let first = true;
    for (let guard = 0; guard < 80; guard++) {
      if (await vis('win-title').count()) break;
      if (await vis('b3d-canvas').count()) {
        if (first) { await page.waitForTimeout(6000); await shot(`L${String(n).padStart(2, '0')}-play`); first = false; }
        await page.evaluate(() => globalThis.__torkiSolve && globalThis.__torkiSolve());
        await page.waitForTimeout(1200);
        continue;
      }
      const right = vis('option-right');
      if (await right.count()) {
        if (first) { await shot(`L${String(n).padStart(2, '0')}-play`); first = false; if (n === 1) { const w = vis('brick-wrong'); if (await w.count()) await w.click(); } }
        await right.click({ timeout: 3000 }).catch(() => {});
      }
      await page.waitForTimeout(guard === 0 ? 900 : 350);
    }
    await page.waitForSelector('[data-testid="win-title"]:visible', { timeout: 15000 });
    if (n === 1 || n === 3 || n === levels) await shot(`L${String(n).padStart(2, '0')}-win`);
    if (n < levels) await tap('win-next'); else await tap('win-leave');
  }
  await page.waitForSelector('[data-testid="level-1"]:visible');
  await shot('20-island-done');
  await tap('header-back'); await page.waitForTimeout(400); await tap('header-back');
  await page.waitForSelector('[data-testid="weekly-play"]:visible');
  await shot('21-map-after');
  await tap('map-grownups'); await gate(page);
  await shot('22-skills');
  console.log(errors.length ? errors.join('\n') : 'no console errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
