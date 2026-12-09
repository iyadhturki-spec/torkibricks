// Plays "follow the picture" in headless Chrome: steps (with one mistake), the menu, and a home-made picture.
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
  const shot = async (name) => { await page.waitForTimeout(400); await page.screenshot({ path: path.join(out, `${tag}pic-${name}.png`) }); };
  const tap = async (id) => { await page.locator(`[data-testid="${id}"]:visible`).first().click(); };
  const key = async (k, n = 1) => { for (let i = 0; i < n; i++) { await page.keyboard.press(k); await page.waitForTimeout(40); } };
  // steps: slots bottom-up: BB@0 RR@2 YY@4 GG@6 | RR@2 YY@4 GG@6 | YY@4 GG@6 | GG@6 ; a 2-wide brick starts at x=3
  const xs = [0, 2, 4, 6, 2, 4, 6, 4, 6, 6];
  await page.goto(base);
  await page.waitForSelector('[data-testid="map-rain"]', { timeout: 20000 });
  await tap('map-rain');
  await page.waitForSelector('[data-testid="pic-steps"]');
  await shot('0-menu');
  await tap('pic-steps');
  await page.waitForSelector('[data-testid="pic-wall"]');
  await shot('1-start');
  await key('ArrowRight', 2); await key('ArrowDown');           // wrong place on purpose
  await page.waitForSelector('[data-testid="pic-oops"]');
  await shot('2-oops');
  for (const [i, x] of xs.entries()) {
    await key(x < 3 ? 'ArrowLeft' : 'ArrowRight', Math.abs(x - 3)); await key('ArrowDown'); await page.waitForTimeout(120);
    if (i === 4) await shot('3-half');
  }
  await page.waitForSelector('[data-testid="pic-done"]');
  await shot('4-done');
  console.log('count', await page.locator('[data-testid="pic-count"]').innerText());
  await tap('pic-next');
  await page.waitForSelector('[data-testid="pic-wall"]');
  await shot('5-house');
  await page.goBack(); 
  await page.waitForSelector('[data-testid="pic-make"]:visible');
  await shot('6-menu-after');
  await tap('pic-make');
  await page.waitForSelector('[data-testid="make-0-0"]');
  await tap('make-2-3');
  await shot('7-make-loose');
  console.log('loose shown', await page.locator('[data-testid="make-loose"]').count());
  await tap('make-clear');
  await tap('make-color-blue'); await tap('make-7-2'); await tap('make-7-3'); await tap('make-7-4');
  await tap('make-color-yellow'); await tap('make-6-3');
  await shot('8-make');
  await tap('make-play');
  await page.waitForSelector('[data-testid="pic-wall"]');
  await key('ArrowLeft', 0); await key('ArrowDown'); await page.waitForTimeout(150);   // 3-wide starts at x=2
  await key('ArrowDown'); // 1-wide starts at x=3
  await page.waitForSelector('[data-testid="pic-done"]');
  await shot('9-mine-done');
  console.log(errors.length ? errors.join('\n') : 'no errors');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
