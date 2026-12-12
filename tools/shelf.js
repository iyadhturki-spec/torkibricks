// The shelf: keep a copy of a build in one world, stamp it there and in another world, remove it.
const { chromium } = require('playwright');
const path = require('path');
const out = path.join(__dirname, 'shots');
const size = (process.env.SIZE || '900x1000').split('x').map(Number);
const tag = process.env.TAG || 'shelf';
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('Content-Security') && errors.push('console: ' + m.text().slice(0, 200)));
  const tap = async (id) => { const el = page.locator(`[data-testid="${id}"]:visible`).first(); await el.scrollIntoViewIfNeeded(); await el.click(); await page.waitForTimeout(250); };
  const at = async (x, y, layer = 0) => {
    await page.locator('[data-testid="b3d-canvas"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(100);
    const p = await page.evaluate(([x, y, l]) => globalThis.__torkiScene.toScreen(x, y, l), [x, y, layer]);
    await page.mouse.click(p.x, p.y); await page.waitForTimeout(350);
  };
  const read = (key) => page.evaluate((k) => JSON.parse(localStorage.getItem('torkibricks:' + k) || 'null'), key);
  const open = async (land) => {
    await page.goto('http://localhost:4173/');
    await page.waitForSelector('[data-testid="map-free"]', { timeout: 20000 });
    if (process.env.APP_LANG === 'ar' && !(await page.evaluate(() => document.body.innerText.includes('عوالمي')))) await tap('map-language');
    await tap('map-free'); await tap('world-' + land);
    await page.waitForSelector('[data-testid="b3d-canvas"]'); await page.waitForTimeout(2000);
  };
  await open('town');
  // A little build: a long brick, a brick and a tile on it. And one brick that only stands beside.
  await tap('b3d-size-2x4'); await at(15, 22);
  await tap('b3d-size-2x2'); await at(14.5, 22, 3);
  await tap('b3d-size-2x2'); await at(19, 22);
  let town = await read('world.v3.town');
  console.log('built', town.map((b) => `${b.w}x${b.d}@${b.x},${b.y},z${b.z}`).join(' '));
  if (town.length !== 3 || town[1].z !== 3) errors.push('the little build did not go up as planned');
  // Keep a copy: touch the top brick in Move.
  await tap('b3d-move'); await at(14.5, 22, 6);
  await tap('b3d-keep');
  let shelf = await read('shelf.v1');
  console.log('shelf', JSON.stringify(shelf));
  if (!shelf || shelf.length !== 1 || shelf[0].length !== 2) errors.push('the copy should hold the two joined pieces, not the one beside');
  // Stamp it twice in the town.
  await tap('b3d-shelf'); await tap('b3d-model-0');
  // Travel to each place first, so the touch is in the middle of the picture and under no button.
  for (const [x, y] of [[25, 26], [7, 26]]) { await page.evaluate(([x, y]) => globalThis.__torkiScene.lookAt(x, y), [x, y]); await page.waitForTimeout(300); await at(x, y); }
  town = await read('world.v3.town');
  if (town.length !== 7) errors.push('two stamps should add four pieces: ' + town.length);
  // On a friend it is refused with a kind word.
  await page.screenshot({ path: path.join(out, `${tag}-town.png`) });
  // The same shelf in another world.
  await open('island');
  await tap('b3d-shelf'); await tap('b3d-model-0'); await at(16, 16, 6);
  const island = await read('world.v3.island');
  console.log('island', JSON.stringify(island));
  if (!island || island.length !== 2 || island[0].z !== 6) errors.push('the model should stand on the island hill');
  await page.locator('[data-testid="b3d-shelf"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(out, `${tag}-island.png`) });
  await tap('b3d-model-remove');
  if ((await read('shelf.v1')).length !== 0) errors.push('the model was not removed');
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  if (wide) errors.push('the page is wider than the screen');
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
