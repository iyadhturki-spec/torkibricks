// Free build, by taps only: two legs, a bridge across, two long bricks side by side, and a brick slid under the bridge with the arrows.
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const path = require('path');
const out = process.env.OUT || path.join(__dirname, 'shots');
const base = process.env.BASE || 'http://localhost:4173';
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1180, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  const tap = async (id) => { await page.locator(`[data-testid="${id}"]:visible`).first().click(); await page.waitForTimeout(120); };
  const at = async (x, y, layer = 0) => {
    const p = await page.evaluate(([x, y, l]) => globalThis.__torkiScene.toScreen(x + 10, y + 10, l * 3), [x, y, layer]  /* the meadow is 32 wide: these places are in its middle */);
    await page.mouse.click(p.x, p.y); await page.waitForTimeout(350);
  };
  const bricks = () => page.evaluate(() => JSON.parse(localStorage.getItem('torkibricks:world.v3.meadow') || '[]').map((b) => `${b.w}x${b.d}@${b.x},${b.y},z${b.z}`));
  await page.goto(base);
  await page.waitForSelector('[data-testid="map-free"]', { timeout: 20000 });
  await tap('map-free'); await tap('world-meadow');
  await page.waitForSelector('[data-testid="b3d-canvas"]'); await page.waitForTimeout(1500);
  await tap('b3d-size-2x2'); await at(3.5, 3.5); await at(8.5, 3.5);
  await tap('b3d-size-2x6'); await at(6.5, 3.5);
  console.log('legs + bridge', await bricks());
  // A small brick in front of the bridge, then the arrows push it under.
  await tap('b3d-size-2x2'); await at(6, 6.4);
  // The brick just put down is still in the hand, so the arrows work straight away.
  const before = await bricks();
  const yOf = (text) => Number(text.split('@')[1].split(',')[1]);
  for (const dir of ['0', '90', '180', '270']) {
    if (!(await page.locator(`[data-testid="b3d-nudge-${dir}"]:visible`).count())) continue;
    await tap(`b3d-nudge-${dir}`);
    const now = (await bricks()).at(-1);
    if (yOf(now) < yOf(before.at(-1))) { for (let i = 0; i < 4 && yOf((await bricks()).at(-1)) > 12; i++) await tap(`b3d-nudge-${dir}`); break; }
    // wrong way: undo by the opposite button
    const back = { 0: '180', 180: '0', 90: '270', 270: '90' }[dir];
    await tap(`b3d-nudge-${back}`);
  }
  if ((await bricks()).at(-1) !== '2x2@15,12,z0') errors.push('the brick did not slide under the bridge: ' + (await bricks()).at(-1));
  console.log('under bridge ', (await bricks()).at(-1), 'was', before.at(-1));
  // Two long bricks side by side: the second tap is on the plate right beside the first.
  await tap('b3d-add'); await tap('b3d-size-2x6'); await at(4.5, 8.5); await at(4.5, 10.2);
  console.log('side by side ', await bricks());
  await page.screenshot({ path: path.join(out, 'bridge.png') });
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
