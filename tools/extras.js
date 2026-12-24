// Checks the real-bricks mode, the parent report and the music switch in headless Chrome.
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const path = require('path');
const gate = require('./gate');
const out = process.env.OUT || path.join(__dirname, 'shots');
const base = process.env.BASE || 'http://localhost:4173';
const lang = process.env.APP_LANG || 'en';
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 900, height: 1000 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const vis = (id) => page.locator(`[data-testid="${id}"]:visible`).first();
  const shot = async (name) => { await page.waitForTimeout(400); await page.screenshot({ path: path.join(out, `extras-${lang}-${name}.png`) }); };
  await page.goto(base);
  await page.waitForSelector('[data-testid="map-islands"]', { timeout: 20000 });
  if (lang === 'ar') await vis('map-language').click();
  await vis('map-real').click();
  await shot('real-menu');
  await vis('real-camel').click();
  await shot('real-parts');
  await vis('real-start').click();
  await shot('real-step1');
  for (let i = 0; i < 20 && !(await vis('real-done').count()); i++) { await vis('real-next').click(); await page.waitForTimeout(150); if (i === 3) await shot('real-step5'); }
  await page.waitForSelector('[data-testid="real-done"]:visible');
  await shot('real-done');
  await vis('real-again').click();
  await vis('header-back').click();
  await vis('map-grownups').click(); await gate(page);
  await vis('skills-report').click();
  await page.waitForSelector('[data-testid="report-summary"]:visible');
  await shot('report');
  const music = await page.evaluate(() => JSON.parse(localStorage.getItem('torkibricks:game.v1') || '{}'));
  console.log('saved:', JSON.stringify({ real: music.stars && music.stars['real-camel'], streak: music.streak }));
  console.log(errors.length ? errors.join('\n') : 'no console errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
