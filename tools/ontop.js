// The see-saw: a brick put at the end of the beam rests on the beam, even when the finger
// touches the table just beside it or the beam's edge. And a fence in the hand has no white box.
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 900, height: 1000 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  const vis = (id) => page.locator(`[data-testid="${id}"]:visible`).first();
  const tap = async (id) => { await vis(id).scrollIntoViewIfNeeded(); await vis(id).click(); await page.waitForTimeout(300); };
  const at = async (x, y, layer = 0) => {
    await page.locator('[data-testid="b3d-canvas"]').scrollIntoViewIfNeeded(); await page.waitForTimeout(100);
    const p = await page.evaluate(([x, y, l]) => globalThis.__torkiScene.toScreen(x, y, l), [x, y, layer]);
    await page.mouse.click(p.x, p.y); await page.waitForTimeout(450);
  };
  await page.goto('http://localhost:4173/workshop/mc-far');
  await page.waitForSelector('[data-testid="b3d-canvas"]', { timeout: 20000 }); await page.waitForTimeout(1200);
  await tap('b3d-size-2x2').catch(() => {});
  // The finger points at the table under the far end of the beam (layer 0), where a brick would fit below.
  await at(9.9, 7.2, 0);
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(__dirname, 'shots', 'ontop-saw.png') });
  // Look at the picture: the brick must sit on the beam. The rule itself is tested in tests/build3d.test.ts.

  await page.goto('http://localhost:4173/world/meadow');
  await page.waitForSelector('[data-testid="b3d-canvas"]', { timeout: 20000 }); await page.waitForTimeout(1500);
  await tap('b3d-kind-fence');
  await at(15.5, 15.5);
  await page.screenshot({ path: path.join(__dirname, 'shots', 'ontop-fence.png') });
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
