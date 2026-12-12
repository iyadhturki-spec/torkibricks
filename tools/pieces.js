// Places one of every kind of piece by taps, checks the smooth-top rule and the "How bricks hold" lesson.
const { chromium } = require('playwright');
const path = require('path');
const out = path.join(__dirname, 'shots');
const size = (process.env.SIZE || '900x1000').split('x').map(Number);
const tag = process.env.TAG || 'pieces';
const KINDS = ['brick', 'plate', 'tile', 'slope', 'round', 'arch', 'panel', 'window', 'door', 'fence'];
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('Content-Security') && errors.push('console: ' + m.text().slice(0, 200)));
  await page.goto('http://localhost:4173/');
  const tap = async (id) => { const el = page.locator(`[data-testid="${id}"]:visible`).first(); await el.scrollIntoViewIfNeeded(); await el.click(); await page.waitForTimeout(200); };
  const at = async (x, y, layer = 0) => {
    await page.locator('[data-testid="b3d-canvas"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(100);
    const p = await page.evaluate(([x, y, l]) => globalThis.__torkiScene.toScreen(x + 10, y + 10, l), [x, y, layer]);
    await page.mouse.click(p.x, p.y); await page.waitForTimeout(250);
  };
  const bricks = () => page.evaluate(() => JSON.parse(localStorage.getItem('torkibricks:world.v3.meadow') || '[]'));
  await page.waitForSelector('[data-testid="map-free"]', { timeout: 20000 });
  if (process.env.APP_LANG === 'ar') await tap('map-language');
  await tap('map-free'); await tap('world-meadow');
  await page.waitForSelector('[data-testid="b3d-canvas"]'); await page.waitForTimeout(1500);
  // One of every kind, in two rows.
  for (const [i, kind] of KINDS.entries()) {
    await tap(`b3d-kind-${kind}`);
    const sizes = await page.locator('[data-testid^="b3d-size-"]:visible').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')));
    if (!sizes.length) { errors.push('no sizes for ' + kind); continue; }
    await tap(sizes[Math.min(1, sizes.length - 1)]);
    await at(1 + (i % 5) * 2.1, i < 5 ? 6.5 : 1.5); // the low kinds in front, the tall ones behind
    const list = await bricks();
    if ((list.at(-1)?.kind ?? 'brick') !== kind || list.length !== i + 1) errors.push(`${kind} was not placed: ${JSON.stringify(list.at(-1))}`);
  }
  await page.screenshot({ path: path.join(out, `${tag}-all.png`) });
  if (errors.length) console.log((await bricks()).map((b) => `${b.kind || 'brick'} ${b.w}x${b.d}@${b.x},${b.y},z${b.z}`).join('\n'));
  // A brick tapped onto the tile must be refused with a kind word; onto the plate it goes one plate up.
  const list = await bricks();
  const tile = list.find((b) => b.kind === 'tile'); const plate = list.find((b) => b.kind === 'plate');
  await tap('b3d-kind-brick'); await tap('b3d-size-1x1');
  await at(tile.x - 10 + 0.5, tile.y - 10 + 0.5, 1);
  if ((await bricks()).length !== list.length) errors.push('a brick went onto a tile: ' + JSON.stringify((await bricks()).at(-1)));
  console.log('on tile:', (await page.locator('[data-testid="b3d-hint"]:visible').first().innerText()).slice(0, 80));
  await at(plate.x - 10 + 0.5, plate.y - 10 + 0.5, 1);
  const onPlate = (await bricks()).at(-1);
  if (onPlate.z !== 1 || (await bricks()).length !== list.length + 1) errors.push('a brick did not land on the plate: ' + JSON.stringify(onPlate));
  // Colours: all 24 offered.
  const colours = await page.locator('[data-testid^="b3d-color-"]:visible').count();
  if (colours !== 24) errors.push('expected 24 colours, saw ' + colours);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  if (wide) errors.push('the page is wider than the screen');
  await page.locator('[data-testid="b3d-kind-brick"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(out, `${tag}-drawer.png`) });
  // The lesson.
  await page.goBack(); await page.waitForTimeout(400);
  await tap('world-holds');
  for (const [kind, want] of [['brick', 'grip'], ['plate', 'grip'], ['tile', 'slip'], ['slope', 'slip']]) {
    await tap(`holds-under-${kind}`); await tap('holds-press');
    if (!(await page.locator(`[data-testid="holds-${want}"]:visible`).count())) errors.push(`lesson: ${kind} should ${want}`);
    await page.screenshot({ path: path.join(out, `${tag}-holds-${kind}.png`) });
    await tap('holds-press');
  }
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
