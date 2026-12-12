// Torki's workshop: every challenge is opened, a near miss must not win (and says why), the winning build must.
const { chromium } = require('playwright');
const path = require('path');
const out = path.join(__dirname, 'shots');
const { WIN, NEAR } = require('./workshop-answers.json');
const size = (process.env.SIZE || '900x1000').split('x').map(Number);
const tag = process.env.TAG || 'shop';
const only = process.env.ONLY ? process.env.ONLY.split(',') : Object.keys(WIN);
const WHY = { 'bg-tall': true, 'bg-three': true, 'st-wall': true, 'st-long': true, 'st-crane': true };
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('Content-Security') && errors.push('console: ' + m.text().slice(0, 200)));
  const vis = (id) => page.locator(`[data-testid="${id}"]:visible`).first();
  const tap = async (id) => { await vis(id).scrollIntoViewIfNeeded(); await vis(id).click(); await page.waitForTimeout(250); };
  const put = async (bricks) => { await page.evaluate((list) => { globalThis.__torkiScene.setBricks(list); globalThis.__torkiBuild(list); }, bricks); await page.waitForTimeout(350); };
  await page.goto('http://localhost:4173/');
  await page.waitForSelector('[data-testid="map-workshop"]', { timeout: 20000 });
  if (process.env.APP_LANG === 'ar') await tap('map-language');
  await tap('map-workshop');
  await page.waitForSelector('[data-testid="shop-bp-step"]');
  await page.screenshot({ path: path.join(out, `${tag}-hub.png`), fullPage: true });
  for (const id of only) {
    await tap(`shop-${id}`);
    await page.waitForSelector('[data-testid="b3d-canvas"]'); await page.waitForTimeout(900);
    if (id.startsWith('bp-') && !(await vis('shop-views').count())) errors.push(id + ': the three pictures are missing');
    if (id.startsWith('mm-') && !(await vis('shop-model').count())) errors.push(id + ': the model to remember is not shown');
    await put(NEAR[id]);
    if (await vis('shop-done').count()) errors.push(id + ': the near miss won');
    if (WHY[id] && !(await vis('shop-why').count())) errors.push(id + ': no word about what is missing');
    if (id === 'bp-corner' || id === 'st-crane' || id === 'mm-eight') await page.screenshot({ path: path.join(out, `${tag}-${id}-near.png`) });
    await put(WIN[id]);
    if (!(await vis('shop-done').count())) errors.push(id + ': the winning build did not win');
    else console.log(id, 'won');
    if (id === 'bp-gate' || id === 'pt-steps') await page.screenshot({ path: path.join(out, `${tag}-${id}-won.png`) });
    await tap('shop-leave');
    await page.waitForSelector('[data-testid="shop-bp-step"]');
  }
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  if (wide) errors.push('the page is wider than the screen');
  await page.screenshot({ path: path.join(out, `${tag}-hub-done.png`), fullPage: true });
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
