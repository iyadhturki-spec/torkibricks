// Plays the step-by-step builds of "Build with Torki": every piece in its place, back once, to the end.
// ONLY=cake,castle  APP_LANG=ar  SIZE=390x844  BASE=http://localhost:4173  OUT=dir
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const path = require('path');
const out = process.env.OUT || path.join(__dirname, 'shots');
const base = process.env.BASE || 'http://localhost:4173';
const lang = process.env.APP_LANG || 'en';
const ids = (process.env.ONLY || 'cake,house,train').split(',');
const [width, height] = (process.env.SIZE || '390x844').split('x').map(Number);
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errors = [];
  await Promise.all(
    ids.map(async (id) => {
      const context = await browser.newContext({ viewport: { width, height }, locale: lang === 'ar' ? 'ar-SA' : 'en-US', hasTouch: true });
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(`${id}: ${e.message}`));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(`${id}: ${m.text()}`); });
      const vis = (t) => page.locator(`[data-testid="${t}"]:visible`).first();
      await page.goto(`${base}/build/${id}`);
      await page.waitForSelector('[data-testid="b3d-canvas"]', { timeout: 30000 });
      await page.waitForTimeout(1500);
      let pieces = 0;
      let undone = false;
      for (let guard = 0; guard < 200 && !(await vis('guide-done').count()); guard++) {
        await page.evaluate(() => globalThis.__torkiPut && globalThis.__torkiPut());
        pieces++;
        if (pieces === 2 && !undone) { undone = true; await vis('guide-back').click(); pieces--; }
        await page.waitForTimeout(120);
        if (pieces === 6) await page.screenshot({ path: path.join(out, `build-${lang}-${id}-half.png`) });
      }
      if (!(await vis('guide-done').count())) errors.push(`${id}: never finished`);
      await page.waitForTimeout(1200);
      await page.screenshot({ path: path.join(out, `build-${lang}-${id}-done.png`) });
      const stars = await page.evaluate(() => JSON.parse(localStorage.getItem('torkibricks:game.v1') || '{}').stars || {});
      if (!stars[`build-${id}`]) errors.push(`${id}: the win was not saved`);
      console.log(id, 'built with', pieces, 'pieces');
      await context.close();
    }),
  );
  console.log(errors.length ? errors.join('\n') : 'all builds work');
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
