// Builds by hand on the 3D table in headless Chrome: free build, then level 1 placed brick by brick.
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const path = require('path');
const out = process.env.OUT || path.join(__dirname, 'shots');
const base = process.env.BASE || 'http://localhost:4173';
const size = (process.env.SIZE || '1180x820').split('x').map(Number);
const tag = process.env.TAG || '';

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const shot = async (name) => { await page.waitForTimeout(500); await page.screenshot({ path: path.join(out, `${tag}3d-${name}.png`) }); };
  const tap = async (id) => { await page.locator(`[data-testid="${id}"]:visible`).first().click(); };
  let off = 10; // the meadow is 32 wide: its middle starts at stud 10
  const at = (x, y, layer) => page.evaluate(([x, y, l]) => globalThis.__torkiScene.toScreen(x, y, l * 3), [x + off, y + off, layer]);
  const place = async (x, y, layer) => { await page.locator('[data-testid="b3d-canvas"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(100); const p = await at(x, y, layer); await page.mouse.click(p.x, p.y); await page.waitForTimeout(150); };

  await page.goto(base);
  await page.waitForSelector('[data-testid="map-free"]', { timeout: 20000 });
  await shot('00-map');
  await tap('map-free'); await tap('world-meadow');
  await page.waitForSelector('[data-testid="b3d-canvas"]');
  await page.waitForTimeout(800);
  await shot('01-free-empty');
  await tap('b3d-size-2x4'); await tap('b3d-color-red');
  await place(4, 5, 0);
  await tap('b3d-color-blue'); await tap('b3d-size-2x2');
  await place(3, 5, 1);          // on top
  await tap('b3d-color-yellow'); await tap('b3d-size-2x4');
  await place(6.6, 5, 1);        // overhanging the edge
  await tap('b3d-turn'); await tap('b3d-color-green');
  await place(9, 8, 0);
  await shot('02-free-built');
  await tap('b3d-nudge-90'); await tap('b3d-nudge-0');
  await tap('b3d-view-right');
  await shot('03-free-turned');
  const p = await at(6, 6, 2); await page.mouse.move(p.x - 200, p.y + 60); await page.mouse.down(); await page.mouse.move(p.x, p.y - 40, { steps: 8 }); await page.mouse.up();
  await shot('04-free-orbit');
  // Drag the loose green brick with the pointer to a new place.
  await tap('b3d-view-right');
  const bricksBefore = await page.evaluate(() => localStorage.getItem('torkibricks:world.v3.meadow'));
  const g = JSON.parse(bricksBefore).find((b) => b.color === 'green');
  const from = await at(g.x - 10 + g.w / 2, g.y - 10 + g.d / 2, 1); const to = await at(2.5, 9.5, 0);
  await page.mouse.move(from.x, from.y); await page.mouse.down(); await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 6 }); await shot('04b-dragging'); await page.mouse.move(to.x, to.y, { steps: 6 }); await page.mouse.up();
  await page.waitForTimeout(500);
  const g2 = JSON.parse(await page.evaluate(() => localStorage.getItem('torkibricks:world.v3.meadow'))).find((b) => b.color === 'green');
  console.log('dragged green from', g.x, g.y, 'to', g2.x, g2.y);
  await shot('04c-dragged');
  await page.goBack(); await page.waitForTimeout(400);
  if (!(await page.locator('[data-testid="map-islands"]:visible').count())) await page.goBack();

  // Level 1 by hand: the little tower, on a fresh game.
  off = 0;
  await page.waitForSelector('[data-testid="map-islands"]:visible');
  await tap('map-islands'); await tap('island-space'); await tap('level-1');
  await page.waitForSelector('[data-testid="b3d-canvas"]');
  await page.waitForTimeout(800);
  const steps = [['green', '2x4', 5, 5, 0, false], ['red', '2x2', 5, 5, 1, false], ['yellow', '2x2', 5, 5, 2, false], ['blue', '2x2', 5, 5, 3, false], ['white', '1x2', 5, 5, 4, false]];
  for (const [c, s, x, y, l] of steps) { await tap(`b3d-color-${c}`); await tap(`b3d-size-${s}`); await place(x, y, l); if (l === 2) await shot('05-level-mid'); }
  await page.waitForTimeout(600);
  await shot('06-level-end');
  console.log('right:', await page.locator('[data-testid="b3d-right"]:visible').first().textContent().catch(() => 'n/a'));
  console.log('won:', await page.locator('[data-testid="win-title"]:visible').count());
  // Brick Rain: play a few bricks with the buttons.
  await page.goto(base);
  await page.waitForSelector('[data-testid="map-rain"]:visible');
  await tap('map-rain');
  await page.waitForSelector('[data-testid="pic-endless"]:visible');
  await tap('pic-endless');
  await page.waitForSelector('[data-testid="rain-wall"]:visible');
  for (let i = 0; i < 7; i++) { for (let k = 0; k < (i * 3) % 5; k++) await tap(i % 2 ? 'rain-left' : 'rain-right'); if (i % 3 === 0) await tap('rain-turn'); await tap('rain-drop'); await page.waitForTimeout(120); }
  await shot('07-rain');
  for (let i = 0; i < 60; i++) { await tap('rain-drop'); if (await page.locator('[data-testid="rain-over"]:visible').count()) break; }
  await shot('08-rain-over');
  console.log('rain layers:', await page.locator('[data-testid="rain-layers"]:visible').first().textContent());
  console.log(errors.length ? errors.join('\n') : 'no console errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
