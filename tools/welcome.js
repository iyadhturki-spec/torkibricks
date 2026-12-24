// Checks the first-time welcome: shown to a new child, starts the first model, gone after the first win.
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const path = require('path');
const out = process.env.OUT || path.join(__dirname, 'shots');
const base = process.env.BASE || 'http://localhost:4173';
const lang = process.env.APP_LANG || 'en';
const size = (process.env.SIZE || '390x844').split('x').map(Number);
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] }, hasTouch: true, isMobile: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const vis = (id) => page.locator(`[data-testid="${id}"]:visible`).first();
  await page.goto(base);
  await page.waitForSelector('[data-testid="welcome"]', { timeout: 20000 });
  if (lang === 'ar') await vis('map-language').click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(out, `welcome-${lang}.png`) });
  const wide = await page.evaluate(() => Math.max(...[...document.querySelectorAll('*')].map((e) => e.getBoundingClientRect().right)) - innerWidth);
  if (wide > 2) errors.push(`welcome is ${Math.round(wide)}px wider than the screen`);
  await vis('welcome-hear').click();
  await vis('welcome-start').click();
  await page.waitForSelector('[data-testid="b3d-canvas"]', { timeout: 20000 });
  await vis('guide-close').click();
  await page.waitForSelector('[data-testid="welcome"]:visible');
  // Win one counting game: the welcome should not come back.
  await vis('map-islands').click(); await vis('island-desert').click(); await vis('level-1').click();
  await page.waitForSelector('[data-testid="option-right"]:visible');
  for (let guard = 0; guard < 40 && !(await vis('win-title').count()); guard++) {
    const right = vis('option-right');
    if (await right.count()) await right.click().catch(() => {});
    await page.waitForTimeout(400);
  }
  await page.waitForSelector('[data-testid="win-title"]:visible', { timeout: 8000 });
  await page.goto(base);
  await page.waitForSelector('[data-testid="map-islands"]');
  await page.waitForTimeout(800);
  if (await page.locator('[data-testid="welcome"]:visible').count()) errors.push('welcome still shows after a win');
  console.log(errors.length ? errors.join('\n') : 'welcome works');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
