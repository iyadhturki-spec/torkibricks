// Opens every choice game at every step as a practice level, takes a picture of the first
// question, then wins it by tapping the right answers. Checks the sticker book and skills page.
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const path = require('path');
const gate = require('./gate');
const out = process.env.OUT || path.join(__dirname, 'shots');
const base = process.env.BASE || 'http://localhost:4173';
const lang = process.env.APP_LANG || 'en';
const size = (process.env.SIZE || '900x900').split('x').map(Number);
const kinds = (process.env.KINDS || 'takeaway,times,half,measure,shape,rotate,mirror,topview,missing,where,order,recall,word').split(',');

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const vis = (id) => page.locator(`[data-testid="${id}"]:visible`).first();
  await page.goto(base);
  await page.waitForSelector('[data-testid="map-islands"]', { timeout: 20000 });
  if (lang === 'ar') await vis('map-language').click();
  for (const kind of kinds) {
    for (const tier of [1, 2, 3]) {
      await vis('map-grownups').click(); await gate(page);
      await vis(`practice-${kind}-${tier}`).click();
      await page.waitForSelector('[data-testid="option-right"]:visible');
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(out, `school-${lang}-${kind}-${tier}.png`) });
      const q = await vis('question').innerText();
      if (q.includes('game.') || q.includes('{{')) errors.push(`untranslated: ${kind} ${tier}: ${q}`);
      for (let guard = 0; guard < 40 && !(await vis('win-title').count()); guard++) {
        const right = vis('option-right');
        if (await right.count()) await right.click({ timeout: 2000 }).catch(() => {});
        await page.waitForTimeout(450);
      }
      await page.waitForSelector('[data-testid="win-title"]:visible', { timeout: 8000 });
      if (kind === kinds[0] && tier === 1) await page.screenshot({ path: path.join(out, `school-${lang}-win.png`) });
      await vis('win-leave').click();
      await vis('header-back').click().catch(() => {});
      await page.waitForSelector('[data-testid="map-grownups"]:visible');
    }
  }
  await vis('map-grownups').click(); await gate(page);
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(out, `school-${lang}-skills.png`), fullPage: true });
  await vis('header-back').click();
  await vis('map-stickers').click();
  await page.waitForSelector('[data-testid="sticker-count"]:visible');
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(out, `school-${lang}-stickers.png`), fullPage: true });
  await vis('header-back').click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(out, `school-${lang}-map.png`), fullPage: true });
  console.log(errors.length ? errors.join('\n') : 'no console errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
