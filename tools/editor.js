// The mission editor: a child makes a mission, a too-easy one is refused, a one-brick one is proven at once,
// a two-brick one stays unproven until it is won, and a kept mission survives a reload.
const { chromium } = require('playwright');
const path = require('path');
const out = path.join(__dirname, 'shots');
const size = (process.env.SIZE || '900x1000').split('x').map(Number);
const tag = process.env.TAG || 'editor';
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('Content-Security') && errors.push('console: ' + m.text().slice(0, 200)));
  const vis = (id) => page.locator(`[data-testid="${id}"]:visible`).first();
  const tap = async (id) => { await vis(id).scrollIntoViewIfNeeded(); await vis(id).click(); await page.waitForTimeout(300); };
  const need = async (id, what) => { if (!(await vis(id).count())) errors.push(what); };
  // Touch the land at a stud (layer in plates: the ground is one brick thick).
  const at = async (x, y, layer = 3) => {
    await page.locator('[data-testid="b3d-canvas"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(100);
    const p = await page.evaluate(([x, y, l]) => globalThis.__torkiScene.toScreen(x, y, l), [x, y, layer]);
    await page.mouse.click(p.x, p.y); await page.waitForTimeout(350);
  };
  const place = async (tool, x, y, layer) => { await tap(`b3d-option-${tool}`); await at(x, y, layer); };
  const b = (id, x, y, w, d) => ({ id, x, y, z: 0, w, d, color: 'red' });

  await page.goto('http://localhost:4173/');
  await page.waitForSelector('[data-testid="map-workshop"]', { timeout: 20000 });
  if (process.env.APP_LANG === 'ar') await tap('map-language');
  await tap('map-workshop');
  await tap('shop-make');
  await page.waitForSelector('[data-testid="b3d-canvas"]'); await page.waitForTimeout(900);
  await need('make-noFriend', 'the editor does not ask for a friend first');
  await tap('b3d-extra-place');
  await place('friend', 10, 6);
  await need('make-noHome', 'the editor does not ask for home after the friend');
  // Home on the same bank: no brick needed, so it is refused.
  await place('home', 9, 2);
  await need('make-tooEasy', 'a mission that needs no brick was not refused');
  await place('home', 1, 6);
  await place('star', 2, 2);
  await need('make-ready', 'a good mission is not ready to keep');
  await page.screenshot({ path: path.join(out, `${tag}-river.png`), fullPage: true });
  await tap('make-keep');
  // Kept: it opens to be played. One long brick wins it.
  await page.waitForSelector('[data-testid="mission-go"]', { timeout: 15000 }); await page.waitForTimeout(900);
  await page.evaluate((list) => globalThis.__torkiBuild(list), [b('a', 4, 5, 4, 2)]);
  await tap('mission-go');
  await page.waitForSelector('[data-testid="mission-done"]:visible', { timeout: 40000 }).then(() => console.log('my mission 1 won'), () => errors.push('my own mission could not be won'));
  await page.screenshot({ path: path.join(out, `${tag}-mine-won.png`) });
  await tap('mission-leave');
  await page.waitForSelector('[data-testid="shop-mine-0"]', { timeout: 15000 });
  await need('shop-mine-0-proven', 'the one-brick mission is not marked as proven');

  // A harder one: islands, two bricks. Unproven until won.
  await tap('shop-make');
  await page.waitForSelector('[data-testid="b3d-canvas"]'); await page.waitForTimeout(900);
  await tap('make-base-islands'); await page.waitForTimeout(900);
  await tap('make-more');
  await tap('b3d-extra-place');
  await place('friend', 10, 6);
  await place('home', 1, 8);
  await need('make-ready', 'the islands mission is not ready to keep');
  await page.screenshot({ path: path.join(out, `${tag}-islands.png`), fullPage: true });
  await tap('make-keep');
  await page.waitForSelector('[data-testid="mission-go"]', { timeout: 15000 }); await page.waitForTimeout(600);
  await tap('mission-close');
  await page.waitForSelector('[data-testid="shop-mine-1"]', { timeout: 15000 });
  await need('shop-mine-1-unproven', 'the two-brick mission is not marked as unproven');
  await tap('shop-mine-1');
  await page.waitForSelector('[data-testid="mission-go"]', { timeout: 15000 }); await page.waitForTimeout(900);
  await page.evaluate((list) => globalThis.__torkiBuild(list), [b('a', 7, 5, 2, 2), b('c', 3, 5, 2, 2)]);
  await tap('mission-go');
  await page.waitForSelector('[data-testid="mission-done"]:visible', { timeout: 40000 }).then(() => console.log('my mission 2 won'), () => errors.push('the two-brick mission could not be won'));
  await tap('mission-leave');
  await page.waitForSelector('[data-testid="shop-mine-1"]', { timeout: 15000 });
  await need('shop-mine-1-proven', 'winning it did not prove the two-brick mission');

  // Kept on the device: still there after a reload, and one can be removed.
  await page.reload();
  await page.waitForSelector('[data-testid="shop-mine-1"]', { timeout: 20000 });
  await page.screenshot({ path: path.join(out, `${tag}-hub.png`), fullPage: true });
  await tap('shop-mine-0-remove');
  if (await vis('shop-mine-1').count()) errors.push('removing a mission did not take it off the list');
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  if (wide) errors.push('the page is wider than the screen');
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
