// Torki's workshop: every challenge is opened, a near miss must not win (and says why), the winning build must.
const { chromium } = require('playwright');
const path = require('path');
const out = path.join(__dirname, 'shots');
const { WIN, NEAR, STEPS } = require('./workshop-answers.json');
const size = (process.env.SIZE || '900x1000').split('x').map(Number);
const tag = process.env.TAG || 'shop';
const b = (id, x, y, z, w, d) => ({ id, x, y, z: z * 3, w, d, color: 'red' });
// Relay rescues: a plan that leaves someone behind, then one that wins (the same ones tests/missions.test.ts proves).
const RELAY = {
  'relay-pond': { near: [b('a', 4, 6, 0, 2, 2)], win: [b('a', 4, 6, 0, 4, 2)] },
  'relay-ledge': { near: [b('a', 3, 6, 1, 2, 2)], win: [b('a', 3, 6, 1, 4, 2)] },
  'relay-three': { near: [b('a', 5, 5, 0, 4, 2)], win: [b('a', 5, 5, 0, 4, 2), b('d', 3, 1, 1, 1, 2)] },
};
const only = process.env.ONLY ? process.env.ONLY.split(',') : [...Object.keys(WIN), ...Object.keys(STEPS), ...Object.keys(RELAY)];
const WHY = { 'bg-tall': true, 'bg-three': true, 'st-wall': true, 'st-long': true, 'st-crane': true, 'mc-even': true, 'mc-far': true, 'mc-mixed': true, 'ev-wall': true, 'ev-crane': true };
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
    if (STEPS[id]) {
      // Write the steps: a wrong order is refused with a kind word, the right order wins.
      await page.waitForSelector('[data-testid="shop-built"]'); await page.waitForTimeout(500);
      const slip = STEPS[id].slip;
      for (const i of slip.slice(0, -1)) await tap(`shop-step-${i}`);
      await tap(`shop-step-${slip[slip.length - 1]}`);
      if (!(await vis('shop-why').count())) errors.push(id + ': a wrong step was not refused');
      if (id === 'ws-gate') await page.screenshot({ path: path.join(out, `${tag}-${id}-slip.png`), fullPage: true });
      await tap('shop-again');
      for (const i of STEPS[id].win) await tap(`shop-step-${i}`);
      if (!(await vis('shop-done').count())) errors.push(id + ': the right order did not win');
      else console.log(id, 'won');
      if (id === 'ws-table') await page.screenshot({ path: path.join(out, `${tag}-${id}-won.png`), fullPage: true });
      await tap('shop-leave');
      await page.waitForSelector('[data-testid="shop-bp-step"]');
      continue;
    }
    if (RELAY[id]) {
      await page.waitForSelector('[data-testid="b3d-canvas"]'); await page.waitForTimeout(1200);
      await page.screenshot({ path: path.join(out, `${tag}-${id}-start.png`) });
      await page.evaluate((list) => globalThis.__torkiBuild(list), RELAY[id].near);
      await tap('mission-go');
      await page.waitForTimeout(14000);
      if (await vis('mission-done').count()) errors.push(id + ': the near plan won');
      if (await vis('mission-retry').count()) errors.push(id + ': a careful friend was bumped');
      await page.screenshot({ path: path.join(out, `${tag}-${id}-near.png`) });
      await page.evaluate((list) => globalThis.__torkiBuild(list), RELAY[id].win);
      await page.waitForSelector('[data-testid="mission-done"]:visible', { timeout: 40000 }).then(() => console.log(id, 'won'), () => errors.push(id + ': the plan did not win'));
      await page.screenshot({ path: path.join(out, `${tag}-${id}-won.png`) });
      await tap('mission-leave');
      await page.waitForSelector('[data-testid="shop-bp-step"]');
      continue;
    }
    await page.waitForSelector('[data-testid="b3d-canvas"]'); await page.waitForTimeout(900);
    if (id.startsWith('bp-') && !(await vis('shop-views').count())) errors.push(id + ': the three pictures are missing');
    if (id.startsWith('mm-') && !(await vis('shop-model').count())) errors.push(id + ': the model to remember is not shown');
    await put(NEAR[id]);
    if (await vis('shop-done').count()) errors.push(id + ': the near miss won');
    if (WHY[id] && !(await vis('shop-why').count())) errors.push(id + ': no word about what is missing');
    if (id.startsWith('mc-') && !(await vis('shop-leans-left').count())) errors.push(id + ': the little see-saw does not lean left');
    if (id === 'bp-corner' || id === 'st-crane' || id === 'mm-eight' || id === 'mc-far') await page.screenshot({ path: path.join(out, `${tag}-${id}-near.png`) });
    await put(WIN[id]);
    if (!(await vis('shop-done').count())) errors.push(id + ': the winning build did not win');
    else console.log(id, 'won');
    if (id === 'bp-gate' || id === 'pt-steps' || id === 'mc-mixed') await page.screenshot({ path: path.join(out, `${tag}-${id}-won.png`) });
    await tap('shop-leave');
    await page.waitForSelector('[data-testid="shop-bp-step"]');
  }
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  if (wide) errors.push('the page is wider than the screen');
  await page.screenshot({ path: path.join(out, `${tag}-hub-done.png`), fullPage: true });
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
