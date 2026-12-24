// Walks the main screens at phone size (or SIZE=WxH) and takes pictures, to check that everything fits.
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const path = require('path');
const gate = require('./gate');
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
  let n = 0;
  const shot = async (name) => {
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(out, `phone-${lang}-${String(++n).padStart(2, '0')}-${name}.png`) });
    // Anything wider than the screen means sideways scrolling: report it.
    const wide = await page.evaluate(() => Math.max(...[...document.querySelectorAll('*')].map((e) => e.getBoundingClientRect().right)) - innerWidth);
    if (wide > 2) errors.push(`${name}: content is ${Math.round(wide)}px wider than the screen`);
  };
  const back = async () => { await vis('header-back').click(); await page.waitForTimeout(300); };
  await page.goto(base);
  await page.waitForSelector('[data-testid="map-islands"]', { timeout: 20000 });
  if (lang === 'ar') await vis('map-language').click();
  await shot('map-top');
  await vis('map-stickers').scrollIntoViewIfNeeded(); await shot('map-bottom');
  await vis('map-islands').click(); await shot('islands');
  await vis('island-desert').click(); await shot('island');
  await vis('level-1').click(); await page.waitForSelector('[data-testid="option-right"]:visible'); await shot('count');
  await vis('play-close').click();
  await back(); await back();
  await vis('map-grownups').click(); await gate(page); await shot('skills');
  for (const id of ['practice-topview-3', 'practice-mirror-3', 'practice-where-3', 'practice-rotate-2', 'practice-half-2', 'practice-word-3']) {
    await vis(id).click(); await page.waitForSelector('[data-testid="option-right"]:visible'); await shot(id);
    await vis('play-close').click(); await page.waitForSelector('[data-testid="skills-report"]:visible');
  }
  await vis('skills-report').click(); await shot('report'); await back(); await back();
  await vis('map-real').click(); await shot('real-menu');
  await vis('real-robot').click(); await shot('real-parts');
  await vis('real-start').click(); await shot('real-step'); await back(); await back();
  await vis('map-stickers').click(); await shot('stickers'); await back();
  await vis('map-islands').click(); await vis('island-space').click(); await vis('level-1').click();
  await page.waitForSelector('[data-testid="b3d-canvas"]'); await page.waitForTimeout(2500); await shot('copy-3d');
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await shot('copy-3d-bottom');
  await vis('play-close').click(); await back(); await back();
  await vis('map-adventures').click(); await vis('story-river').click(); await page.waitForSelector('[data-testid="b3d-canvas"]'); await page.waitForTimeout(2500); await shot('story');
  console.log(errors.length ? errors.join('\n') : 'no problems');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
