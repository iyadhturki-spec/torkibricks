// The ground tools, calling friends, night and the photo button, in a fresh world with empty ground.
const { chromium } = require('playwright');
const path = require('path');
const out = path.join(__dirname, 'shots');
const size = (process.env.SIZE || '900x1000').split('x').map(Number);
const tag = process.env.TAG || 'ground';
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] }, acceptDownloads: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('Content-Security') && errors.push('console: ' + m.text().slice(0, 200)));
  const tap = async (id) => { const el = page.locator(`[data-testid="${id}"]:visible`).first(); await el.scrollIntoViewIfNeeded(); await el.click(); await page.waitForTimeout(250); };
  const at = async (x, y, layer = 0) => {
    await page.locator('[data-testid="b3d-canvas"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(100);
    const p = await page.evaluate(([x, y, l]) => globalThis.__torkiScene.toScreen(x, y, l), [x, y, layer]);
    await page.mouse.click(p.x, p.y); await page.waitForTimeout(350);
    return p;
  };
  const read = (name) => page.evaluate((n) => JSON.parse(localStorage.getItem('torkibricks:world.v3.meadow' + n) || 'null'), name);
  const open = async () => {
    await page.goto('http://localhost:4173/');
    await page.waitForSelector('[data-testid="map-free"]', { timeout: 20000 });
    if (process.env.APP_LANG === 'ar' && !(await page.evaluate(() => document.body.innerText.includes('عوالمي')))) await tap('map-language');
    await tap('map-free'); await tap('world-meadow');
    await page.waitForSelector('[data-testid="b3d-canvas"]'); await page.waitForTimeout(2000);
  };
  await open();
  await tap('b3d-extra-ground');
  // A road, by a touch and by a dragged finger.
  await tap('b3d-option-road');
  await at(14.5, 18.5);
  let g = await read('.ground');
  if (!g || Object.values(g.paint).filter((k) => k === 'road').length !== 4) errors.push('one touch should paint four studs of road: ' + JSON.stringify(g));
  const a = await page.evaluate(() => globalThis.__torkiScene.toScreen(12.5, 20.5, 0));
  const b = await page.evaluate(() => globalThis.__torkiScene.toScreen(20.5, 20.5, 0));
  await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 14 }); await page.mouse.up(); await page.waitForTimeout(300);
  g = await read('.ground');
  const road = Object.values(g.paint).filter((k) => k === 'road').length;
  console.log('road studs', road);
  if (road < 16) errors.push('a dragged finger should paint a strip of road');
  // A pond, and a hill three bricks high.
  await tap('b3d-option-water'); await at(18.5, 14.5);
  await tap('b3d-option-raise'); await at(13.5, 13.5); await at(13.5, 13.5, 3); await at(13.5, 13.5, 6);
  g = await read('.ground');
  console.log('water studs', Object.values(g.paint).filter((k) => k === 'water').length, '| hill', JSON.stringify(g.high));
  if (g.high['13,13'] !== 3) errors.push('the hill should be 3 bricks high');
  if (Object.values(g.paint).filter((k) => k === 'water').length !== 4) errors.push('the pond should be four studs');
  // A brick on top of the hill, then the ground under it cannot be lowered.
  await tap('b3d-add'); await tap('b3d-size-1x1'); await at(13.5, 13.5, 9);
  const bricks = await read('');
  console.log('brick on the hill', JSON.stringify(bricks.at(-1)));
  if (bricks.length !== 1 || bricks[0].z !== 9 || bricks[0].x !== 13) errors.push('a brick should stand on top of the hill');
  await tap('b3d-extra-ground'); await tap('b3d-option-lower'); await at(13.5, 13.5, 12);
  if ((await read('.ground')).high['13,13'] !== 3) errors.push('the hill under a brick must stay');
  // No brick can be put in the pond's place by mistake? It can: bricks stand in water. Friends are called instead.
  await tap('b3d-extra-friends'); await at(22.5, 22.5);
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(out, `${tag}-day.png`) });
  // Night, and a picture.
  await tap('world-night'); await page.waitForTimeout(500);
  if ((await page.evaluate(() => localStorage.getItem('torkibricks:world.v3.meadow.night'))) !== '1') errors.push('night was not remembered');
  await page.locator('[data-testid="b3d-canvas"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(out, `${tag}-night.png`) });
  const [file] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }).catch(() => null), tap('b3d-photo')]);
  console.log('photo', file ? file.suggestedFilename() : 'none');
  if (!file || file.suggestedFilename() !== 'my-meadow.png') errors.push('the photo was not saved');
  // Open again: the same ground, the same brick, still night.
  const before = JSON.stringify([await read(''), await read('.ground')]);
  await open();
  if (JSON.stringify([await read(''), await read('.ground')]) !== before) errors.push('the world changed after a reload');
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  if (wide) errors.push('the page is wider than the screen');
  await page.locator('[data-testid="b3d-extra-ground"]').scrollIntoViewIfNeeded();
  await tap('b3d-extra-ground');
  await page.screenshot({ path: path.join(out, `${tag}-again.png`) });
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
