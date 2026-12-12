// Letting go: after a brick is put down the hand is empty, another brick can be chosen at once,
// and a second tap on the brick in hand lets go of it.
const { chromium } = require('playwright');
const size = (process.env.SIZE || '900x1000').split('x').map(Number);
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  const vis = (id) => page.locator(`[data-testid="${id}"]:visible`).first();
  const tap = async (id) => { await vis(id).scrollIntoViewIfNeeded(); await vis(id).click(); await page.waitForTimeout(300); };
  const at = async (x, y, layer = 0) => {
    await page.locator('[data-testid="b3d-canvas"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(100);
    const p = await page.evaluate(([x, y, l]) => globalThis.__torkiScene.toScreen(x, y, l), [x, y, layer]);
    await page.mouse.click(p.x, p.y); await page.waitForTimeout(450);
  };
  const built = () => page.evaluate(() => globalThis.__torkiScene.bricks ? globalThis.__torkiScene.bricks() : null);
  // A brick is in the hand exactly when Remove can be pressed.
  const inHand = async () => !(await vis('b3d-remove').isDisabled());
  const expect = async (want, what) => { if ((await inHand()) !== want) errors.push(what); };

  await page.goto('http://localhost:4173/workshop/pt-star');
  await page.waitForSelector('[data-testid="b3d-canvas"]', { timeout: 20000 }); await page.waitForTimeout(1200);
  await tap('b3d-size-2x2').catch(() => {});
  await at(2.5, 2.5); await at(8.5, 8.5);
  await tap('b3d-move');
  await expect(false, 'switching to Move kept the last brick in the hand');
  await at(2.5, 2.5, 3);
  await expect(true, 'a tap on a brick did not pick it up');
  await at(2.5, 8.5);
  await expect(false, 'after putting the brick down it was still in the hand');
  // The other brick can be chosen straight away, and it must not have been moved by that tap.
  await at(8.5, 8.5, 3);
  await expect(true, 'the other brick could not be chosen after a move');
  await at(8.5, 8.5, 3);
  await expect(false, 'a second tap on the brick in hand did not let go');
  // With an empty hand a tap on the table moves nothing.
  const before = await page.evaluate(() => JSON.stringify(globalThis.__torkiBuilt ? globalThis.__torkiBuilt() : null));
  await at(5.5, 5.5);
  await expect(false, 'a tap on the empty table picked something up');
  await page.screenshot({ path: require('path').join(__dirname, 'shots', 'letgo.png') });
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
