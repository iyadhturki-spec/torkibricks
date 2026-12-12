// The big world: a 1,500-piece build must load, draw in few batches, take one more piece, travel by the little map, and come back after a reload.
const { chromium } = require('playwright');
const path = require('path');
const out = path.join(__dirname, 'shots');
const size = (process.env.SIZE || '390x844').split('x').map(Number);
const tag = process.env.TAG || 'bigworld';
const COLOURS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'white', 'pink', 'teal', 'sand', 'grey', 'clearBlue'];
function city() {
  const list = [];
  let n = 0;
  // A town of 2x2 towers with streets between: 14 by 14 towers, up to nine pieces high.
  for (let gx = 0; gx < 14; gx++) {
    for (let gy = 0; gy < 14; gy++) {
      if (gx >= 6 && gx <= 7 && gy >= 6 && gy <= 7) continue; // the square in the middle stays free
      const high = 6 + ((gx * 7 + gy * 3) % 5);
      let z = 0;
      for (let k = 0; k < high && list.length < 1500; k++) {
        const kind = k === high - 1 ? (gx + gy) % 3 === 0 ? 'round' : (gx + gy) % 3 === 1 ? 'plate' : undefined : k % 4 === 3 ? 'plate' : undefined;
        list.push({ id: `c${n++}`, x: 2 + gx * 2, y: 2 + gy * 2, z, w: 2, d: 2, color: COLOURS[(gx + gy * 2 + k) % COLOURS.length], ...(kind ? { kind } : {}) });
        z += kind === 'plate' ? 1 : 3;
      }
    }
  }
  return list;
}
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('Content-Security') && errors.push('console: ' + m.text().slice(0, 200)));
  const tap = async (id) => { const el = page.locator(`[data-testid="${id}"]:visible`).first(); await el.scrollIntoViewIfNeeded(); await el.click(); await page.waitForTimeout(250); };
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('torkibricks:world.v3.meadow') || '[]'));
  const open = async () => {
    await page.goto('http://localhost:4173/');
    await page.waitForSelector('[data-testid="map-free"]', { timeout: 20000 });
    if (process.env.APP_LANG === 'ar' && !(await page.evaluate(() => document.documentElement.dir === 'rtl' || document.body.innerText.includes('عوالمي')))) await tap('map-language');
    await tap('map-free'); await tap('world-meadow');
    await page.waitForSelector('[data-testid="b3d-canvas"]'); await page.waitForTimeout(2500);
  };
  const town = city();
  await page.goto('http://localhost:4173/');
  await page.evaluate((list) => localStorage.setItem('torkibricks:world.v3.meadow', JSON.stringify(list)), town);
  const t0 = Date.now();
  await open();
  console.log('pieces', town.length, '| opened in', Date.now() - t0, 'ms');

  // What one picture costs.
  const cost = await page.evaluate(() => globalThis.__torkiScene.stats());
  console.log('draws', cost.calls, '| triangles', cost.triangles);
  if (cost.calls > 150) errors.push('too many draws for a phone: ' + cost.calls);
  if (cost.triangles > 2500000) errors.push('too many triangles for a phone: ' + cost.triangles);
  // How long it takes to rebuild the batches (it happens on every change) and to draw moving pictures.
  const speed = await page.evaluate(async (list) => {
    const scene = globalThis.__torkiScene;
    let t = performance.now();
    for (let i = 0; i < 10; i++) scene.setBricks(list);
    const rebuild = (performance.now() - t) / 10;
    t = performance.now();
    let frames = 0;
    while (performance.now() - t < 3000) { scene.turn(frames % 2 ? 0.01 : -0.01); await new Promise((r) => requestAnimationFrame(r)); frames++; }
    return { rebuild, frame: (performance.now() - t) / frames };
  }, town);
  console.log('rebuild', speed.rebuild.toFixed(1), 'ms | one picture', speed.frame.toFixed(0), 'ms (software drawing in this test browser)');
  if (speed.rebuild > 60) errors.push('changing the world is slow: ' + speed.rebuild.toFixed(0) + ' ms');
  await page.screenshot({ path: path.join(out, `${tag}-town.png`) });

  // One more piece in the free square in the middle.
  const at = async (x, y, layer = 0) => {
    await page.locator('[data-testid="b3d-canvas"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(100);
    const p = await page.evaluate(([x, y, l]) => globalThis.__torkiScene.toScreen(x, y, l), [x, y, layer]);
    await page.mouse.click(p.x, p.y); await page.waitForTimeout(400);
  };
  // One more piece, on the free strip at the near corner (the towers would hide the middle).
  await tap('b3d-size-2x2');
  await page.evaluate(() => globalThis.__torkiScene.lookAt(31, 31)); await page.waitForTimeout(300);
  const t1 = Date.now();
  await at(31, 31);
  let now = await saved();
  console.log('placed', JSON.stringify(now.at(-1)), 'in', Date.now() - t1 - 500, 'ms');
  if (now.length !== town.length + 1 || now.at(-1).x !== 30 || now.at(-1).y !== 30) errors.push('the new piece did not land in the near corner');

  // Travel: the little map takes the view to a far corner, and a tap in the middle of the picture lands there.
  const map = page.locator('[data-testid="b3d-map"]');
  const box = await map.boundingBox();
  await page.mouse.click(box.x + box.width * 0.03, box.y + box.height * 0.97); await page.waitForTimeout(400);
  const canvas = await page.locator('[data-testid="b3d-canvas"]').boundingBox();
  const mid = await page.evaluate(() => globalThis.__torkiScene.toScreen(1, 31, 0));
  if (Math.abs(mid.x - (canvas.x + canvas.width / 2)) > canvas.width * 0.2) errors.push('the map did not take the view to the corner');
  await page.mouse.click(mid.x, mid.y); await page.waitForTimeout(400);
  now = await saved();
  console.log('after travel', JSON.stringify(now.at(-1)));
  if (now.length !== town.length + 2 || now.at(-1).x > 2 || now.at(-1).y < 29) errors.push('could not build in the far corner');
  await page.screenshot({ path: path.join(out, `${tag}-corner.png`) });
  await tap('b3d-further'); await tap('b3d-further'); await tap('b3d-nearer');
  await tap('b3d-home');
  const home = await page.evaluate(() => globalThis.__torkiScene.toScreen(16, 16, 0));
  if (Math.abs(home.x - (canvas.x + canvas.width / 2)) > 30) errors.push('home did not come back to the middle');

  // Close and open again: the same world.
  const before = JSON.stringify(await saved());
  await open();
  const cost2 = await page.evaluate(() => globalThis.__torkiScene.stats());
  if (JSON.stringify(await saved()) !== before) errors.push('the world changed after a reload');
  if (cost2.triangles < cost.triangles) errors.push('fewer pieces drawn after a reload');
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  if (wide) errors.push('the page is wider than the screen');
  await page.screenshot({ path: path.join(out, `${tag}-home.png`) });
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
